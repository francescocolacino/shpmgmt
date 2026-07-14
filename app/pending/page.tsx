'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export default function PendingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkApprovalStatus();
    const interval = setInterval(checkApprovalStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const checkApprovalStatus = async () => {
    try {
      const response = await fetch('/api/auth/session');
      
      if (response.ok) {
        const data = await response.json();
        
        if (data.user.statoApprovazione === 'APPROVATO') {
          toast.success('Il tuo account è stato approvato!');
          router.push('/courier/dashboard');
        } else if (data.user.statoApprovazione === 'RIFIUTATO') {
          toast.error('La tua richiesta di registrazione è stata rifiutata');
          setTimeout(() => router.push('/login'), 3000);
        }
      }
      setLoading(false);
    } catch (error) {
      console.error('Error checking status:', error);
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <h2 className="text-3xl font-extrabold text-gray-900">
            In Attesa di Approvazione
          </h2>
          <p className="mt-4 text-gray-600">
            La tua richiesta di registrazione è stata inoltrata agli amministratori.
          </p>
        </div>

        <div className="mt-8">
          <div className="flex justify-center">
            <div className="inline-flex items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          </div>
          <p className="mt-4 text-sm text-gray-600">
            Controlliamo lo stato della tua richiesta...
          </p>
        </div>

        <div className="mt-8 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-gray-600">
            Verrai notificato quando la tua richiesta sarà stata revisionata.
            Questa pagina si aggiornerà automaticamente.
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="btn-secondary w-full"
        >
          Logout
        </button>
      </div>
    </div>
  );
}
