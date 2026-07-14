import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { loadLocalEnv } from './loadEnv.ts';

loadLocalEnv();

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error('ADMIN_EMAIL e ADMIN_PASSWORD sono obbligatori');
  }
  const nome = process.env.ADMIN_NAME || 'Admin';
  const cognome = process.env.ADMIN_SURNAME || 'Shop';
  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      nome,
      cognome,
      passwordHash,
      ruolo: 'ADMIN',
      statoApprovazione: 'APPROVATO',
      attivo: true,
    },
    create: {
      nome,
      cognome,
      email,
      passwordHash,
      ruolo: 'ADMIN',
      statoApprovazione: 'APPROVATO',
      attivo: true,
    },
  });

  console.log(`Admin ready: ${admin.email}`);
}

main()
  .catch((error) => {
    console.error('Admin creation failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
