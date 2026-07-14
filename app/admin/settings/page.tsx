'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

interface AdminLog {
  id: string;
  userId: string;
  azione: string;
  descrizione: string;
  tabella?: string;
  recordId?: string;
  createdAt: string;
}

interface LogsResponse {
  logs: AdminLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  actions: string[];
}

export default function SettingsPage() {
  const [logsData, setLogsData] = useState<LogsResponse | null>(null);
  const [productStats, setProductStats] = useState({
    totalCount: 0,
    totalQuantity: 0,
    lowStockCount: 0,
  });
  const [orderStats, setOrderStats] = useState({
    total: 0,
    pending: 0,
    delivered: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    loadLogs();
  }, [search, action, page]);

  const loadStats = async () => {
    try {
      const [productsRes, ordersRes] = await Promise.all([
        fetch('/api/products/stats'),
        fetch('/api/orders?type=stats'),
      ]);

      if (productsRes.ok) {
        const data = await productsRes.json();
        setProductStats({
          totalCount: data.totalCount || 0,
          totalQuantity: data.totalQuantity || 0,
          lowStockCount: data.lowStockCount || 0,
        });
      }

      if (ordersRes.ok) {
        const data = await ordersRes.json();
        setOrderStats(data.stats);
      }
    } catch {
      toast.error('Errore nel caricamento statistiche');
    }
  };

  const loadLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });
      if (search) params.append('search', search);
      if (action) params.append('action', action);

      const response = await fetch(`/api/admin/logs?${params}`);
      if (!response.ok) {
        toast.error('Errore nel caricamento log');
        return;
      }

      const data = await response.json();
      setLogsData(data);
    } catch {
      toast.error('Errore nel caricamento log');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Impostazioni</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="card">
          <p className="text-sm text-gray-500">Prodotti</p>
          <p className="text-3xl font-bold">{productStats.totalCount}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Scorte totali</p>
          <p className="text-3xl font-bold">{productStats.totalQuantity}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Ordini aperti</p>
          <p className="text-3xl font-bold">{orderStats.pending}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Scorte basse</p>
          <p className="text-3xl font-bold">{productStats.lowStockCount}</p>
        </div>
      </div>

      <div className="card mb-6">
        <h2 className="text-xl font-bold mb-4">Configurazione progetto</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-gray-500">Framework</p>
            <p className="font-semibold">Next.js 16 / App Router</p>
          </div>
          <div>
            <p className="text-gray-500">Database</p>
            <p className="font-semibold">PostgreSQL via Prisma</p>
          </div>
          <div>
            <p className="text-gray-500">File etichette</p>
            <p className="font-semibold">Storage privato configurabile</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col gap-4 mb-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-xl font-bold">Log amministrativi</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 lg:w-2/3">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cerca nei log..."
              className="input-field"
            />
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
              className="input-field"
            >
              <option value="">Tutte le azioni</option>
              {logsData?.actions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <button
              className="btn-secondary"
              onClick={() => {
                setSearch('');
                setAction('');
                setPage(1);
              }}
            >
              Ripristina
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loader"></div>
        ) : logsData && logsData.logs.length > 0 ? (
          <>
            <div className="table-container">
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-3 py-2 text-left">Data</th>
                    <th className="px-3 py-2 text-left">Azione</th>
                    <th className="px-3 py-2 text-left">Descrizione</th>
                    <th className="px-3 py-2 text-left">Record</th>
                    <th className="px-3 py-2 text-left">Admin</th>
                  </tr>
                </thead>
                <tbody>
                  {logsData.logs.map((log) => (
                    <tr key={log.id} className="border-t">
                      <td className="px-3 py-2">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-3 py-2">
                        <span className="badge badge-primary">{log.azione}</span>
                      </td>
                      <td className="px-3 py-2">{log.descrizione}</td>
                      <td className="px-3 py-2">
                        {log.tabella || '-'} {log.recordId ? log.recordId.slice(0, 8) : ''}
                      </td>
                      <td className="px-3 py-2">{log.userId.slice(0, 8)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-gray-600">
                Pagina {logsData.pagination.page} di {logsData.pagination.totalPages} - {logsData.pagination.total} log
              </p>
              <div className="flex gap-2">
                <button
                  className="btn-secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Precedente
                </button>
                <button
                  className="btn-secondary"
                  disabled={page >= logsData.pagination.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Successiva
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="py-8 text-center text-gray-600">
            Nessun log trovato
          </div>
        )}
      </div>
    </div>
  );
}
