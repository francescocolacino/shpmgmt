'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface FinanceSummary {
  inventoryInvestment: number;
  manualExpenseTotal: number;
  totalInvested: number;
  netEarningsTotal: number;
  pendingBalance: number;
  currentBalance: number;
}

interface Expense {
  id: string;
  nome: string;
  importo: number | string;
  data: string;
  createdBy: { nome: string; cognome: string };
}

interface OrderEarning {
  id: string;
  codiceEsterno?: string;
  nomeAcquirente: string;
  dataVendita: string;
  stato: string;
  saleTotal: number;
  purchaseTotal: number;
  netEarning: number;
}

const initialSummary: FinanceSummary = {
  inventoryInvestment: 0,
  manualExpenseTotal: 0,
  totalInvested: 0,
  netEarningsTotal: 0,
  pendingBalance: 0,
  currentBalance: 0,
};

const formatCurrency = (value: number | string) =>
  new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
  }).format(Number(value));

export default function FinancesPage() {
  const [summary, setSummary] = useState<FinanceSummary>(initialSummary);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [completedOrderEarnings, setCompletedOrderEarnings] = useState<OrderEarning[]>([]);
  const [pendingOrderEarnings, setPendingOrderEarnings] = useState<OrderEarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [form, setForm] = useState({
    nome: '',
    importo: '',
    data: new Date().toISOString().split('T')[0],
  });

  const loadFinances = useCallback(async () => {
    try {
      const response = await fetch('/api/finances', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setSummary(data.summary);
      setExpenses(data.expenses);
      setCompletedOrderEarnings(data.completedOrderEarnings);
      setPendingOrderEarnings(data.pendingOrderEarnings);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Errore nel caricamento');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFinances();
  }, [loadFinances]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      setSaving(true);
      const response = await fetch('/api/finances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      toast.success('Spesa inserita');
      setForm({
        nome: '',
        importo: '',
        data: new Date().toISOString().split('T')[0],
      });
      setShowExpenseForm(false);
      await loadFinances();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (expense: Expense) => {
    if (!confirm(`Eliminare la spesa "${expense.nome}"?`)) return;

    try {
      const response = await fetch(`/api/finances/expenses/${expense.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      toast.success('Spesa eliminata');
      await loadFinances();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Errore nella eliminazione');
    }
  };

  if (loading) return <div className="loader" />;

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Finanze</h1>
          <p className="mt-1 text-gray-600">Investimenti, spese e guadagni netti</p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setShowExpenseForm((current) => !current)}
        >
          {showExpenseForm ? 'Chiudi' : 'Inserisci spesa'}
        </button>
      </div>

      {showExpenseForm && (
        <form onSubmit={handleSubmit} className="card mb-6">
          <h2 className="mb-4 text-xl font-bold">Nuova spesa</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label>
              <span className="mb-2 block text-sm font-medium">Nome spesa *</span>
              <input
                className="input-field"
                value={form.nome}
                maxLength={120}
                onChange={(event) => setForm((current) => ({ ...current, nome: event.target.value }))}
                required
              />
            </label>
            <label>
              <span className="mb-2 block text-sm font-medium">Importo *</span>
              <input
                className="input-field"
                type="number"
                min="0.01"
                step="0.01"
                value={form.importo}
                onChange={(event) => setForm((current) => ({ ...current, importo: event.target.value }))}
                required
              />
            </label>
            <label>
              <span className="mb-2 block text-sm font-medium">Data *</span>
              <input
                className="input-field"
                type="date"
                value={form.data}
                onChange={(event) => setForm((current) => ({ ...current, data: event.target.value }))}
                required
              />
            </label>
          </div>
          <button type="submit" className="btn-primary mt-4" disabled={saving}>
            {saving ? 'Salvataggio...' : 'Aggiungi spesa'}
          </button>
        </form>
      )}

      <div className="mb-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <div className="card border-l-4 border-blue-500">
          <p className="text-sm text-gray-600">Investimento inventario</p>
          <p className="mt-2 text-2xl font-bold">{formatCurrency(summary.inventoryInvestment)}</p>
          <p className="mt-2 text-xs text-gray-500">Quantità attuale × prezzo d’acquisto</p>
        </div>
        <div className="card border-l-4 border-orange-500">
          <p className="text-sm text-gray-600">Spese inserite</p>
          <p className="mt-2 text-2xl font-bold">{formatCurrency(summary.manualExpenseTotal)}</p>
        </div>
        <div className="card border-l-4 border-purple-500">
          <p className="text-sm text-gray-600">Totale investito</p>
          <p className="mt-2 text-2xl font-bold">{formatCurrency(summary.totalInvested)}</p>
          <p className="mt-2 text-xs text-gray-500">Inventario + altre spese</p>
        </div>
        <div className="card border-l-4 border-green-500">
          <p className="text-sm text-gray-600">Guadagno netto</p>
          <p className={`mt-2 text-2xl font-bold ${summary.netEarningsTotal < 0 ? 'text-red-600' : 'text-green-700'}`}>
            {formatCurrency(summary.netEarningsTotal)}
          </p>
          <p className="mt-2 text-xs text-gray-500">Solo ordini completati</p>
        </div>
        <div className="card border-l-4 border-yellow-500">
          <p className="text-sm text-gray-600">Saldo in sospeso</p>
          <p className={`mt-2 text-2xl font-bold ${summary.pendingBalance < 0 ? 'text-red-600' : 'text-yellow-700'}`}>
            {formatCurrency(summary.pendingBalance)}
          </p>
          <p className="mt-2 text-xs text-gray-500">Ordini non ancora completati</p>
        </div>
        <div className={`card border-l-4 ${summary.currentBalance < 0 ? 'border-red-500' : 'border-emerald-500'}`}>
          <p className="text-sm text-gray-600">Saldo totale attuale</p>
          <p className={`mt-2 text-2xl font-bold ${summary.currentBalance < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
            {formatCurrency(summary.currentBalance)}
          </p>
          <p className="mt-2 text-xs text-gray-500">Guadagno completato − investimenti − spese</p>
        </div>
      </div>

      <div className="mb-8 card table-container">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Elenco spese</h2>
          <span className="text-sm text-gray-600">{expenses.length} spese</span>
        </div>
        {expenses.length === 0 ? (
          <p className="py-6 text-center text-gray-600">Nessuna spesa inserita</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-3 text-left">Data</th>
                <th className="px-4 py-3 text-left">Nome spesa</th>
                <th className="px-4 py-3 text-left">Inserita da</th>
                <th className="px-4 py-3 text-right">Importo</th>
                <th className="px-4 py-3 text-center">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense.id} className="border-t">
                  <td className="px-4 py-3 whitespace-nowrap">{new Date(expense.data).toLocaleDateString('it-IT')}</td>
                  <td className="px-4 py-3 font-medium">{expense.nome}</td>
                  <td className="px-4 py-3">{expense.createdBy.nome} {expense.createdBy.cognome}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatCurrency(expense.importo)}</td>
                  <td className="px-4 py-3 text-center">
                    <button type="button" className="btn-danger btn-small" onClick={() => handleDelete(expense)}>
                      Elimina
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card table-container">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Guadagni netti completati</h2>
          <span className="text-sm text-gray-600">Solo ordini consegnati</span>
        </div>
        {completedOrderEarnings.length === 0 ? (
          <p className="py-6 text-center text-gray-600">Nessun ordine completato</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-3 text-left">Data</th>
                <th className="px-4 py-3 text-left">Ordine</th>
                <th className="px-4 py-3 text-left">Acquirente</th>
                <th className="px-4 py-3 text-left">Stato</th>
                <th className="px-4 py-3 text-right">Vendite</th>
                <th className="px-4 py-3 text-right">Costi acquisto</th>
                <th className="px-4 py-3 text-right">Guadagno netto</th>
              </tr>
            </thead>
            <tbody>
              {completedOrderEarnings.map((order) => (
                <tr key={order.id} className="border-t">
                  <td className="px-4 py-3 whitespace-nowrap">{new Date(order.dataVendita).toLocaleDateString('it-IT')}</td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${order.id}`} className="font-medium text-blue-700 hover:underline">
                      {order.codiceEsterno || order.id.substring(0, 8)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{order.nomeAcquirente}</td>
                  <td className="px-4 py-3"><span className="badge badge-primary">{order.stato}</span></td>
                  <td className="px-4 py-3 text-right">{formatCurrency(order.saleTotal)}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(order.purchaseTotal)}</td>
                  <td className={`px-4 py-3 text-right font-bold ${order.netEarning < 0 ? 'text-red-600' : 'text-green-700'}`}>
                    {formatCurrency(order.netEarning)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-8 card table-container">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Saldo in sospeso per ordine</h2>
          <span className="text-sm text-gray-600">Ordini non completati e non annullati</span>
        </div>
        {pendingOrderEarnings.length === 0 ? (
          <p className="py-6 text-center text-gray-600">Nessun saldo in sospeso</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-3 text-left">Data</th>
                <th className="px-4 py-3 text-left">Ordine</th>
                <th className="px-4 py-3 text-left">Acquirente</th>
                <th className="px-4 py-3 text-left">Stato</th>
                <th className="px-4 py-3 text-right">Vendite</th>
                <th className="px-4 py-3 text-right">Costi acquisto</th>
                <th className="px-4 py-3 text-right">Netto in sospeso</th>
              </tr>
            </thead>
            <tbody>
              {pendingOrderEarnings.map((order) => (
                <tr key={order.id} className="border-t">
                  <td className="px-4 py-3 whitespace-nowrap">{new Date(order.dataVendita).toLocaleDateString('it-IT')}</td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${order.id}`} className="font-medium text-blue-700 hover:underline">
                      {order.codiceEsterno || order.id.substring(0, 8)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{order.nomeAcquirente}</td>
                  <td className="px-4 py-3"><span className="badge badge-warning">{order.stato}</span></td>
                  <td className="px-4 py-3 text-right">{formatCurrency(order.saleTotal)}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(order.purchaseTotal)}</td>
                  <td className={`px-4 py-3 text-right font-bold ${order.netEarning < 0 ? 'text-red-600' : 'text-yellow-700'}`}>
                    {formatCurrency(order.netEarning)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
