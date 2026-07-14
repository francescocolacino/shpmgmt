import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getPendingCouriers,
  getApprovedCouriers,
  getSuspendedCouriers,
  getCourierStats,
} from '@/app/services/userService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'pending';

    let couriers;
    switch (type) {
      case 'pending':
        couriers = await getPendingCouriers();
        break;
      case 'approved':
        couriers = await getApprovedCouriers();
        break;
      case 'suspended':
        couriers = await getSuspendedCouriers();
        break;
      default:
        return NextResponse.json(
          { error: 'Tipo non valido' },
          { status: 400 }
        );
    }

    // Add stats
    const courierData = await Promise.all(
      couriers.map(async (courier) => {
        const stats = await getCourierStats(courier.id);
        return {
          ...courier,
          stats,
        };
      })
    );

    return NextResponse.json({ couriers: courierData }, { status: 200 });
  } catch (error) {
    console.error('Get couriers error:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero dei corrieri' },
      { status: 500 }
    );
  }
}
