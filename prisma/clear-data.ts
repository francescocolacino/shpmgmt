import { PrismaClient } from '@prisma/client';
import { loadLocalEnv } from './loadEnv.ts';

loadLocalEnv();

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction([
    prisma.inventoryMovement.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.product.deleteMany(),
    prisma.adminLog.deleteMany(),
    prisma.user.deleteMany({
      where: {
        ruolo: 'CORRIERE',
      },
    }),
  ]);

  console.log('Database business data cleared');
}

main()
  .catch((error) => {
    console.error('Database clear failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
