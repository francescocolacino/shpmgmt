import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const page = Math.max(1, Number(request.nextUrl.searchParams.get('page')) || 1);
    const limit = Math.min(
      100,
      Math.max(10, Number(request.nextUrl.searchParams.get('limit')) || 20)
    );
    const tipo = request.nextUrl.searchParams.get('tipo')?.trim();
    const search = request.nextUrl.searchParams.get('search')?.trim();

    const where: Prisma.InventoryMovementWhereInput = {};
    if (tipo) where.tipo = tipo;
    if (search) {
      where.OR = [
        { orderId: { contains: search, mode: 'insensitive' } },
        { note: { contains: search, mode: 'insensitive' } },
        {
          product: {
            is: {
              OR: [
                { nome: { contains: search, mode: 'insensitive' } },
                { brand: { contains: search, mode: 'insensitive' } },
                { sku: { contains: search, mode: 'insensitive' } },
              ],
            },
          },
        },
      ];
    }

    const [movements, total] = await prisma.$transaction([
      prisma.inventoryMovement.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            select: { id: true, brand: true, nome: true, variante: true, sku: true },
          },
          user: { select: { id: true, nome: true, cognome: true, email: true } },
          order: { select: { id: true, codiceEsterno: true } },
        },
      }),
      prisma.inventoryMovement.count({ where }),
    ]);

    return NextResponse.json({
      movements,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error('Get inventory movements error:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero dei movimenti' },
      { status: 500 }
    );
  }
}
