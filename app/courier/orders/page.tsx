'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface Order {
  id: string;
  nomeAcquirente: string;
  sitoVendita: string;
  dataVendita: string;
  stato: string;
  etichettaPath?: string;
}

export default function CourierOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const response = await fetch('/api/orders');
      if (response.ok) {
        const data = await response.json();
        setOrders(data.orders);
      }
    } catch (error) {
      toast.error('Errore nel caricamento');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loader"></div>;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">I Miei Ordini</h1>

      <div className="card table-container">
        {orders.length > 0 ? (
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 text-left">Ordine</th>
                <th className="px-4 py-2 text-left">Acquirente</th>
                <th className="px-4 py-2 text-left">Sito</th>
                <th className="px-4 py-2 text-left">Data</th>
                <th className="px-4 py-2 text-center">Stato</th>
                <th className="px-4 py-2 text-center">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order.id} className="border-t">
                  <td className="px-4 py-2 font-semibold">{order.id.substring(0, 8)}</td>
                  <td className="px-4 py-2">{order.nomeAcquirente}</td>
                  <td className="px-4 py-2">{order.sitoVendita}</td>
                  <td className="px-4 py-2">{new Date(order.dataVendita).toLocaleDateString()}</td>
                  <td className="px-4 py-2 text-center">
                    <span className={`px-2 py-1 rounded text-sm font-medium ${
                      order.stato === 'PRESO_IN_CARICO' ? 'bg-yellow-100 text-yellow-800' :
                      order.stato === 'IN_CONSEGNA' ? 'bg-orange-100 text-orange-800' :
                      order.stato === 'CONSEGNATO' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {order.stato}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-center space-x-2">
                    <Link href={`/courier/orders/${order.id}`} className="btn-small btn-primary">
                      Visualizza
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="py-8 text-center text-gray-600">
            Nessun ordine assegnato
          </div>
        )}
      </div>
    </div>
  );
}
