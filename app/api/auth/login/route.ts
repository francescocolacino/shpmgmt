import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, validatePassword } from '@/app/services/userService';
import { createSession } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email e password sono obbligatori' },
        { status: 400 }
      );
    }

    const user = await getUserByEmail(email);

    if (!user) {
      return NextResponse.json(
        { error: 'Email o password non validi' },
        { status: 401 }
      );
    }

    if (!user.attivo) {
      return NextResponse.json(
        { error: 'Account disattivato' },
        { status: 403 }
      );
    }

    if (user.ruolo === 'CORRIERE' && user.statoApprovazione !== 'APPROVATO') {
      return NextResponse.json(
        { error: 'Il tuo account non è ancora stato approvato' },
        { status: 403 }
      );
    }

    const passwordValid = await validatePassword(password, user.passwordHash);

    if (!passwordValid) {
      return NextResponse.json(
        { error: 'Email o password non validi' },
        { status: 401 }
      );
    }

    await createSession(
      user.id,
      user.email,
      user.nome,
      user.cognome,
      user.ruolo,
      user.statoApprovazione
    );

    return NextResponse.json(
      {
        message: 'Login effettuato',
        user: {
          id: user.id,
          email: user.email,
          nome: user.nome,
          cognome: user.cognome,
          ruolo: user.ruolo,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Errore durante il login' },
      { status: 500 }
    );
  }
}
