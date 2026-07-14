'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface Stats {
  totalCount: number;
  totalQuantity: number;
  lowStockCount: number;
}

interface OrderStats {
  total: number;
  pending: number;
  delivered: number;
  cancelled: number;
}

export default function AdminDashboard() {
  const [productStats, setProductStats] = useState<Stats | null>(null);
  const [orderStats, setOrderStats] = useState<OrderStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [salesBySite, setSalesBySite] = useState<any[]>([]);
  const [pendingCouriers, setPendingCouriers] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Load product stats
      const productRes = await fetch('/api/products/stats');
      if (productRes.ok) {
        const data = await productRes.json();
        setProductStats(data);
      }

      // Load order stats
      const orderStatsRes = await fetch('/api/orders?type=stats');
      if (orderStatsRes.ok) {
        const data = await orderStatsRes.json();
        setOrderStats(data.stats);
      }

      // Load recent orders
      const recentRes = await fetch('/api/orders?type=recent');
      if (recentRes.ok) {
        const data = await recentRes.json();
        setRecentOrders(data.orders);
      }

      // Load sales by site
      const salesRes = await fetch('/api/orders?type=sales-by-site');
      if (salesRes.ok) {
        const data = await salesRes.json();
        setSalesBySite(data.sales);
      }

      // Load pending couriers
      const couriersRes = await fetch('/api/couriers?type=pending');
      if (couriersRes.ok) {
        const data = await couriersRes.json();
        setPendingCouriers(data.couriers.length);
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
      toast.error('Errore nel caricamento della dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="loader"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Panoramica</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Prodotti */}
        <div className="card">
          <h3 className="text-gray-600 text-sm font-medium">Prodotti Totali</h3>
          <p className="text-3xl font-bold mt-2">{productStats?.totalCount || 0}</p>
          <Link href="/admin/inventory" className="text-blue-600 text-sm mt-2 inline-block">
            Visualizza →
          </Link>
        </div>

        {/* Quantità */}
        <div className="card">
          <h3 className="text-gray-600 text-sm font-medium">Quantità Totale</h3>
          <p className="text-3xl font-bold mt-2">{productStats?.totalQuantity || 0}</p>
        </div>

        {/* Scorte Basse */}
        <div className="card border-l-4 border-yellow-500">
          <h3 className="text-gray-600 text-sm font-medium">Scorte Basse</h3>
          <p className="text-3xl font-bold mt-2 text-yellow-600">{productStats?.lowStockCount || 0}</p>
          <Link href="/admin/inventory?lowStock=true" className="text-yellow-600 text-sm mt-2 inline-block">
            Visualizza →
          </Link>
        </div>

        {/* Ordini Totali */}
        <div className="card">
          <h3 className="text-gray-600 text-sm font-medium">Ordini Totali</h3>
          <p className="text-3xl font-bold mt-2">{orderStats?.total || 0}</p>
          <Link href="/admin/orders" className="text-blue-600 text-sm mt-2 inline-block">
            Visualizza →
          </Link>
        </div>

        {/* Ordini In Sospeso */}
        <div className="card">
          <h3 className="text-gray-600 text-sm font-medium">Ordini da Consegnare</h3>
          <p className="text-3xl font-bold mt-2">{orderStats?.pending || 0}</p>
        </div>

        {/* Ordini Consegnati */}
        <div className="card">
          <h3 className="text-gray-600 text-sm font-medium">Ordini Consegnati</h3>
          <p className="text-3xl font-bold mt-2 text-green-600">{orderStats?.delivered || 0}</p>
        </div>

        {/* Corrieri in Attesa */}
        <div className="card border-l-4 border-blue-500">
          <h3 className="text-gray-600 text-sm font-medium">Corrieri in Attesa</h3>
          <p className="text-3xl font-bold mt-2">{pendingCouriers}</p>
          {pendingCouriers > 0 && (
            <Link href="/admin/couriers" className="text-blue-600 text-sm mt-2 inline-block">
              Gestisci →
            </Link>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Ordini Recenti</h3>
          {recentOrders.length > 0 ? (
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/admin/orders/${order.id}`}
                  className="block p-3 bg-gray-50 rounded hover:bg-gray-100 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-sm">{order.nomeAcquirente}</p>
                      <p className="text-xs text-gray-600">{order.sitoVendita}</p>
                    </div>
                    <span className="badge badge-primary">{order.stato}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-gray-600">Nessun ordine recente</p>
          )}
        </div>

        {/* Sales by Site */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Vendite per Sito</h3>
          {salesBySite.length > 0 ? (
            <div className="space-y-3">
              {salesBySite.map((sale) => (
                <div
                  key={sale.site}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded"
                >
                  <span className="font-medium">{sale.site}</span>
                  <span className="badge badge-success">{sale.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600">Nessuna vendita</p>
          )}
        </div>
      </div>

      <div className="mt-8">
        <Link href="/admin/orders/new" className="btn-primary">
          Crea Nuovo Ordine
        </Link>
      </div>
    </div>
  );
}
