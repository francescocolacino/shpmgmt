import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getAdminLogs } from '@/app/services/adminLogService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Number.parseInt(searchParams.get('page') || '1', 10);
    const limit = Number.parseInt(searchParams.get('limit') || '25', 10);
    const action = searchParams.get('action') || undefined;
    const search = searchParams.get('search') || undefined;

    const result = await getAdminLogs({ page, limit, action, search });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Get admin logs error:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero dei log' },
      { status: 500 }
    );
  }
}
