import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import prisma from '@/lib/db';

export interface SessionData {
  userId?: string;
  email?: string;
  nome?: string;
  cognome?: string;
  ruolo?: string;
  statoApprovazione?: string;
}

const sessionConfig = {
  cookieName: 'shop_session',
  password: process.env.IRON_SESSION_SECRET || 'default-secret-key-change-in-production-min-32',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 7, // 1 week
  },
};

async function getRawSession() {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionConfig);
}

function clearSessionData(session: SessionData) {
  delete session.userId;
  delete session.email;
  delete session.nome;
  delete session.cognome;
  delete session.ruolo;
  delete session.statoApprovazione;
}

export async function getSession() {
  const session = await getRawSession();

  if (!session.userId) return session;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      nome: true,
      cognome: true,
      ruolo: true,
      statoApprovazione: true,
      attivo: true,
    },
  });

  const canAccess =
    user?.attivo &&
    (user.ruolo === 'ADMIN' ||
      (user.ruolo === 'CORRIERE' && user.statoApprovazione === 'APPROVATO'));

  if (!user || !canAccess) {
    session.destroy();
    clearSessionData(session);
    return session;
  }

  // Never trust role or approval data stored in an old cookie.
  session.email = user.email;
  session.nome = user.nome;
  session.cognome = user.cognome;
  session.ruolo = user.ruolo;
  session.statoApprovazione = user.statoApprovazione;

  return session;
}

export async function createSession(
  userId: string,
  email: string,
  nome: string,
  cognome: string,
  ruolo: string,
  statoApprovazione: string
) {
  const session = await getRawSession();
  session.userId = userId;
  session.email = email;
  session.nome = nome;
  session.cognome = cognome;
  session.ruolo = ruolo;
  session.statoApprovazione = statoApprovazione;
  await session.save();
}

export async function destroySession() {
  const session = await getRawSession();
  session.destroy();
}

export async function requireAuth() {
  const session = await getSession();
  if (!session.userId) {
    throw new Error('Not authenticated');
  }
  return session;
}

export async function requireRole(role: string) {
  const session = await getSession();
  if (!session.userId || session.ruolo !== role) {
    throw new Error('Unauthorized');
  }
  return session;
}
