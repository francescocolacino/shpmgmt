import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getOrderById,
  updateOrder,
  updateOrderStatus,
  cancelOrder,
  deleteCancelledOrder,
} from '@/app/services/orderService';
import { validateOrderData } from '@/app/validations';
import { logAdminAction } from '@/app/services/adminLogService';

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

    // Corrieri possono visualizzare solo i loro ordini
    if (session.ruolo === 'CORRIERE' && order.courierId !== session.userId) {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    return NextResponse.json({ order }, { status: 200 });
  } catch (error) {
    console.error('Get order error:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero dell\'ordine' },
      { status: 500 }
    );
  }
}

export async function PUT(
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

    // Corrieri possono aggiornare solo i loro ordini e solo stati specifici
    if (session.ruolo === 'CORRIERE') {
      if (order.courierId !== session.userId) {
        return NextResponse.json(
          { error: 'Non autorizzato' },
          { status: 403 }
        );
      }

      const { newStatus, noteConsegna } = await request.json();

      const allowedStatuses = ['PRESO_IN_CARICO', 'IN_CONSEGNA', 'CONSEGNATO'];
      if (!allowedStatuses.includes(newStatus)) {
        return NextResponse.json(
          { error: 'Non puoi impostare questo stato' },
          { status: 403 }
        );
      }

      const courierTransitions: Record<string, string[]> = {
        ASSEGNATO: ['PRESO_IN_CARICO'],
        PRESO_IN_CARICO: ['IN_CONSEGNA'],
        IN_CONSEGNA: ['CONSEGNATO'],
      };
      if (!courierTransitions[order.stato]?.includes(newStatus)) {
        return NextResponse.json(
          { error: `Transizione da ${order.stato} a ${newStatus} non consentita` },
          { status: 409 }
        );
      }

      const updated = await updateOrderStatus(
        id,
        newStatus,
        session.userId,
        noteConsegna
      );

      return NextResponse.json({ order: updated }, { status: 200 });
    }

    // Amministratori
    if (session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    const { newStatus, noteConsegna } = await request.json();

    const updated = await updateOrderStatus(
      id,
      newStatus,
      session.userId,
      noteConsegna
    );

    await logAdminAction({
      userId: session.userId,
      azione: 'ORDER_STATUS_UPDATE',
      descrizione: `Aggiornato stato ordine a ${newStatus}`,
      tabella: 'Order',
      recordId: id,
    });

    return NextResponse.json({ order: updated }, { status: 200 });
  } catch (error: any) {
    console.error('Update order error:', error);
    return NextResponse.json(
      { error: error.message || 'Errore nell\'aggiornamento dell\'ordine' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    const data = await request.json();
    const validation = validateOrderData(data);
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Dati non validi', details: validation.errors },
        { status: 400 }
      );
    }

    const updated = await updateOrder(
      id,
      {
        nomeAcquirente: data.nomeAcquirente,
        sitoVendita: data.sitoVendita === 'altro' ? 'altro' : data.sitoVendita,
        altroSitoVendita: data.sitoVendita === 'altro' ? data.altroSitoVendita : undefined,
        codiceEsterno: data.codiceEsterno,
        dataVendita: new Date(data.dataVendita),
        note: data.note,
        tipoCorriere: data.tipoCorriere,
        courierId: data.courierId,
        items: data.items,
      },
      session.userId
    );

    await logAdminAction({
      userId: session.userId,
      azione: 'ORDER_UPDATE',
      descrizione: `Modificato ordine ${id}`,
      tabella: 'Order',
      recordId: id,
    });

    return NextResponse.json({ order: updated }, { status: 200 });
  } catch (error: any) {
    console.error('Update order details error:', error);
    return NextResponse.json(
      { error: error.message || "Errore nella modifica dell'ordine" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    const order = await getOrderById(id);

    if (!order) {
      return NextResponse.json(
        { error: 'Ordine non trovato' },
        { status: 404 }
      );
    }

    if (order.stato === 'ANNULLATO') {
      await deleteCancelledOrder(id);

      await logAdminAction({
        userId: session.userId,
        azione: 'ORDER_DELETE',
        descrizione: `Eliminato definitivamente ordine annullato ${id}`,
        tabella: 'Order',
        recordId: id,
      });

      return NextResponse.json(
        { message: 'Ordine eliminato definitivamente', deleted: true },
        { status: 200 }
      );
    }

    await cancelOrder(id, session.userId);

    await logAdminAction({
      userId: session.userId,
      azione: 'ORDER_CANCEL',
      descrizione: `Annullato ordine ${id}`,
      tabella: 'Order',
      recordId: id,
    });

    return NextResponse.json(
      { message: 'Ordine annullato con successo' },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Cancel order error:', error);
    return NextResponse.json(
      { error: error.message || 'Errore nell\'annullamento dell\'ordine' },
      { status: 500 }
    );
  }
}
