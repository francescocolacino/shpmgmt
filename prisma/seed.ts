import { PrismaClient } from '@prisma/client';
import type { Product } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { loadLocalEnv } from './loadEnv.ts';

loadLocalEnv();

const prisma = new PrismaClient();

async function recordSaleMovement(
  product: Product,
  orderId: string,
  userId: string,
  quantity: number,
  note: string
) {
  await prisma.inventoryMovement.create({
    data: {
      productId: product.id,
      orderId,
      userId,
      tipo: 'VENDITA',
      quantitaPrecedente: product.quantita,
      variazione: -quantity,
      quantitaSuccessiva: product.quantita - quantity,
      note,
    },
  });

  await prisma.product.update({
    where: { id: product.id },
    data: { quantita: product.quantita - quantity },
  });
}

async function main() {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const courier1Password = process.env.COURIER1_PASSWORD;
    const courier2Password = process.env.COURIER2_PASSWORD;
    if (!adminEmail || !adminPassword || !courier1Password || !courier2Password) {
      throw new Error(
        'ADMIN_EMAIL, ADMIN_PASSWORD, COURIER1_PASSWORD e COURIER2_PASSWORD sono obbligatori'
      );
    }

    await prisma.expense.deleteMany();
    await prisma.inventoryMovement.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.product.deleteMany();
    await prisma.adminLog.deleteMany();
    await prisma.user.deleteMany();

    const adminHash = await bcrypt.hash(
      adminPassword,
      10
    );

    const admin = await prisma.user.create({
      data: {
        nome: process.env.ADMIN_NAME || 'Admin',
        cognome: process.env.ADMIN_SURNAME || 'Shop',
        email: adminEmail,
        passwordHash: adminHash,
        ruolo: 'ADMIN',
        statoApprovazione: 'APPROVATO',
        attivo: true,
      },
    });

    const courier1Hash = await bcrypt.hash(
      courier1Password,
      10
    );

    const courier1 = await prisma.user.create({
      data: {
        nome: process.env.COURIER1_NAME || 'Marco',
        cognome: process.env.COURIER1_SURNAME || 'Rossi',
        email: process.env.COURIER1_EMAIL || 'corriere1@shop.it',
        passwordHash: courier1Hash,
        ruolo: 'CORRIERE',
        statoApprovazione: 'APPROVATO',
        attivo: true,
      },
    });

    const courier2Hash = await bcrypt.hash(
      courier2Password,
      10
    );

    const courier2 = await prisma.user.create({
      data: {
        nome: process.env.COURIER2_NAME || 'Anna',
        cognome: process.env.COURIER2_SURNAME || 'Bianchi',
        email: process.env.COURIER2_EMAIL || 'corriere2@shop.it',
        passwordHash: courier2Hash,
        ruolo: 'CORRIERE',
        statoApprovazione: 'IN_ATTESA',
        attivo: true,
      },
    });

    const products = await Promise.all([
      prisma.product.create({
        data: {
          brand: 'Nike',
          nome: 'Scarpe Running',
          categoria: 'Scarpe',
          variante: 'Nero',
          quantita: 40,
          unita: 'pezzo',
          quantitaMinima: 10,
          sku: 'NIKE-RUN-001',
          prezzoAcquisto: 45,
          prezzoVendita: 89.99,
          note: 'Prodotto demo',
        },
      }),
      prisma.product.create({
        data: {
          brand: 'Nike',
          nome: 'Maglietta Training',
          categoria: 'Abbigliamento',
          variante: 'Blu',
          quantita: 25,
          unita: 'pezzo',
          quantitaMinima: 8,
          sku: 'NIKE-TEE-001',
          prezzoAcquisto: 18,
          prezzoVendita: 34.99,
          note: 'Prodotto demo',
        },
      }),
      prisma.product.create({
        data: {
          brand: 'Adidas',
          nome: 'Felpa Zip',
          categoria: 'Abbigliamento',
          variante: 'Nero',
          quantita: 18,
          unita: 'pezzo',
          quantitaMinima: 6,
          sku: 'ADIDAS-HOOD-001',
          prezzoAcquisto: 32,
          prezzoVendita: 69.99,
          note: 'Prodotto demo',
        },
      }),
      prisma.product.create({
        data: {
          brand: 'Adidas',
          nome: 'Zaino Sport',
          categoria: 'Accessori',
          variante: 'Rosso',
          quantita: 12,
          unita: 'pezzo',
          quantitaMinima: 5,
          sku: 'ADIDAS-BAG-001',
          prezzoAcquisto: 25,
          prezzoVendita: 49.99,
          note: 'Prodotto demo',
        },
      }),
      prisma.product.create({
        data: {
          brand: 'Puma',
          nome: 'Cappellino',
          categoria: 'Accessori',
          variante: 'Bianco',
          quantita: 30,
          unita: 'pezzo',
          quantitaMinima: 10,
          sku: 'PUMA-CAP-001',
          prezzoAcquisto: 9,
          prezzoVendita: 19.99,
          note: 'Prodotto demo',
        },
      }),
      prisma.product.create({
        data: {
          brand: 'Gucci',
          nome: 'Cintura',
          categoria: 'Accessori',
          variante: 'Verde',
          quantita: 5,
          unita: 'pezzo',
          quantitaMinima: 5,
          sku: 'GUCCI-BELT-001',
          prezzoAcquisto: 120,
          prezzoVendita: 249.99,
          note: 'Prodotto demo a scorta minima',
        },
      }),
    ]);

    const order1 = await prisma.order.create({
      data: {
        codiceEsterno: 'EXT-001',
        nomeAcquirente: 'Giovanni Bianchi',
        sitoVendita: 'eBay',
        dataVendita: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        tipoCorriere: 'BRT',
        courierId: courier1.id,
        stato: 'IN_CONSEGNA',
        note: 'Ordine urgente',
        createdById: admin.id,
      },
    });

    await prisma.orderItem.create({
      data: {
        orderId: order1.id,
        productId: products[0].id,
        quantita: 2,
        nomeProdottoSnapshot: products[0].nome,
        brandSnapshot: products[0].brand,
        varianteSnapshot: products[0].variante,
      },
    });
    await recordSaleMovement(products[0], order1.id, admin.id, 2, 'Vendita tramite ordine 1');

    const order2 = await prisma.order.create({
      data: {
        codiceEsterno: 'EXT-002',
        nomeAcquirente: 'Lucia Ferrari',
        sitoVendita: 'Instagram',
        dataVendita: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        tipoCorriere: 'InPost',
        courierId: courier1.id,
        stato: 'CONSEGNATO',
        dataConsegna: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        consegnatoDaId: courier1.id,
        noteConsegna: 'Consegnato al cliente',
        createdById: admin.id,
      },
    });

    await prisma.orderItem.create({
      data: {
        orderId: order2.id,
        productId: products[1].id,
        quantita: 1,
        nomeProdottoSnapshot: products[1].nome,
        brandSnapshot: products[1].brand,
        varianteSnapshot: products[1].variante,
      },
    });
    await recordSaleMovement(products[1], order2.id, admin.id, 1, 'Vendita tramite ordine 2');

    const order3 = await prisma.order.create({
      data: {
        codiceEsterno: 'EXT-003',
        nomeAcquirente: 'Matteo Rossi',
        sitoVendita: 'Vinted',
        dataVendita: new Date(),
        stato: 'CREATO',
        note: 'Ordine appena creato',
        createdById: admin.id,
      },
    });

    await prisma.orderItem.create({
      data: {
        orderId: order3.id,
        productId: products[2].id,
        quantita: 3,
        nomeProdottoSnapshot: products[2].nome,
        brandSnapshot: products[2].brand,
        varianteSnapshot: products[2].variante,
      },
    });
    await recordSaleMovement(products[2], order3.id, admin.id, 3, 'Vendita tramite ordine 3');

    console.log('Database seeded successfully');
    console.log(`Admin created: ${admin.email}`);
    console.log(`Courier 1 created and approved: ${courier1.email}`);
    console.log(`Courier 2 created (pending): ${courier2.email}`);
    console.log(`${products.length} products created`);
    console.log('3 sample orders created');
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
