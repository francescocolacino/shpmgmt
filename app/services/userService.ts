import prisma from '@/lib/db';
import bcrypt from 'bcryptjs';

const publicUserSelect = {
  id: true,
  nome: true,
  cognome: true,
  email: true,
  ruolo: true,
  statoApprovazione: true,
  attivo: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
  });
}

export async function createUser(
  nome: string,
  cognome: string,
  email: string,
  password: string,
  ruolo: string
) {
  const existingUser = await getUserByEmail(email);
  if (existingUser) {
    throw new Error('User already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  return prisma.user.create({
    data: {
      nome,
      cognome,
      email: email.toLowerCase(),
      passwordHash,
      ruolo,
      statoApprovazione: ruolo === 'ADMIN' ? 'APPROVATO' : 'IN_ATTESA',
    },
  });
}

export async function validatePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function getPendingCouriers() {
  return prisma.user.findMany({
    where: {
      ruolo: 'CORRIERE',
      statoApprovazione: 'IN_ATTESA',
    },
    orderBy: {
      createdAt: 'asc',
    },
    select: publicUserSelect,
  });
}

export async function getApprovedCouriers() {
  return prisma.user.findMany({
    where: {
      ruolo: 'CORRIERE',
      statoApprovazione: 'APPROVATO',
    },
    orderBy: {
      cognome: 'asc',
    },
    select: publicUserSelect,
  });
}

export async function getSuspendedCouriers() {
  return prisma.user.findMany({
    where: {
      ruolo: 'CORRIERE',
      statoApprovazione: 'RIFIUTATO',
    },
    orderBy: {
      updatedAt: 'desc',
    },
    select: publicUserSelect,
  });
}

async function setCourierApproval(courierId: string, statoApprovazione: string) {
  const result = await prisma.user.updateMany({
    where: { id: courierId, ruolo: 'CORRIERE' },
    data: { statoApprovazione },
  });
  if (result.count !== 1) throw new Error('Corriere non trovato');

  return prisma.user.findUniqueOrThrow({
    where: { id: courierId },
    select: publicUserSelect,
  });
}

export async function approveCourier(courierId: string) {
  return setCourierApproval(courierId, 'APPROVATO');
}

export async function rejectCourier(courierId: string) {
  return setCourierApproval(courierId, 'RIFIUTATO');
}

export async function suspendCourier(courierId: string) {
  return setCourierApproval(courierId, 'RIFIUTATO');
}

export async function getCourierStats(courierId: string) {
  const assignedCount = await prisma.order.count({
    where: { courierId },
  });

  const completedCount = await prisma.order.count({
    where: {
      courierId,
      stato: 'CONSEGNATO',
    },
  });

  return {
    assigned: assignedCount,
    completed: completedCount,
  };
}
