import { redirect } from 'next/navigation';

export default function InventoryMovementsRedirect() {
  redirect('/admin/finances');
}
