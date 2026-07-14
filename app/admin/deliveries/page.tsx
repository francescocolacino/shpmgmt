'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface DeliveryOrder {
  id: string;
  codiceEsterno?: string;
  nomeAcquirente: string;
  sitoVendita: string;
  tipoCorriere?: string;
  stato: string;
  dataVendita: string;
  dataConsegna?: string;
  etichettaPath?: string;
  courier?: {
    nome: string;
    cognome: string;
    email?: string;
  };
  items: Array<{
    id: string;
    quantita: number;
    nomeProdottoSnapshot: string;
    brandSnapshot: string;
    varianteSnapshot?: string;
  }>;
}

const deliveryStatuses = [
  'ASSEGNATO',
  'PRESO_IN_CARICO',
  'IN_CONSEGNA',
  'CONSEGNATO',
];

const statusLabels: Record<string, string> = {
  ASSEGNATO: 'Assegnato',
  PRESO_IN_CARICO: 'Preso in carico',
  IN_CONSEGNA: 'In consegna',
  CONSEGNATO: 'Consegnato',
};

const statusColors: Record<string, string> = {
  ASSEGNATO: 'bg-blue-100 text-blue-800',
  PRESO_IN_CARICO: 'bg-yellow-100 text-yellow-800',
  IN_CONSEGNA: 'bg-orange-100 text-orange-800',
  CONSEGNATO: 'bg-green-100 text-green-800',
};

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<DeliveryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  useEffect(() => {
    loadDeliveries();
  }, [searchTerm]);

  const loadDeliveries = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);

      const response = await fetch(`/api/orders?${params}`);
      if (!response.ok) {
        toast.error('Errore nel caricamento delle consegne');
        return;
      }

      const data = await response.json();
      const deliveryOrders = data.orders.filter((order: DeliveryOrder) =>
        deliveryStatuses.includes(order.stato)
      );
      setDeliveries(deliveryOrders);
    } catch {
      toast.error('Errore nel caricamento delle consegne');
    } finally {
      setLoading(false);
    }
  };

  const filteredDeliveries = selectedStatus
    ? deliveries.filter((order) => order.stato === selectedStatus)
    : deliveries;

  const activeCount = deliveries.filter((order) => order.stato !== 'CONSEGNATO').length;
  const deliveredCount = deliveries.filter((order) => order.stato === 'CONSEGNATO').length;
  const missingLabelCount = deliveries.filter((order) => !order.etichettaPath).length;

  if (loading) return <div className="loader"></div>;

  return (
    <div>
      <div className="flex flex-col gap-4 mb-8 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="text-3xl font-bold">Consegne</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/orders/new" className="btn-primary">
            Nuovo ordine
          </Link>
          <Link href="/admin/orders" className="btn-secondary">
            Tutti gli ordini
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card">
          <p className="text-sm text-gray-500">In corso</p>
          <p className="text-3xl font-bold">{activeCount}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Consegnate</p>
          <p className="text-3xl font-bold">{deliveredCount}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Senza etichetta</p>
          <p className="text-3xl font-bold">{missingLabelCount}</p>
        </div>
      </div>

      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Cerca ordine o acquirente..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field"
          />

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="input-field"
          >
            <option value="">Tutti gli stati consegna</option>
            {deliveryStatuses.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedStatus('');
            }}
            className="btn-secondary"
          >
            Ripristina filtri
          </button>
        </div>
      </div>

      <div className="card table-container">
        {filteredDeliveries.length > 0 ? (
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 text-left">Ordine</th>
                <th className="px-4 py-2 text-left">Acquirente</th>
                <th className="px-4 py-2 text-left">Corriere</th>
                <th className="px-4 py-2 text-left">Articoli</th>
                <th className="px-4 py-2 text-center">Etichetta</th>
                <th className="px-4 py-2 text-center">Stato</th>
                <th className="px-4 py-2 text-center">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {filteredDeliveries.map((order) => (
                <tr key={order.id} className="border-t">
                  <td className="px-4 py-2">
                    <div className="font-semibold">{order.codiceEsterno || order.id.slice(0, 8)}</div>
                    <div className="text-sm text-gray-500">{order.sitoVendita}</div>
                  </td>
                  <td className="px-4 py-2">{order.nomeAcquirente}</td>
                  <td className="px-4 py-2">
                    {order.courier
                      ? `${order.courier.nome} ${order.courier.cognome}`
                      : '-'}
                  </td>
                  <td className="px-4 py-2">
                    <div className="text-sm">
                      {order.items.slice(0, 2).map((item) => (
                        <div key={item.id}>
                          {item.quantita}x {item.brandSnapshot} {item.nomeProdottoSnapshot}
                        </div>
                      ))}
                      {order.items.length > 2 && (
                        <div className="text-gray-500">+{order.items.length - 2} altri</div>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2 text-center">
                    {order.etichettaPath ? (
                      <span className="badge badge-success">Presente</span>
                    ) : (
                      <span className="badge badge-warning">Mancante</span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <span className={`badge ${statusColors[order.stato]}`}>
                      {statusLabels[order.stato]}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-center">
                    <Link href={`/admin/orders/${order.id}`} className="btn-small btn-primary">
                      Dettaglio
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="py-8 text-center text-gray-600">
            Nessuna consegna trovata
          </div>
        )}
      </div>
    </div>
  );
}
