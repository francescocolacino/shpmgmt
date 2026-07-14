import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export default async function Home() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  if (session.ruolo === 'ADMIN') {
    redirect('/admin/dashboard');
  } else if (session.ruolo === 'CORRIERE') {
    redirect('/courier/dashboard');
  }

  redirect('/login');
}
