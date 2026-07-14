'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

interface Courier {
  id: string;
  nome: string;
  cognome: string;
  email: string;
  createdAt: string;
  statoApprovazione: string;
  stats?: {
    assigned: number;
    completed: number;
  };
}

export default function CouriersPage() {
  const [pending, setPending] = useState<Courier[]>([]);
  const [approved, setApproved] = useState<Courier[]>([]);
  const [suspended, setSuspended] = useState<Courier[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    loadCouriers();
  }, []);

  const loadCouriers = async () => {
    try {
      const [pendingRes, approvedRes, suspendedRes] = await Promise.all([
        fetch('/api/couriers?type=pending'),
        fetch('/api/couriers?type=approved'),
        fetch('/api/couriers?type=suspended'),
      ]);

      if (pendingRes.ok) setPending((await pendingRes.json()).couriers);
      if (approvedRes.ok) setApproved((await approvedRes.json()).couriers);
      if (suspendedRes.ok) setSuspended((await suspendedRes.json()).couriers);
    } catch (error) {
      toast.error('Errore nel caricamento');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveCourier = async (courierId: string) => {
    try {
      const response = await fetch(`/api/couriers/${courierId}/approve`, {
        method: 'POST',
      });

      if (response.ok) {
        toast.success('Corriere approvato');
        loadCouriers();
      }
    } catch (error) {
      toast.error('Errore nell\'approvazione');
    }
  };

  const handleRejectCourier = async (courierId: string) => {
    try {
      const response = await fetch(`/api/couriers/${courierId}/reject`, {
        method: 'POST',
      });

      if (response.ok) {
        toast.success('Corriere rifiutato');
        loadCouriers();
      }
    } catch (error) {
      toast.error('Errore nel rifiuto');
    }
  };

  const handleSuspendCourier = async (courierId: string) => {
    if (!confirm('Sospendere questo corriere?')) return;

    const response = await fetch(`/api/couriers/${courierId}/suspend`, {
      method: 'POST',
    });
    if (response.ok) {
      toast.success('Corriere sospeso');
      loadCouriers();
    } else {
      toast.error('Errore nella sospensione');
    }
  };

  const CourierTable = ({ couriers, showActions, type }: any) => (
    <table className="w-full text-sm">
      <thead className="bg-gray-100">
        <tr>
          <th className="px-4 py-2 text-left">Nome</th>
          <th className="px-4 py-2 text-left">Email</th>
          <th className="px-4 py-2 text-left">Registrazione</th>
          {type !== 'pending' && (
            <>
              <th className="px-4 py-2 text-center">Assegnate</th>
              <th className="px-4 py-2 text-center">Completate</th>
            </>
          )}
          {showActions && <th className="px-4 py-2 text-center">Azioni</th>}
        </tr>
      </thead>
      <tbody>
        {couriers.length > 0 ? (
          couriers.map((courier: Courier) => (
            <tr key={courier.id} className="border-t">
              <td className="px-4 py-2">{courier.nome} {courier.cognome}</td>
              <td className="px-4 py-2">{courier.email}</td>
              <td className="px-4 py-2">{new Date(courier.createdAt).toLocaleDateString()}</td>
              {type !== 'pending' && (
                <>
                  <td className="px-4 py-2 text-center">{courier.stats?.assigned || 0}</td>
                  <td className="px-4 py-2 text-center">{courier.stats?.completed || 0}</td>
                </>
              )}
              {showActions && (
                <td className="px-4 py-2 text-center space-x-2">
                  {type === 'pending' && (
                    <>
                      <button
                        onClick={() => handleApproveCourier(courier.id)}
                        className="btn-small btn-success"
                      >
                        Approva
                      </button>
                      <button
                        onClick={() => handleRejectCourier(courier.id)}
                        className="btn-small btn-danger"
                      >
                        Rifiuta
                      </button>
                    </>
                  )}
                  {type === 'approved' && (
                    <button
                      onClick={() => handleSuspendCourier(courier.id)}
                      className="btn-small btn-danger"
                    >
                      Sospendi
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={showActions ? 6 : 5} className="px-4 py-8 text-center text-gray-600">
              Nessun corriere
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );

  if (loading) return <div className="loader"></div>;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Gestione Corrieri</h1>

      <div className="mb-6 flex space-x-4 border-b">
        {[
          { key: 'pending', label: `In Attesa (${pending.length})` },
          { key: 'approved', label: `Approvati (${approved.length})` },
          { key: 'suspended', label: `Sospesi (${suspended.length})` },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 font-medium ${
              activeTab === tab.key
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="card table-container">
        {activeTab === 'pending' && <CourierTable couriers={pending} showActions type="pending" />}
        {activeTab === 'approved' && <CourierTable couriers={approved} showActions type="approved" />}
        {activeTab === 'suspended' && <CourierTable couriers={suspended} showActions={false} type="suspended" />}
      </div>
    </div>
  );
}
