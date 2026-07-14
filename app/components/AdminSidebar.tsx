'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';

interface AdminSidebarProps {
  userName: string;
}

export default function AdminSidebar({ userName }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(true);

  const menuItems = [
    { href: '/admin/dashboard', label: 'Panoramica', icon: 'DB' },
    { href: '/admin/inventory', label: 'Inventario', icon: 'IN' },
    { href: '/admin/orders', label: 'Ordini', icon: 'OR' },
    { href: '/admin/orders/new', label: 'Nuovo Ordine', icon: 'NO' },
    { href: '/admin/deliveries', label: 'Consegne', icon: 'CO' },
    { href: '/admin/couriers', label: 'Gestione Corrieri', icon: 'GC' },
    { href: '/admin/finances', label: 'Finanze', icon: 'FI' },
    { href: '/admin/settings', label: 'Impostazioni', icon: 'IM' },
  ];

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (response.ok) {
        toast.success('Logout effettuato');
        router.push('/login');
      }
    } catch {
      toast.error('Errore durante il logout');
    }
  };

  return (
    <div
      className={`${isOpen ? 'w-64' : 'w-20'} bg-gray-800 text-white transition-all duration-300 fixed h-full flex flex-col`}
    >
      <div className="p-4 flex items-center justify-between border-b border-gray-700">
        {isOpen && <h1 className="text-xl font-bold">Shop Mgmt</h1>}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 hover:bg-gray-700 rounded"
          title={isOpen ? 'Chiudi menu' : 'Apri menu'}
        >
          {isOpen ? '<' : '>'}
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center space-x-3 px-4 py-2 rounded transition-colors ${
              pathname === item.href
                ? 'bg-blue-600 text-white'
                : 'text-gray-300 hover:bg-gray-700'
            }`}
            title={!isOpen ? item.label : ''}
          >
            <span className="w-6 text-xs font-semibold">{item.icon}</span>
            {isOpen && <span>{item.label}</span>}
          </Link>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-700 space-y-2">
        <div className="text-sm text-gray-400 px-4">
          {isOpen && (
            <div>
              <p className="font-semibold text-white">{userName}</p>
              <p className="text-xs">Amministratore</p>
            </div>
          )}
        </div>
        <button
          onClick={handleLogout}
          className="w-full bg-red-600 hover:bg-red-700 px-4 py-2 rounded transition-colors"
          title={!isOpen ? 'Logout' : ''}
        >
          {isOpen ? 'Logout' : 'X'}
        </button>
      </div>
    </div>
  );
}
