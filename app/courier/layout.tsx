import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export default async function CourierLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session.userId) {
    redirect('/login');
  }

  if (session.ruolo !== 'CORRIERE') {
    redirect('/forbidden');
  }

  if (session.statoApprovazione !== 'APPROVATO') {
    redirect('/pending');
  }

  return (
    <div className="flex">
      <div className="w-64 bg-gray-800 text-white fixed h-full">
        <div className="p-4 border-b border-gray-700">
          <h1 className="text-xl font-bold">Shop Mgmt</h1>
        </div>
        <nav className="p-4 space-y-2">
          <Link href="/courier/dashboard" className="block px-4 py-2 rounded hover:bg-gray-700">
            Dashboard
          </Link>
          <Link href="/courier/orders" className="block px-4 py-2 rounded hover:bg-gray-700">
            I miei ordini
          </Link>
          <Link href="/courier/profile" className="block px-4 py-2 rounded hover:bg-gray-700">
            Profilo
          </Link>
          <form action="/api/auth/logout" method="POST" className="mt-6">
            <button type="submit" className="w-full bg-red-600 px-4 py-2 rounded hover:bg-red-700">
              Logout
            </button>
          </form>
        </nav>
      </div>
      <main className="flex-1 ml-64 bg-gray-100 min-h-screen">
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
