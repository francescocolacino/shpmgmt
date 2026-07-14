import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/db';
import { logAdminAction } from '@/app/services/adminLogService';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const { id } = await params;
    const expense = await prisma.expense.delete({ where: { id } });

    await logAdminAction({
      userId: session.userId,
      azione: 'EXPENSE_DELETE',
      descrizione: `Eliminata spesa ${expense.nome}`,
      tabella: 'Expense',
      recordId: expense.id,
    });

    return NextResponse.json({ message: 'Spesa eliminata' });
  } catch (error) {
    console.error('Delete expense error:', error);
    return NextResponse.json(
      { error: 'Errore nella eliminazione della spesa' },
      { status: 500 }
    );
  }
}
