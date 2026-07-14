import prisma from '@/lib/db';

export async function logAdminAction(data: {
  userId: string;
  azione: string;
  descrizione: string;
  tabella?: string;
  recordId?: string;
}) {
  try {
    await prisma.adminLog.create({
      data: {
        userId: data.userId,
        azione: data.azione,
        descrizione: data.descrizione,
        tabella: data.tabella,
        recordId: data.recordId,
      },
    });
  } catch (error) {
    console.error('Admin log error:', error);
  }
}

export async function getAdminLogs(filters?: {
  action?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, filters?.page || 1);
  const limit = Math.min(100, Math.max(1, filters?.limit || 25));
  const skip = (page - 1) * limit;
  const where: any = {};

  if (filters?.action) {
    where.azione = filters.action;
  }

  if (filters?.search) {
    where.OR = [
      { azione: { contains: filters.search, mode: 'insensitive' } },
      { descrizione: { contains: filters.search, mode: 'insensitive' } },
      { tabella: { contains: filters.search, mode: 'insensitive' } },
      { recordId: { contains: filters.search, mode: 'insensitive' } },
      { userId: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  const [logs, total] = await Promise.all([
    prisma.adminLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.adminLog.count({ where }),
  ]);

  const actions = await prisma.adminLog.findMany({
    distinct: ['azione'],
    select: { azione: true },
    orderBy: { azione: 'asc' },
  });

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    actions: actions.map((item) => item.azione),
  };
}
