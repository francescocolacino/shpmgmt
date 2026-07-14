import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getOrderById } from '@/app/services/orderService';
import prisma from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { validateFile } from '@/app/validations';

const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || '10485760');

function getUploadDir() {
  return process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(process.cwd(), 'storage', 'labels');
}

function hasValidSignature(buffer: Buffer, mimeType: string) {
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }

  if (mimeType === 'image/png') {
    return buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );
  }

  return (
    (mimeType === 'image/jpeg' || mimeType === 'image/jpg') &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[buffer.length - 2] === 0xff &&
    buffer[buffer.length - 1] === 0xd9
  );
}

export async function POST(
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

    // Solo admin e corriere assegnato possono caricare
    if (
      session.ruolo !== 'ADMIN' &&
      (session.ruolo !== 'CORRIERE' || order.courierId !== session.userId)
    ) {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'Nessun file caricato' },
        { status: 400 }
      );
    }

    const allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    const validation = validateFile(file, allowedMimes, MAX_FILE_SIZE);

    if (!validation.valid) {
      return NextResponse.json(
        { error: 'File non valido', details: validation.errors },
        { status: 400 }
      );
    }

    // Create directory if not exists
    const uploadDir = getUploadDir();
    await mkdir(uploadDir, { recursive: true });

    const extensions: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'application/pdf': '.pdf',
    };
    const ext = extensions[file.type];
    const safeFilename = `${id}_${Date.now()}${ext}`;
    const filePath = path.join(uploadDir, safeFilename);

    // Save file
    const buffer = Buffer.from(await file.arrayBuffer());
    if (!hasValidSignature(buffer, file.type)) {
      return NextResponse.json(
        { error: 'Il contenuto del file non corrisponde al formato dichiarato' },
        { status: 400 }
      );
    }
    await writeFile(filePath, buffer, { flag: 'wx' });

    // Store only an opaque filename. Files remain outside the public web root.
    await prisma.order.update({
      where: { id },
      data: { etichettaPath: safeFilename },
    });

    return NextResponse.json(
      {
        message: 'File caricato con successo',
        filePath: `/api/orders/${id}/download-label`,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Upload label error:', error);
    return NextResponse.json(
      { error: error.message || 'Errore nel caricamento del file' },
      { status: 500 }
    );
  }
}
