'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface Order {
  id: string;
  codiceEsterno?: string;
  nomeAcquirente: string;
  sitoVendita: string;
  dataVendita: string;
  stato: string;
  courier?: {
    nome: string;
    cognome: string;
  };
}

const statusColors: Record<string, string> = {
  CREATO: 'bg-gray-100 text-gray-800',
  ASSEGNATO: 'bg-blue-100 text-blue-800',
  PRESO_IN_CARICO: 'bg-yellow-100 text-yellow-800',
  IN_CONSEGNA: 'bg-orange-100 text-orange-800',
  CONSEGNATO: 'bg-green-100 text-green-800',
  ANNULLATO: 'bg-red-100 text-red-800',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroStato, setFiltroStato] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadOrders();
  }, [filtroStato, searchTerm]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filtroStato) params.append('stato', filtroStato);
      if (searchTerm) params.append('search', searchTerm);

      const response = await fetch(`/api/orders?${params}`);
      if (!response.ok) {
        toast.error('Errore nel caricamento degli ordini');
        return;
      }

      const data = await response.json();
      setOrders(data.orders);
    } catch {
      toast.error('Errore nel caricamento degli ordini');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!confirm('Sicuro di voler annullare questo ordine e ripristinare le scorte?')) return;

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (response.ok) {
        toast.success('Ordine annullato');
        loadOrders();
      } else {
        toast.error(data.error || "Errore nell'annullamento");
      }
    } catch {
      toast.error("Errore nell'annullamento");
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm('Eliminare definitivamente questo ordine annullato? Questa operazione non può essere annullata.')) return;

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (response.ok && data.deleted) {
        toast.success('Ordine eliminato definitivamente');
        loadOrders();
      } else {
        toast.error(data.error || "Errore nell'eliminazione");
      }
    } catch {
      toast.error("Errore nell'eliminazione");
    }
  };

  if (loading) return <div className="loader"></div>;

  return (
    <div>
      <div className="flex flex-col gap-4 mb-8 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="text-3xl font-bold">Ordini</h1>
        <Link href="/admin/orders/new" className="btn-primary">
          Nuovo ordine
        </Link>
      </div>

      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Cerca ordine..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field"
          />
          <select
            value={filtroStato}
            onChange={(e) => setFiltroStato(e.target.value)}
            className="input-field"
          >
            <option value="">Tutti gli stati</option>
            <option value="CREATO">Creato</option>
            <option value="ASSEGNATO">Assegnato</option>
            <option value="PRESO_IN_CARICO">Preso in carico</option>
            <option value="IN_CONSEGNA">In consegna</option>
            <option value="CONSEGNATO">Consegnato</option>
            <option value="ANNULLATO">Annullato</option>
          </select>
          <button
            onClick={() => {
              setSearchTerm('');
              setFiltroStato('');
            }}
            className="btn-secondary"
          >
            Ripristina filtri
          </button>
        </div>
      </div>

      <div className="card table-container">
        {orders.length > 0 ? (
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 text-left">Ordine</th>
                <th className="px-4 py-2 text-left">Acquirente</th>
                <th className="px-4 py-2 text-left">Sito</th>
                <th className="px-4 py-2 text-left">Data</th>
                <th className="px-4 py-2 text-left">Corriere</th>
                <th className="px-4 py-2 text-center">Stato</th>
                <th className="px-4 py-2 text-center">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t">
                  <td className="px-4 py-2 font-semibold">
                    {order.codiceEsterno || order.id.substring(0, 8)}
                  </td>
                  <td className="px-4 py-2">{order.nomeAcquirente}</td>
                  <td className="px-4 py-2">{order.sitoVendita}</td>
                  <td className="px-4 py-2">{new Date(order.dataVendita).toLocaleDateString()}</td>
                  <td className="px-4 py-2">
                    {order.courier ? `${order.courier.nome} ${order.courier.cognome}` : '-'}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <span className={`badge ${statusColors[order.stato] || 'bg-gray-100 text-gray-800'}`}>
                      {order.stato}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-center space-x-2">
                    <Link href={`/admin/orders/${order.id}`} className="btn-small btn-primary">
                      Dettaglio
                    </Link>
                    {order.stato !== 'CONSEGNATO' && order.stato !== 'ANNULLATO' && (
                      <button
                        onClick={() => handleCancelOrder(order.id)}
                        className="btn-small btn-danger"
                      >
                        Annulla
                      </button>
                    )}
                    {order.stato === 'ANNULLATO' && (
                      <button
                        onClick={() => handleDeleteOrder(order.id)}
                        className="btn-small btn-danger"
                      >
                        Elimina
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="py-8 text-center text-gray-600">
            Nessun ordine trovato
          </div>
        )}
      </div>
    </div>
  );
}
