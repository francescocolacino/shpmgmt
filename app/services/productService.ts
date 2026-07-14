import prisma from '@/lib/db';
import { Decimal } from '@prisma/client/runtime/library';

export async function getProducts(filters?: {
  brand?: string;
  categoria?: string;
  search?: string;
  lowStock?: boolean;
}) {
  const where: any = {};

  if (filters?.brand) {
    where.brand = {
      contains: filters.brand,
      mode: 'insensitive',
    };
  }

  if (filters?.categoria) {
    where.categoria = {
      contains: filters.categoria,
      mode: 'insensitive',
    };
  }

  if (filters?.search) {
    where.OR = [
      {
        nome: {
          contains: filters.search,
          mode: 'insensitive',
        },
      },
      {
        brand: {
          contains: filters.search,
          mode: 'insensitive',
        },
      },
      {
        sku: {
          contains: filters.search,
          mode: 'insensitive',
        },
      },
    ];
  }

  if (filters?.lowStock) {
    where.quantita = {
      lte: prisma.product.fields.quantitaMinima,
    };
  }

  return prisma.product.findMany({
    where,
    orderBy: [
      { brand: 'asc' },
      { nome: 'asc' },
      { variante: 'asc' },
    ],
  });
}

export async function getProductById(id: string) {
  return prisma.product.findUnique({
    where: { id },
  });
}

export async function getProductBySku(sku: string) {
  return prisma.product.findUnique({
    where: { sku },
  });
}

export async function createProduct(data: {
  brand: string;
  nome: string;
  categoria?: string;
  variante?: string;
  quantita: number;
  unita: string;
  quantitaMinima: number;
  sku?: string;
  prezzoAcquisto?: number;
  prezzoVendita?: number;
  note?: string;
}, adminId: string) {
  // Check if product already exists
  if (data.sku) {
    const existing = await getProductBySku(data.sku);
    if (existing) {
      throw new Error('Product with this SKU already exists');
    }
  }

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
      brand: data.brand.trim(),
      nome: data.nome.trim(),
      categoria: data.categoria?.trim(),
      variante: data.variante?.trim(),
      quantita: Math.max(0, parseInt(data.quantita.toString())),
      unita: data.unita.trim(),
      quantitaMinima: Math.max(0, parseInt(data.quantitaMinima.toString())),
      sku: data.sku?.trim().toUpperCase(),
      prezzoAcquisto: data.prezzoAcquisto ? parseFloat(data.prezzoAcquisto.toString()) : null,
      prezzoVendita: data.prezzoVendita ? parseFloat(data.prezzoVendita.toString()) : null,
      note: data.note?.trim(),
      },
    });

    await tx.inventoryMovement.create({
      data: {
        productId: product.id,
        userId: adminId,
        tipo: 'AGGIUNTA_MANUALE',
        quantitaPrecedente: 0,
        variazione: product.quantita,
        quantitaSuccessiva: product.quantita,
        note: 'Creazione manuale prodotto',
      },
    });

    return product;
  });
}

export async function updateProduct(
  id: string,
  data: {
    brand?: string;
    nome?: string;
    categoria?: string;
    variante?: string;
    quantita?: number;
    unita?: string;
    quantitaMinima?: number;
    sku?: string;
    prezzoAcquisto?: number;
    prezzoVendita?: number;
    note?: string;
  },
  adminId: string
) {
  const updateData: any = {};

  if (data.brand) updateData.brand = data.brand.trim();
  if (data.nome) updateData.nome = data.nome.trim();
  if (data.categoria !== undefined) updateData.categoria = data.categoria?.trim() || null;
  if (data.variante !== undefined) updateData.variante = data.variante?.trim() || null;
  if (data.quantita !== undefined) updateData.quantita = Math.max(0, parseInt(data.quantita.toString()));
  if (data.unita) updateData.unita = data.unita.trim();
  if (data.quantitaMinima !== undefined) updateData.quantitaMinima = Math.max(0, parseInt(data.quantitaMinima.toString()));
  if (data.sku !== undefined) updateData.sku = data.sku?.trim().toUpperCase() || null;
  if (data.prezzoAcquisto !== undefined) updateData.prezzoAcquisto = data.prezzoAcquisto ? parseFloat(data.prezzoAcquisto.toString()) : null;
  if (data.prezzoVendita !== undefined) updateData.prezzoVendita = data.prezzoVendita ? parseFloat(data.prezzoVendita.toString()) : null;
  if (data.note !== undefined) updateData.note = data.note?.trim() || null;

  return prisma.$transaction(async (tx) => {
    const previous = await tx.product.findUniqueOrThrow({ where: { id } });
    const product = await tx.product.update({
      where: { id },
      data: updateData,
    });

    if (product.quantita !== previous.quantita) {
      await tx.inventoryMovement.create({
        data: {
          productId: id,
          userId: adminId,
          tipo: 'MODIFICA_MANUALE',
          quantitaPrecedente: previous.quantita,
          variazione: product.quantita - previous.quantita,
          quantitaSuccessiva: product.quantita,
          note: 'Modifica manuale inventario',
        },
      });
    }

    return product;
  });
}

export async function deleteProduct(id: string) {
  return prisma.product.delete({
    where: { id },
  });
}

export async function getUniqueBrands() {
  const products = await prisma.product.findMany({
    distinct: ['brand'],
    select: { brand: true },
    orderBy: { brand: 'asc' },
  });

  return products.map(p => p.brand);
}

export async function getUniqueCategories() {
  const products = await prisma.product.findMany({
    distinct: ['categoria'],
    select: { categoria: true },
    where: { categoria: { not: null } },
    orderBy: { categoria: 'asc' },
  });

  return products.map(p => p.categoria);
}

export async function getProductsByBrand(brand: string) {
  return prisma.product.findMany({
    where: { brand: brand.trim() },
    orderBy: { nome: 'asc' },
  });
}

export async function getVariantsByProductAndBrand(brand: string, nome: string) {
  return prisma.product.findMany({
    where: {
      brand: brand.trim(),
      nome: nome.trim(),
    },
    select: {
      id: true,
      variante: true,
      quantita: true,
    },
    orderBy: { variante: 'asc' },
  });
}

export async function getTotalProductCount() {
  return prisma.product.count();
}

export async function getTotalQuantity() {
  const result = await prisma.product.aggregate({
    _sum: {
      quantita: true,
    },
  });

  return result._sum.quantita || 0;
}

export async function getLowStockProducts() {
  return prisma.product.findMany({
    where: {
      quantita: {
        lte: prisma.product.fields.quantitaMinima,
      },
    },
    orderBy: { quantita: 'asc' },
  });
}
