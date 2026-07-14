import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/db';
import { logAdminAction } from '@/app/services/adminLogService';

export const dynamic = 'force-dynamic';

const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export async function GET() {
  try {
    const session = await getSession();
    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const [products, expenses, orders] = await prisma.$transaction([
      prisma.product.findMany({
        select: {
          id: true,
          quantita: true,
          prezzoAcquisto: true,
        },
      }),
      prisma.expense.findMany({
        orderBy: [{ data: 'desc' }, { createdAt: 'desc' }],
        include: {
          createdBy: {
            select: { nome: true, cognome: true },
          },
        },
      }),
      prisma.order.findMany({
        where: { stato: { not: 'ANNULLATO' } },
        orderBy: { dataVendita: 'desc' },
        select: {
          id: true,
          codiceEsterno: true,
          nomeAcquirente: true,
          dataVendita: true,
          stato: true,
          items: {
            select: {
              quantita: true,
              prezzoVendita: true,
              prezzoAcquisto: true,
            },
          },
        },
      }),
    ]);

    const inventoryInvestment = roundMoney(products.reduce(
      (total, product) =>
        total + Number(product.prezzoAcquisto ?? 0) * product.quantita,
      0
    ));
    const manualExpenseTotal = roundMoney(expenses.reduce(
      (total, expense) => total + Number(expense.importo),
      0
    ));

    const orderEarnings = orders.map((order) => {
      const saleTotal = roundMoney(order.items.reduce(
        (total, item) => total + Number(item.prezzoVendita ?? 0) * item.quantita,
        0
      ));
      const purchaseTotal = roundMoney(order.items.reduce(
        (total, item) => total + Number(item.prezzoAcquisto ?? 0) * item.quantita,
        0
      ));

      return {
        id: order.id,
        codiceEsterno: order.codiceEsterno,
        nomeAcquirente: order.nomeAcquirente,
        dataVendita: order.dataVendita,
        stato: order.stato,
        saleTotal,
        purchaseTotal,
        netEarning: roundMoney(saleTotal - purchaseTotal),
      };
    });
    const completedOrderEarnings = orderEarnings.filter(
      (order) => order.stato === 'CONSEGNATO'
    );
    const pendingOrderEarnings = orderEarnings.filter(
      (order) => order.stato !== 'CONSEGNATO'
    );
    const netEarningsTotal = roundMoney(completedOrderEarnings.reduce(
      (total, order) => total + order.netEarning,
      0
    ));
    const pendingBalance = roundMoney(pendingOrderEarnings.reduce(
      (total, order) => total + order.netEarning,
      0
    ));
    const totalInvested = roundMoney(inventoryInvestment + manualExpenseTotal);
    const currentBalance = roundMoney(netEarningsTotal - totalInvested);

    return NextResponse.json({
      summary: {
        inventoryInvestment,
        manualExpenseTotal,
        totalInvested,
        netEarningsTotal,
        pendingBalance,
        currentBalance,
      },
      expenses,
      completedOrderEarnings,
      pendingOrderEarnings,
    });
  } catch (error) {
    console.error('Get finances error:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero dei dati finanziari' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const body = await request.json();
    const nome = String(body.nome ?? '').trim();
    const importo = Number(body.importo);
    const dateValue = String(body.data ?? '');
    const data = new Date(`${dateValue}T12:00:00`);

    if (!nome || nome.length > 120) {
      return NextResponse.json({ error: 'Inserisci un nome spesa valido' }, { status: 400 });
    }
    if (!Number.isFinite(importo) || importo <= 0) {
      return NextResponse.json({ error: 'Inserisci un importo maggiore di zero' }, { status: 400 });
    }
    if (!dateValue || Number.isNaN(data.getTime())) {
      return NextResponse.json({ error: 'Inserisci una data valida' }, { status: 400 });
    }

    const expense = await prisma.expense.create({
      data: {
        nome,
        importo,
        data,
        createdById: session.userId,
      },
    });

    await logAdminAction({
      userId: session.userId,
      azione: 'EXPENSE_CREATE',
      descrizione: `Inserita spesa ${nome} di ${importo.toFixed(2)} EUR`,
      tabella: 'Expense',
      recordId: expense.id,
    });

    return NextResponse.json({ expense }, { status: 201 });
  } catch (error) {
    console.error('Create expense error:', error);
    return NextResponse.json(
      { error: 'Errore nella creazione della spesa' },
      { status: 500 }
    );
  }
}
