import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import AdminSidebar from '@/app/components/AdminSidebar';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session.userId || session.ruolo !== 'ADMIN') {
    redirect('/forbidden');
  }

  return (
    <div className="flex">
      <AdminSidebar userName={`${session.nome} ${session.cognome}`} />
      <main className="flex-1 ml-64 bg-gray-100 min-h-screen">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
