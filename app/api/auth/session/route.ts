import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session.userId) {
      return NextResponse.json(
        { error: 'Non autenticato' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        user: {
          userId: session.userId,
          email: session.email,
          nome: session.nome,
          cognome: session.cognome,
          ruolo: session.ruolo,
          statoApprovazione: session.statoApprovazione,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Session error:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero della sessione' },
      { status: 500 }
    );
  }
}
