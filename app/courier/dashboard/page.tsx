'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function CourierDashboard() {
  const [stats, setStats] = useState({ assigned: 0, completed: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await fetch('/api/orders?type=stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Errore nel caricamento');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loader"></div>;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Dashboard Corriere</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <p className="text-gray-600">Ordini Assegnati</p>
          <p className="text-4xl font-bold text-blue-600">{stats.assigned}</p>
        </div>
        <div className="card">
          <p className="text-gray-600">Consegne Completate</p>
          <p className="text-4xl font-bold text-green-600">{stats.completed}</p>
        </div>
        <div className="card">
          <p className="text-gray-600">Totale Consegne</p>
          <p className="text-4xl font-bold text-gray-700">{stats.assigned + stats.completed}</p>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-bold mb-4">Azioni Veloci</h2>
        <div className="space-y-2">
          <Link href="/courier/orders" className="btn-primary inline-block">
            Visualizza Ordini
          </Link>
        </div>
      </div>
    </div>
  );
}
