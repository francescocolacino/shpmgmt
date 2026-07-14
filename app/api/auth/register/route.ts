import { NextRequest, NextResponse } from 'next/server';
import { createUser, getUserByEmail } from '@/app/services/userService';
import { validateEmail, validatePassword } from '@/app/validations';

export async function POST(request: NextRequest) {
  try {
    const { nome, cognome, email, password, confirmPassword, ruolo } = await request.json();

    // Validation
    if (!nome || !cognome || !email || !password || !confirmPassword || !ruolo) {
      return NextResponse.json(
        { error: 'Tutti i campi sono obbligatori' },
        { status: 400 }
      );
    }

    if (!validateEmail(email)) {
      return NextResponse.json(
        { error: 'Email non valida' },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: 'Le password non corrispondono' },
        { status: 400 }
      );
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return NextResponse.json(
        { error: 'Password non valida', details: passwordValidation.errors },
        { status: 400 }
      );
    }

    if (ruolo === 'ADMIN') {
      return NextResponse.json(
        { error: 'Non puoi registrarti come amministratore' },
        { status: 403 }
      );
    }

    if (ruolo !== 'CORRIERE') {
      return NextResponse.json(
        { error: 'Ruolo non valido' },
        { status: 400 }
      );
    }

    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return NextResponse.json(
        { error: 'Email già registrata' },
        { status: 409 }
      );
    }

    const user = await createUser(
      nome.trim(),
      cognome.trim(),
      email.toLowerCase().trim(),
      password,
      ruolo
    );

    return NextResponse.json(
      {
        message: 'Registrazione effettuata con successo',
        user: {
          id: user.id,
          email: user.email,
          nome: user.nome,
          cognome: user.cognome,
          ruolo: user.ruolo,
          statoApprovazione: user.statoApprovazione,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Errore durante la registrazione' },
      { status: 500 }
    );
  }
}
