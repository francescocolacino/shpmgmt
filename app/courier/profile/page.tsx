'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

interface SessionUser {
  userId: string;
  email: string;
  nome: string;
  cognome: string;
  ruolo: string;
  statoApprovazione: string;
}

export default function CourierProfilePage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await fetch('/api/auth/session');
      if (!response.ok) {
        toast.error('Errore nel caricamento del profilo');
        return;
      }

      const data = await response.json();
      setUser(data.user);
    } catch {
      toast.error('Errore nel caricamento del profilo');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loader"></div>;

  if (!user) {
    return (
      <div>
        <h1 className="text-3xl font-bold mb-8">Profilo personale</h1>
        <div className="card text-gray-600">Profilo non disponibile</div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Profilo personale</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <h2 className="text-xl font-semibold mb-4">Dati account</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Nome</p>
              <p className="font-semibold">{user.nome}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Cognome</p>
              <p className="font-semibold">{user.cognome}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Email</p>
              <p className="font-semibold">{user.email}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Ruolo</p>
              <p className="font-semibold">{user.ruolo}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Stato</h2>
          <span
            className={
              user.statoApprovazione === 'APPROVATO'
                ? 'badge badge-success'
                : 'badge badge-warning'
            }
          >
            {user.statoApprovazione}
          </span>
          <p className="text-sm text-gray-600 mt-4">
            Le modifiche ai dati account sono gestite dall'amministratore.
          </p>
        </div>
      </div>
    </div>
  );
}
