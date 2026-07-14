import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { approveCourier, rejectCourier, suspendCourier } from '@/app/services/userService';
import { logAdminAction } from '@/app/services/adminLogService';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; action: string }> }
) {
  try {
    const { id, action } = await params;
    const session = await getSession();

    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    switch (action) {
      case 'approve':
        const approved = await approveCourier(id);
        await logAdminAction({
          userId: session.userId,
          azione: 'COURIER_APPROVE',
          descrizione: `Approvato corriere ${approved.email}`,
          tabella: 'User',
          recordId: approved.id,
        });
        return NextResponse.json({ user: approved }, { status: 200 });

      case 'reject':
        const rejected = await rejectCourier(id);
        await logAdminAction({
          userId: session.userId,
          azione: 'COURIER_REJECT',
          descrizione: `Rifiutato corriere ${rejected.email}`,
          tabella: 'User',
          recordId: rejected.id,
        });
        return NextResponse.json({ user: rejected }, { status: 200 });

      case 'suspend':
        const suspended = await suspendCourier(id);
        await logAdminAction({
          userId: session.userId,
          azione: 'COURIER_SUSPEND',
          descrizione: `Sospeso corriere ${suspended.email}`,
          tabella: 'User',
          recordId: suspended.id,
        });
        return NextResponse.json({ user: suspended }, { status: 200 });

      default:
        return NextResponse.json(
          { error: 'Azione non valida' },
          { status: 400 }
        );
    }
  } catch (error: any) {
    console.error('Courier action error:', error);
    return NextResponse.json(
      { error: error.message || 'Errore nell\'esecuzione dell\'azione' },
      { status: 500 }
    );
  }
}
