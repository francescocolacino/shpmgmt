import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getOrderById } from '@/app/services/orderService';
import { readFile } from 'fs/promises';
import path from 'path';

function getUploadDir() {
  return process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(process.cwd(), 'storage', 'labels');
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session.userId) {
      return NextResponse.json(
        { error: 'Non autenticato' },
        { status: 401 }
      );
    }

    const order = await getOrderById(id);

    if (!order) {
      return NextResponse.json(
        { error: 'Ordine non trovato' },
        { status: 404 }
      );
    }

    // Solo admin e corriere assegnato possono scaricare
    if (
      session.ruolo !== 'ADMIN' &&
      (session.ruolo !== 'CORRIERE' || order.courierId !== session.userId)
    ) {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    if (!order.etichettaPath) {
      return NextResponse.json(
        { error: 'Etichetta non disponibile' },
        { status: 404 }
      );
    }

    const storedFilename = path.basename(order.etichettaPath);
    if (storedFilename !== order.etichettaPath) {
      return NextResponse.json(
        { error: 'Accesso negato' },
        { status: 403 }
      );
    }
    const filePath = path.join(getUploadDir(), storedFilename);

    const fileBuffer = await readFile(filePath);
    const mimeType = storedFilename.endsWith('.pdf')
      ? 'application/pdf'
      : storedFilename.endsWith('.png')
      ? 'image/png'
      : 'image/jpeg';

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': mimeType,
        'Content-Disposition': `attachment; filename="${path.basename(filePath)}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error: any) {
    console.error('Download label error:', error);
    return NextResponse.json(
      { error: 'Errore nel download del file' },
      { status: 500 }
    );
  }
}
