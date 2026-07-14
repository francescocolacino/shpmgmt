import prisma from '@/lib/db';

export interface OrderItemInput {
  productId: string;
  quantita: number;
  prezzoVendita: number;
}

export interface CreateOrderData {
  nomeAcquirente: string;
  sitoVendita: string;
  altroSitoVendita?: string;
  codiceEsterno?: string;
  dataVendita: Date;
  note?: string;
  tipoCorriere?: string;
  courierId?: string;
  items: OrderItemInput[];
  createdById: string;
}

export interface UpdateOrderData {
  nomeAcquirente: string;
  sitoVendita: string;
  altroSitoVendita?: string;
  codiceEsterno?: string;
  dataVendita: Date;
  note?: string;
  tipoCorriere?: string;
  courierId?: string;
  items: OrderItemInput[];
}

function normalizeItems(items: OrderItemInput[]) {
  return items.flatMap((item) => {
    const quantity = Number.parseInt(item.quantita.toString(), 10);
    const salePrice = Number.parseFloat(String(item.prezzoVendita ?? ''));
    if (
      !item.productId ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(salePrice) ||
      salePrice < 0
    ) {
      return [];
    }

    return [{
      productId: item.productId,
      quantita: quantity,
      prezzoVendita: salePrice,
    }];
  });
}

async function assertCourierIsAssignable(tx: any, courierId?: string | null) {
  if (!courierId) return;

  const courier = await tx.user.findFirst({
    where: {
      id: courierId,
      ruolo: 'CORRIERE',
      statoApprovazione: 'APPROVATO',
      attivo: true,
    },
    select: { id: true },
  });

  if (!courier) {
    throw new Error('Il corriere selezionato non e disponibile');
  }
}

export async function getOrders(filters?: {
  stato?: string;
  courierId?: string;
  search?: string;
}) {
  const where: any = {};

  if (filters?.stato) where.stato = filters.stato;
  if (filters?.courierId) where.courierId = filters.courierId;

  if (filters?.search) {
    where.OR = [
      { codiceEsterno: { contains: filters.search, mode: 'insensitive' } },
      { nomeAcquirente: { contains: filters.search, mode: 'insensitive' } },
      { id: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  return prisma.order.findMany({
    where,
    include: {
      items: {
        include: {
          product: true,
        },
      },
      courier: {
        select: {
          id: true,
          nome: true,
          cognome: true,
          email: true,
        },
      },
      createdBy: {
        select: {
          id: true,
          nome: true,
          cognome: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getOrderById(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: true,
        },
      },
      courier: {
        select: { id: true, nome: true, cognome: true, email: true },
      },
      createdBy: {
        select: { id: true, nome: true, cognome: true, email: true },
      },
      consegnatoDa: {
        select: { id: true, nome: true, cognome: true, email: true },
      },
    },
  });
}

export async function createOrder(data: CreateOrderData) {
  const normalizedItems = normalizeItems(data.items);
  if (normalizedItems.length === 0) {
    throw new Error('Aggiungere almeno un prodotto valido');
  }

  const order = await prisma.$transaction(async (tx) => {
    await assertCourierIsAssignable(tx, data.courierId);

    const newOrder = await tx.order.create({
      data: {
        nomeAcquirente: data.nomeAcquirente.trim(),
        sitoVendita: data.sitoVendita,
        altroSitoVendita: data.altroSitoVendita || null,
        codiceEsterno: data.codiceEsterno || null,
        dataVendita: data.dataVendita,
        note: data.note || null,
        tipoCorriere: data.tipoCorriere || null,
        courierId: data.courierId || null,
        stato: data.courierId ? 'ASSEGNATO' : 'CREATO',
        createdById: data.createdById,
      },
    });

    for (const item of normalizedItems) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) throw new Error(`Prodotto non trovato: ${item.productId}`);

      const stockUpdate = await tx.product.updateMany({
        where: {
          id: item.productId,
          quantita: { gte: item.quantita },
        },
        data: { quantita: { decrement: item.quantita } },
      });

      if (stockUpdate.count !== 1) {
        throw new Error(`Quantita insufficiente per ${product.nome}`);
      }

      const updatedProduct = await tx.product.findUniqueOrThrow({
        where: { id: item.productId },
      });

      await tx.orderItem.create({
        data: {
          orderId: newOrder.id,
          productId: item.productId,
          quantita: item.quantita,
          nomeProdottoSnapshot: product.nome,
          brandSnapshot: product.brand,
          varianteSnapshot: product.variante,
          prezzoAcquisto: product.prezzoAcquisto,
          prezzoVendita: item.prezzoVendita,
        },
      });

      await tx.inventoryMovement.create({
        data: {
          productId: item.productId,
          orderId: newOrder.id,
          userId: data.createdById,
          tipo: 'VENDITA',
          quantitaPrecedente: updatedProduct.quantita + item.quantita,
          variazione: -item.quantita,
          quantitaSuccessiva: updatedProduct.quantita,
          note: `Vendita ordine ${newOrder.id}`,
        },
      });
    }

    return newOrder;
  });

  return getOrderById(order.id);
}

export async function updateOrder(orderId: string, data: UpdateOrderData, adminId: string) {
  const normalizedItems = normalizeItems(data.items);
  if (normalizedItems.length === 0) {
    throw new Error('Aggiungere almeno un prodotto valido');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) throw new Error('Ordine non trovato');
    if (order.stato === 'ANNULLATO') {
      throw new Error('Un ordine annullato non puo essere modificato');
    }
    if (order.stato === 'CONSEGNATO') {
      throw new Error('Un ordine consegnato non puo essere modificato');
    }

    const nextCourierId = data.courierId || null;
    if (
      order.courierId !== nextCourierId &&
      ['PRESO_IN_CARICO', 'IN_CONSEGNA'].includes(order.stato)
    ) {
      throw new Error('Non puoi cambiare corriere dopo la presa in carico');
    }

    await assertCourierIsAssignable(tx, nextCourierId);

    const currentQuantities = new Map<string, number>();
    order.items.forEach((item) => {
      currentQuantities.set(
        item.productId,
        (currentQuantities.get(item.productId) || 0) + item.quantita
      );
    });

    const desiredQuantities = new Map<string, number>();
    normalizedItems.forEach((item) => {
      desiredQuantities.set(
        item.productId,
        (desiredQuantities.get(item.productId) || 0) + item.quantita
      );
    });
    const productIds = Array.from(
      new Set([...currentQuantities.keys(), ...desiredQuantities.keys()])
    );

    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
    });
    const productById = new Map(products.map((product) => [product.id, product]));
    const purchasePriceByProduct = new Map(
      order.items.map((item) => [item.productId, item.prezzoAcquisto])
    );

    for (const productId of desiredQuantities.keys()) {
      if (!productById.has(productId)) {
        throw new Error(`Prodotto non trovato: ${productId}`);
      }
    }

    for (const productId of productIds) {
      const currentQuantity = currentQuantities.get(productId) || 0;
      const desiredQuantity = desiredQuantities.get(productId) || 0;
      const delta = desiredQuantity - currentQuantity;
      if (delta === 0) continue;

      const product = await tx.product.findUniqueOrThrow({
        where: { id: productId },
      });

      if (delta > 0) {
        const stockUpdate = await tx.product.updateMany({
          where: {
            id: productId,
            quantita: { gte: delta },
          },
          data: { quantita: { decrement: delta } },
        });

        if (stockUpdate.count !== 1) {
          throw new Error(`Quantita insufficiente per ${product.nome}`);
        }

        await tx.inventoryMovement.create({
          data: {
            productId,
            orderId,
            userId: adminId,
            tipo: 'MODIFICA_ORDINE',
            quantitaPrecedente: product.quantita,
            variazione: -delta,
            quantitaSuccessiva: product.quantita - delta,
            note: `Modifica ordine ${orderId}`,
          },
        });
      } else {
        const restored = Math.abs(delta);
        const nextQuantity = product.quantita + restored;

        await tx.product.update({
          where: { id: productId },
          data: { quantita: nextQuantity },
        });

        await tx.inventoryMovement.create({
          data: {
            productId,
            orderId,
            userId: adminId,
            tipo: 'MODIFICA_ORDINE',
            quantitaPrecedente: product.quantita,
            variazione: restored,
            quantitaSuccessiva: nextQuantity,
            note: `Modifica ordine ${orderId}`,
          },
        });
      }
    }

    await tx.orderItem.deleteMany({ where: { orderId } });

    for (const item of normalizedItems) {
      const product = productById.get(item.productId);
      if (!product) throw new Error(`Prodotto non trovato: ${item.productId}`);

      await tx.orderItem.create({
        data: {
          orderId,
          productId: item.productId,
          quantita: item.quantita,
          nomeProdottoSnapshot: product.nome,
          brandSnapshot: product.brand,
          varianteSnapshot: product.variante,
          prezzoAcquisto:
            purchasePriceByProduct.get(item.productId) ?? product.prezzoAcquisto,
          prezzoVendita: item.prezzoVendita,
        },
      });
    }

    let nextStatus = order.stato;
    if (order.stato === 'CREATO' && nextCourierId) nextStatus = 'ASSEGNATO';
    if (order.stato === 'ASSEGNATO' && !nextCourierId) nextStatus = 'CREATO';

    return tx.order.update({
      where: { id: orderId },
      data: {
        nomeAcquirente: data.nomeAcquirente.trim(),
        sitoVendita: data.sitoVendita,
        altroSitoVendita: data.altroSitoVendita || null,
        codiceEsterno: data.codiceEsterno || null,
        dataVendita: data.dataVendita,
        note: data.note || null,
        tipoCorriere: data.tipoCorriere || null,
        courierId: nextCourierId,
        stato: nextStatus,
      },
    });
  });

  return getOrderById(updated.id);
}

export async function updateOrderStatus(
  orderId: string,
  newStatus: string,
  userId: string,
  noteConsegna?: string
) {
  const validStatuses = [
    'CREATO',
    'ASSEGNATO',
    'PRESO_IN_CARICO',
    'IN_CONSEGNA',
    'CONSEGNATO',
  ];

  if (!validStatuses.includes(newStatus)) {
    throw new Error('Stato ordine non valido');
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
  });

  if (!order) throw new Error('Ordine non trovato');
  if (order.stato === 'ANNULLATO') {
    throw new Error('Un ordine annullato non puo essere aggiornato');
  }
  if (newStatus === 'ANNULLATO') {
    throw new Error('Usare la funzione di annullamento per ripristinare le scorte');
  }

  const updateData: any = {
    stato: newStatus,
  };

  if (newStatus === 'CONSEGNATO') {
    updateData.dataConsegna = new Date();
    updateData.consegnatoDaId = userId;
    if (noteConsegna) updateData.noteConsegna = noteConsegna;
  }

  return prisma.order.update({
    where: { id: orderId },
    data: updateData,
    include: {
      items: true,
      courier: {
        select: { id: true, nome: true, cognome: true, email: true },
      },
    },
  });
}

export async function getOrderStats() {
  const total = await prisma.order.count();
  const pending = await prisma.order.count({
    where: {
      stato: { in: ['CREATO', 'ASSEGNATO', 'PRESO_IN_CARICO', 'IN_CONSEGNA'] },
    },
  });
  const delivered = await prisma.order.count({
    where: { stato: 'CONSEGNATO' },
  });
  const cancelled = await prisma.order.count({
    where: { stato: 'ANNULLATO' },
  });

  return { total, pending, delivered, cancelled };
}

export async function getCourierOrderStats(courierId: string) {
  const assigned = await prisma.order.count({
    where: {
      courierId,
      stato: { in: ['ASSEGNATO', 'PRESO_IN_CARICO', 'IN_CONSEGNA'] },
    },
  });
  const completed = await prisma.order.count({
    where: {
      courierId,
      stato: 'CONSEGNATO',
    },
  });

  return { assigned, completed };
}

export async function getRecentOrders(limit: number = 5) {
  return prisma.order.findMany({
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: {
      items: true,
      courier: {
        select: { nome: true, cognome: true },
      },
    },
  });
}

export async function getSalesBySite() {
  const orders = await prisma.order.findMany({
    select: {
      sitoVendita: true,
    },
    where: {
      stato: { not: 'ANNULLATO' },
    },
  });

  const stats: Record<string, number> = {};
  orders.forEach((order) => {
    stats[order.sitoVendita] = (stats[order.sitoVendita] || 0) + 1;
  });

  return Object.entries(stats).map(([site, count]) => ({
    site,
    count,
  }));
}

export async function cancelOrder(orderId: string, adminId: string) {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new Error('Ordine non trovato');

    const cancelled = await tx.order.updateMany({
      where: { id: orderId, stato: { not: 'ANNULLATO' } },
      data: { stato: 'ANNULLATO' },
    });
    if (cancelled.count !== 1) {
      throw new Error('Ordine gia annullato');
    }

    for (const item of order.items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) continue;

      const nextQuantity = product.quantita + item.quantita;

      await tx.product.update({
        where: { id: item.productId },
        data: { quantita: nextQuantity },
      });

      await tx.inventoryMovement.create({
        data: {
          productId: item.productId,
          orderId,
          userId: adminId,
          tipo: 'ANNULLAMENTO_ORDINE',
          quantitaPrecedente: product.quantita,
          variazione: item.quantita,
          quantitaSuccessiva: nextQuantity,
          note: `Annullamento ordine ${orderId}`,
        },
      });
    }
  });
}

export async function deleteCancelledOrder(orderId: string) {
  const deleted = await prisma.order.deleteMany({
    where: {
      id: orderId,
      stato: 'ANNULLATO',
    },
  });

  if (deleted.count !== 1) {
    throw new Error('È possibile eliminare definitivamente solo un ordine annullato');
  }
}
