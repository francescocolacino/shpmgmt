import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getOrders,
  createOrder,
  getOrderStats,
  getCourierOrderStats,
  getRecentOrders,
  getSalesBySite,
} from '@/app/services/orderService';
import { validateOrderData } from '@/app/validations';
import { logAdminAction } from '@/app/services/adminLogService';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session.userId) {
      return NextResponse.json(
        { error: 'Non autenticato' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    if (type === 'stats') {
      if (session.ruolo === 'ADMIN') {
        const stats = await getOrderStats();
        return NextResponse.json({ stats }, { status: 200 });
      }

      if (session.ruolo === 'CORRIERE') {
        const stats = await getCourierOrderStats(session.userId);
        return NextResponse.json(stats, { status: 200 });
      }

      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    if (type === 'recent') {
      if (session.ruolo !== 'ADMIN') {
        return NextResponse.json(
          { error: 'Non autorizzato' },
          { status: 403 }
        );
      }
      const orders = await getRecentOrders(10);
      return NextResponse.json({ orders }, { status: 200 });
    }

    if (type === 'sales-by-site') {
      if (session.ruolo !== 'ADMIN') {
        return NextResponse.json(
          { error: 'Non autorizzato' },
          { status: 403 }
        );
      }
      const sales = await getSalesBySite();
      return NextResponse.json({ sales }, { status: 200 });
    }

    const stato = searchParams.get('stato') || undefined;
    let courierId = searchParams.get('courierId') || undefined;
    const search = searchParams.get('search') || undefined;

    // Corrieri non possono filtrare per ID di altro corriere
    if (session.ruolo === 'CORRIERE') {
      courierId = session.userId;
    }

    const orders = await getOrders({
      stato,
      courierId,
      search,
    });

    return NextResponse.json({ orders }, { status: 200 });
  } catch (error) {
    console.error('Get orders error:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero degli ordini' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session.userId) {
      return NextResponse.json(
        { error: 'Non autenticato' },
        { status: 401 }
      );
    }

    if (session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Solo gli amministratori possono creare ordini' },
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

    const order = await createOrder({
      nomeAcquirente: data.nomeAcquirente,
      sitoVendita: data.sitoVendita === 'altro' ? 'altro' : data.sitoVendita,
      altroSitoVendita: data.sitoVendita === 'altro' ? data.altroSitoVendita : undefined,
      codiceEsterno: data.codiceEsterno,
      dataVendita: new Date(data.dataVendita),
      note: data.note,
      tipoCorriere: data.tipoCorriere,
      courierId: data.courierId,
      items: data.items,
      createdById: session.userId,
    });

    if (order) {
      await logAdminAction({
        userId: session.userId,
        azione: 'ORDER_CREATE',
        descrizione: `Creato ordine per ${order.nomeAcquirente}`,
        tabella: 'Order',
        recordId: order.id,
      });
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (error: any) {
    console.error('Create order error:', error);
    return NextResponse.json(
      { error: error.message || 'Errore nella creazione dell\'ordine' },
      { status: 500 }
    );
  }
}
