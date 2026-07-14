'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

interface Product {
  id: string;
  brand: string;
  nome: string;
  variante?: string;
  quantita: number;
  prezzoVendita?: number | string | null;
}

interface Courier {
  id: string;
  nome: string;
  cognome: string;
  email: string;
}

interface OrderItem {
  id: string;
  productId: string;
  quantita: number;
  brandSnapshot: string;
  nomeProdottoSnapshot: string;
  varianteSnapshot?: string;
  prezzoAcquisto?: number | string | null;
  prezzoVendita?: number | string | null;
  product?: Product;
}

interface Order {
  id: string;
  codiceEsterno?: string;
  nomeAcquirente: string;
  sitoVendita: string;
  altroSitoVendita?: string;
  dataVendita: string;
  stato: string;
  etichettaPath?: string;
  note?: string;
  dataConsegna?: string;
  noteConsegna?: string;
  tipoCorriere?: string;
  courierId?: string;
  courier?: Courier;
  items: OrderItem[];
}

interface EditForm {
  nomeAcquirente: string;
  sitoVendita: string;
  altroSitoVendita: string;
  codiceEsterno: string;
  dataVendita: string;
  note: string;
  tipoCorriere: string;
  courierId: string;
}

interface EditItem {
  key: string;
  productId: string;
  quantita: number;
  prezzoVendita: string;
}

const SALES_SITES = [
  'Vinted',
  'eBay',
  'Instagram',
  'Facebook Marketplace',
  'sito personale',
  'vendita privata',
  'altro',
];
const COURIER_TYPES = ['Poste Italiane', 'InPost', 'BRT', 'UPS', 'DHL', 'consegna a mano'];
const STATUSES = ['CREATO', 'ASSEGNATO', 'PRESO_IN_CARICO', 'IN_CONSEGNA', 'CONSEGNATO'];
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value);

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [labelFile, setLabelFile] = useState<File | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({
    nomeAcquirente: '',
    sitoVendita: '',
    altroSitoVendita: '',
    codiceEsterno: '',
    dataVendita: '',
    note: '',
    tipoCorriere: '',
    courierId: '',
  });
  const [editItems, setEditItems] = useState<EditItem[]>([]);

  useEffect(() => {
    loadPageData();
  }, [orderId]);

  const loadPageData = async () => {
    try {
      setLoading(true);
      const [orderRes, productsRes, couriersRes] = await Promise.all([
        fetch(`/api/orders/${orderId}`),
        fetch('/api/products'),
        fetch('/api/couriers?type=approved'),
      ]);

      if (orderRes.ok) {
        const data = await orderRes.json();
        hydrateOrder(data.order);
      } else {
        toast.error("Errore nel caricamento dell'ordine");
      }

      if (productsRes.ok) {
        const data = await productsRes.json();
        setProducts(data.products);
      }

      if (couriersRes.ok) {
        const data = await couriersRes.json();
        setCouriers(data.couriers);
      }
    } catch {
      toast.error('Errore nel caricamento');
    } finally {
      setLoading(false);
    }
  };

  const hydrateOrder = (loadedOrder: Order) => {
    setOrder(loadedOrder);
    setNewStatus(loadedOrder.stato);
    setEditForm({
      nomeAcquirente: loadedOrder.nomeAcquirente || '',
      sitoVendita: loadedOrder.sitoVendita || '',
      altroSitoVendita: loadedOrder.altroSitoVendita || '',
      codiceEsterno: loadedOrder.codiceEsterno || '',
      dataVendita: new Date(loadedOrder.dataVendita).toISOString().split('T')[0],
      note: loadedOrder.note || '',
      tipoCorriere: loadedOrder.tipoCorriere || '',
      courierId: loadedOrder.courierId || loadedOrder.courier?.id || '',
    });
    setEditItems(
      loadedOrder.items.map((item) => ({
        key: item.id,
        productId: item.productId,
        quantita: item.quantita,
        prezzoVendita: String(item.prezzoVendita ?? ''),
      }))
    );
  };

  const productLabel = (product?: Product) => {
    if (!product) return 'Prodotto non trovato';
    return `${product.brand} - ${product.nome}${product.variante ? ` (${product.variante})` : ''}`;
  };

  const getProduct = (productId: string) => products.find((product) => product.id === productId);

  const getReservedQuantity = (productId: string) =>
    order?.items
      .filter((item) => item.productId === productId)
      .reduce((sum, item) => sum + item.quantita, 0) || 0;

  const getAvailableHint = (productId: string) => {
    const product = getProduct(productId);
    if (!product) return 0;
    return product.quantita + getReservedQuantity(productId);
  };

  const handleFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setEditForm((current) => ({ ...current, [name]: value }));
  };

  const handleEditItemChange = (index: number, field: keyof EditItem, value: string) => {
    setEditItems((current) => {
      const next = [...current];
      next[index] = {
        ...next[index],
        [field]: field === 'quantita' ? Math.max(1, Number.parseInt(value, 10) || 1) : value,
      };

      if (field === 'productId') {
        const product = getProduct(value);
        next[index].prezzoVendita = String(product?.prezzoVendita ?? '');
      }
      return next;
    });
  };

  const handleAddItem = () => {
    if (products.length === 0) {
      toast.error('Nessun prodotto disponibile');
      return;
    }

    setEditItems((current) => [
      ...current,
      {
        key: `new-${Date.now()}`,
        productId: products[0].id,
        quantita: 1,
        prezzoVendita: String(products[0].prezzoVendita ?? ''),
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setEditItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editItems.length === 0) {
      toast.error('Aggiungi almeno un prodotto');
      return;
    }

    try {
      setSaving(true);
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editForm,
          items: editItems.map(({ productId, quantita, prezzoVendita }) => ({
            productId,
            quantita,
            prezzoVendita,
          })),
        }),
      });

      const data = await response.json();
      if (response.ok) {
        toast.success('Ordine modificato');
        hydrateOrder(data.order);
        setIsEditing(false);
        await loadPageData();
      } else {
        toast.error(data.error || "Errore nella modifica dell'ordine");
      }
    } catch {
      toast.error('Errore nel server');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async () => {
    if (!order || newStatus === order.stato) {
      toast.error('Seleziona un nuovo stato');
      return;
    }

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newStatus }),
      });
      const data = await response.json();

      if (response.ok) {
        toast.success('Stato aggiornato');
        await loadPageData();
      } else {
        toast.error(data.error || "Errore nell'aggiornamento");
      }
    } catch {
      toast.error('Errore nel server');
    }
  };

  const handleCancelOrder = async () => {
    if (!confirm('Sicuro di voler annullare questo ordine e ripristinare le scorte?')) return;

    try {
      const response = await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
      const data = await response.json();

      if (response.ok) {
        toast.success('Ordine annullato');
        await loadPageData();
      } else {
        toast.error(data.error || "Errore nell'annullamento");
      }
    } catch {
      toast.error('Errore nel server');
    }
  };

  const handleDeleteOrder = async () => {
    if (!confirm('Eliminare definitivamente questo ordine annullato? Questa operazione non può essere annullata.')) return;

    try {
      const response = await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
      const data = await response.json();

      if (response.ok && data.deleted) {
        toast.success('Ordine eliminato definitivamente');
        router.push('/admin/orders');
        router.refresh();
      } else {
        toast.error(data.error || "Errore nell'eliminazione dell'ordine");
      }
    } catch {
      toast.error('Errore nel server');
    }
  };

  const handleUploadLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!labelFile) {
      toast.error('Seleziona un file');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('file', labelFile);

      const response = await fetch(`/api/orders/${orderId}/upload-label`, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        toast.success('Etichetta caricata');
        setLabelFile(null);
        await loadPageData();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Errore nel caricamento');
      }
    } catch {
      toast.error('Errore nel server');
    }
  };

  if (loading) return <div className="loader"></div>;
  if (!order) return <div>Ordine non trovato</div>;

  const canEdit = !['CONSEGNATO', 'ANNULLATO'].includes(order.stato);
  const totalRevenue = order.items.reduce(
    (sum, item) => sum + Number(item.prezzoVendita ?? 0) * item.quantita,
    0
  );
  const totalCost = order.items.reduce(
    (sum, item) => sum + Number(item.prezzoAcquisto ?? 0) * item.quantita,
    0
  );
  const netProfit = totalRevenue - totalCost;

  return (
    <div>
      <div className="flex flex-col gap-4 mb-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Ordine {order.codiceEsterno || order.id.substring(0, 8)}</h1>
          <p className="text-sm text-gray-600">ID completo: {order.id}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <button
              onClick={() => setIsEditing((current) => !current)}
              className="btn-primary"
            >
              {isEditing ? 'Chiudi modifica' : 'Modifica ordine'}
            </button>
          )}
          <button onClick={() => router.back()} className="btn-secondary">
            Indietro
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {isEditing ? (
            <form onSubmit={handleSaveOrder} className="space-y-6">
              <div className="card">
                <h2 className="text-xl font-bold mb-4">Modifica dati ordine</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label>
                    <span className="block text-sm font-medium mb-2">Acquirente *</span>
                    <input
                      name="nomeAcquirente"
                      value={editForm.nomeAcquirente}
                      onChange={handleFormChange}
                      className="input-field"
                      required
                    />
                  </label>

                  <label>
                    <span className="block text-sm font-medium mb-2">Sito vendita *</span>
                    <select
                      name="sitoVendita"
                      value={editForm.sitoVendita}
                      onChange={handleFormChange}
                      className="input-field"
                      required
                    >
                      <option value="">Seleziona sito</option>
                      {SALES_SITES.map((site) => (
                        <option key={site} value={site}>
                          {site}
                        </option>
                      ))}
                    </select>
                  </label>

                  {editForm.sitoVendita === 'altro' && (
                    <label className="md:col-span-2">
                      <span className="block text-sm font-medium mb-2">Specifica sito</span>
                      <input
                        name="altroSitoVendita"
                        value={editForm.altroSitoVendita}
                        onChange={handleFormChange}
                        className="input-field"
                      />
                    </label>
                  )}

                  <label>
                    <span className="block text-sm font-medium mb-2">Codice esterno</span>
                    <input
                      name="codiceEsterno"
                      value={editForm.codiceEsterno}
                      onChange={handleFormChange}
                      className="input-field"
                    />
                  </label>

                  <label>
                    <span className="block text-sm font-medium mb-2">Data vendita *</span>
                    <input
                      type="date"
                      name="dataVendita"
                      value={editForm.dataVendita}
                      onChange={handleFormChange}
                      className="input-field"
                      required
                    />
                  </label>

                  <label>
                    <span className="block text-sm font-medium mb-2">Ditta corriere</span>
                    <select
                      name="tipoCorriere"
                      value={editForm.tipoCorriere}
                      onChange={handleFormChange}
                      className="input-field"
                    >
                      <option value="">Seleziona corriere</option>
                      {COURIER_TYPES.map((courierType) => (
                        <option key={courierType} value={courierType}>
                          {courierType}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span className="block text-sm font-medium mb-2">Corriere incaricato</span>
                    <select
                      name="courierId"
                      value={editForm.courierId}
                      onChange={handleFormChange}
                      className="input-field"
                    >
                      <option value="">Non assegnato</option>
                      {couriers.map((courier) => (
                        <option key={courier.id} value={courier.id}>
                          {courier.nome} {courier.cognome} ({courier.email})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="md:col-span-2">
                    <span className="block text-sm font-medium mb-2">Note</span>
                    <textarea
                      name="note"
                      value={editForm.note}
                      onChange={handleFormChange}
                      className="input-field"
                      rows={3}
                    />
                  </label>
                </div>
              </div>

              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">Prodotti</h2>
                  <button type="button" onClick={handleAddItem} className="btn-primary btn-small">
                    Aggiungi prodotto
                  </button>
                </div>

                <div className="space-y-3">
                  {editItems.map((item, index) => {
                    const product = getProduct(item.productId);
                    return (
                      <div key={item.key} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <label className="md:col-span-5">
                          <span className="block text-sm font-medium mb-1">Prodotto</span>
                          <select
                            value={item.productId}
                            onChange={(e) => handleEditItemChange(index, 'productId', e.target.value)}
                            className="input-field"
                          >
                            {products.map((option) => (
                              <option key={option.id} value={option.id}>
                                {productLabel(option)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="md:col-span-2">
                          <span className="block text-sm font-medium mb-1">Prezzo vendita unitario</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.prezzoVendita}
                            onChange={(e) =>
                              handleEditItemChange(index, 'prezzoVendita', e.target.value)
                            }
                            className="input-field"
                            required
                          />
                        </label>
                        <label className="md:col-span-2">
                          <span className="block text-sm font-medium mb-1">Quantita</span>
                          <input
                            type="number"
                            min="1"
                            value={item.quantita}
                            onChange={(e) => handleEditItemChange(index, 'quantita', e.target.value)}
                            className="input-field"
                          />
                        </label>
                        <div className="md:col-span-2 text-sm text-gray-600">
                          Disponibile: {product ? getAvailableHint(product.id) : 0}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="btn-danger btn-small md:col-span-1"
                        >
                          X
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-3">
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Salvataggio...' : 'Salva modifiche'}
                </button>
                <button type="button" onClick={() => hydrateOrder(order)} className="btn-secondary">
                  Ripristina
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="card">
                <h2 className="text-xl font-bold mb-4">Informazioni ordine</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Acquirente</p>
                    <p className="font-semibold">{order.nomeAcquirente}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Sito</p>
                    <p className="font-semibold">
                      {order.sitoVendita === 'altro' ? order.altroSitoVendita : order.sitoVendita}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Data vendita</p>
                    <p className="font-semibold">{new Date(order.dataVendita).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Corriere</p>
                    <p className="font-semibold">
                      {order.courier ? `${order.courier.nome} ${order.courier.cognome}` : 'Non assegnato'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Ditta corriere</p>
                    <p className="font-semibold">{order.tipoCorriere || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Codice esterno</p>
                    <p className="font-semibold">{order.codiceEsterno || '-'}</p>
                  </div>
                </div>
                {order.note && <p className="mt-4 text-gray-700">{order.note}</p>}
              </div>

              <div className="card">
                <h2 className="text-xl font-bold mb-4">Prodotti</h2>
                {order.items.length > 0 ? (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-2 py-2 text-left">Brand</th>
                        <th className="px-2 py-2 text-left">Prodotto</th>
                        <th className="px-2 py-2 text-left">Variante</th>
                        <th className="px-2 py-2 text-right">Quantita</th>
                        <th className="px-2 py-2 text-right">Prezzo unitario</th>
                        <th className="px-2 py-2 text-right">Guadagno</th>
                        <th className="px-2 py-2 text-right">Guadagno netto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => (
                        <tr key={item.id} className="border-t">
                          <td className="px-2 py-2">{item.brandSnapshot}</td>
                          <td className="px-2 py-2">{item.nomeProdottoSnapshot}</td>
                          <td className="px-2 py-2">{item.varianteSnapshot || '-'}</td>
                          <td className="px-2 py-2 text-right font-semibold">{item.quantita}</td>
                          <td className="px-2 py-2 text-right">
                            {formatCurrency(Number(item.prezzoVendita ?? 0))}
                          </td>
                          <td className="px-2 py-2 text-right">
                            {formatCurrency(Number(item.prezzoVendita ?? 0) * item.quantita)}
                          </td>
                          <td className="px-2 py-2 text-right font-semibold">
                            {formatCurrency(
                              (Number(item.prezzoVendita ?? 0) -
                                Number(item.prezzoAcquisto ?? 0)) * item.quantita
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-gray-600">Nessun prodotto</p>
                )}
              </div>
            </>
          )}
        </div>

        <div className="space-y-6">
          <div className="card">
            <h3 className="font-bold mb-4">Riepilogo economico</h3>
            <div className="space-y-3">
              <div className="flex justify-between gap-4">
                <span className="text-gray-600">Guadagno</span>
                <span className="font-semibold">{formatCurrency(totalRevenue)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-600">Costi di acquisto</span>
                <span className="font-semibold">{formatCurrency(totalCost)}</span>
              </div>
              <div className="flex justify-between gap-4 border-t pt-3">
                <span className="font-semibold">Guadagno netto</span>
                <span className={`text-lg font-bold ${netProfit < 0 ? 'text-red-600' : 'text-green-700'}`}>
                  {formatCurrency(netProfit)}
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="font-bold mb-4">Stato</h3>
            <div className="space-y-3">
              <p>
                <span className="badge badge-primary">{order.stato}</span>
              </p>
              {order.dataConsegna && (
                <p className="text-sm text-gray-600">
                  Consegnato il {new Date(order.dataConsegna).toLocaleDateString()}
                </p>
              )}
              {order.stato !== 'ANNULLATO' && (
                <>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="input-field"
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  <button onClick={handleStatusChange} className="btn-primary w-full">
                    Aggiorna stato
                  </button>
                </>
              )}
              {!['CONSEGNATO', 'ANNULLATO'].includes(order.stato) && (
                <button onClick={handleCancelOrder} className="btn-danger w-full">
                  Annulla ordine
                </button>
              )}
              {order.stato === 'ANNULLATO' && (
                <button onClick={handleDeleteOrder} className="btn-danger w-full">
                  Elimina definitivamente
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <h3 className="font-bold mb-4">Etichetta spedizione</h3>
            {order.etichettaPath ? (
              <a
                href={`/api/orders/${order.id}/download-label`}
                className="btn-primary w-full block text-center"
              >
                Scarica etichetta
              </a>
            ) : (
              <form onSubmit={handleUploadLabel} className="space-y-3">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setLabelFile(e.target.files?.[0] || null)}
                  className="w-full"
                />
                <button type="submit" className="btn-primary w-full">
                  Carica etichetta
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
