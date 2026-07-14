'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

interface OrderItem {
  id: string;
  brandSnapshot: string;
  nomeProdottoSnapshot: string;
  varianteSnapshot?: string;
  quantita: number;
}

interface Order {
  id: string;
  codiceEsterno?: string;
  nomeAcquirente: string;
  sitoVendita: string;
  dataVendita: string;
  stato: string;
  etichettaPath?: string;
  note?: string;
  items: OrderItem[];
}

const transitions: Record<string, string[]> = {
  ASSEGNATO: ['PRESO_IN_CARICO'],
  PRESO_IN_CARICO: ['IN_CONSEGNA'],
  IN_CONSEGNA: ['CONSEGNATO'],
};

const statusLabels: Record<string, string> = {
  ASSEGNATO: 'Assegnato',
  PRESO_IN_CARICO: 'Preso in carico',
  IN_CONSEGNA: 'In consegna',
  CONSEGNATO: 'Consegnato',
};

export default function CourierOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [newStatus, setNewStatus] = useState('');
  const [noteConsegna, setNoteConsegna] = useState('');

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  const loadOrder = async () => {
    try {
      const response = await fetch(`/api/orders/${orderId}`);
      if (!response.ok) {
        toast.error('Ordine non trovato');
        return;
      }

      const data = await response.json();
      setOrder(data.order);
      setNewStatus(transitions[data.order.stato]?.[0] || '');
    } catch {
      toast.error('Ordine non trovato');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async () => {
    if (!newStatus) {
      toast.error('Nessuna transizione disponibile');
      return;
    }

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newStatus, noteConsegna }),
      });
      const data = await response.json();

      if (response.ok) {
        toast.success('Stato aggiornato');
        setNoteConsegna('');
        loadOrder();
      } else {
        toast.error(data.error || "Errore nell'aggiornamento");
      }
    } catch {
      toast.error("Errore nell'aggiornamento");
    }
  };

  if (loading) return <div className="loader"></div>;
  if (!order) return <div>Ordine non trovato</div>;

  const nextStatuses = transitions[order.stato] || [];

  return (
    <div>
      <div className="flex flex-col gap-4 mb-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Ordine {order.codiceEsterno || order.id.substring(0, 8)}</h1>
          <p className="text-sm text-gray-600">Stato attuale: {statusLabels[order.stato] || order.stato}</p>
        </div>
        <button onClick={() => router.back()} className="btn-secondary">
          Indietro
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="text-xl font-bold mb-4">Informazioni</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Acquirente</p>
                <p className="font-semibold">{order.nomeAcquirente}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Sito</p>
                <p className="font-semibold">{order.sitoVendita}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Data</p>
                <p className="font-semibold">{new Date(order.dataVendita).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Stato</p>
                <p className="font-semibold">{statusLabels[order.stato] || order.stato}</p>
              </div>
            </div>
            {order.note && <p className="mt-4 text-gray-700">{order.note}</p>}
          </div>

          <div className="card">
            <h2 className="text-xl font-bold mb-4">Prodotti</h2>
            {order.items.length > 0 ? (
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-2 py-2 text-left">Brand</th>
                    <th className="px-2 py-2 text-left">Prodotto</th>
                    <th className="px-2 py-2 text-left">Variante</th>
                    <th className="px-2 py-2 text-right">Quantita</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="px-2 py-2">{item.brandSnapshot}</td>
                      <td className="px-2 py-2">{item.nomeProdottoSnapshot}</td>
                      <td className="px-2 py-2">{item.varianteSnapshot || '-'}</td>
                      <td className="px-2 py-2 text-right">{item.quantita}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-gray-600">Nessun prodotto</p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <h3 className="font-bold mb-4">Avanzamento consegna</h3>
            {nextStatuses.length > 0 ? (
              <div className="space-y-3">
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="input-field"
                >
                  {nextStatuses.map((status) => (
                    <option key={status} value={status}>
                      {statusLabels[status] || status}
                    </option>
                  ))}
                </select>
                {newStatus === 'CONSEGNATO' && (
                  <textarea
                    value={noteConsegna}
                    onChange={(e) => setNoteConsegna(e.target.value)}
                    className="input-field"
                    rows={3}
                    placeholder="Note consegna"
                  />
                )}
                <button onClick={handleStatusChange} className="btn-primary w-full">
                  Aggiorna
                </button>
              </div>
            ) : (
              <p className="text-gray-600">Nessuna azione disponibile</p>
            )}
          </div>

          {order.etichettaPath && (
            <div className="card">
              <h3 className="font-bold mb-4">Etichetta</h3>
              <a
                href={`/api/orders/${orderId}/download-label`}
                className="btn-primary w-full block text-center"
              >
                Scarica etichetta
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
