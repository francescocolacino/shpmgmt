'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
const COURIERS = ['Poste Italiane', 'InPost', 'BRT', 'UPS', 'DHL', 'consegna a mano'];

export default function NewOrderPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [approvedCouriers, setApprovedCouriers] = useState<Courier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    nomeAcquirente: '',
    sitoVendita: '',
    altroSitoVendita: '',
    codiceEsterno: '',
    dataVendita: new Date().toISOString().split('T')[0],
    note: '',
    tipoCorriere: '',
    courierId: '',
  });
  const [items, setItems] = useState<OrderItem[]>([]);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [productsRes, couriersRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/couriers?type=approved'),
      ]);

      if (productsRes.ok) {
        const data = await productsRes.json();
        setProducts(data.products);
      }

      if (couriersRes.ok) {
        const data = await couriersRes.json();
        setApprovedCouriers(data.couriers);
      }
    } catch {
      toast.error('Errore nel caricamento dei dati');
    } finally {
      setLoading(false);
    }
  };

  const productLabel = (product?: Product) => {
    if (!product) return 'Prodotto non trovato';
    return `${product.brand} - ${product.nome}${product.variante ? ` (${product.variante})` : ''}`;
  };

  const getProduct = (productId: string) => products.find((product) => product.id === productId);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleAddItem = () => {
    const firstAvailable = products.find((product) => product.quantita > 0) || products[0];
    if (!firstAvailable) {
      toast.error('Nessun prodotto disponibile');
      return;
    }

    setItems((current) => [
      ...current,
      {
        key: `item-${Date.now()}`,
        productId: firstAvailable.id,
        quantita: 1,
        prezzoVendita: String(firstAvailable.prezzoVendita ?? ''),
      },
    ]);
  };

  const handleItemChange = (index: number, field: keyof OrderItem, value: string) => {
    setItems((current) => {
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

  const handleRemoveItem = (index: number) => {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (items.length === 0) {
      toast.error('Aggiungi almeno un prodotto');
      return;
    }

    try {
      setSaving(true);
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          items: items.map(({ productId, quantita, prezzoVendita }) => ({
            productId,
            quantita,
            prezzoVendita,
          })),
        }),
      });

      const data = await response.json();
      if (response.ok) {
        toast.success('Ordine creato');
        router.push(`/admin/orders/${data.order.id}`);
      } else {
        toast.error(data.error || 'Errore nella creazione');
      }
    } catch {
      toast.error('Errore nel server');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loader"></div>;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Nuovo ordine</h1>

      <form onSubmit={handleSubmit} className="max-w-5xl space-y-6">
        <div className="card">
          <h2 className="text-xl font-bold mb-4">Informazioni ordine</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label>
              <span className="block text-sm font-medium mb-2">Acquirente *</span>
              <input
                type="text"
                name="nomeAcquirente"
                value={formData.nomeAcquirente}
                onChange={handleChange}
                className="input-field"
                required
              />
            </label>

            <label>
              <span className="block text-sm font-medium mb-2">Sito vendita *</span>
              <select
                name="sitoVendita"
                value={formData.sitoVendita}
                onChange={handleChange}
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

            {formData.sitoVendita === 'altro' && (
              <label className="md:col-span-2">
                <span className="block text-sm font-medium mb-2">Specifica sito</span>
                <input
                  type="text"
                  name="altroSitoVendita"
                  value={formData.altroSitoVendita}
                  onChange={handleChange}
                  className="input-field"
                />
              </label>
            )}

            <label>
              <span className="block text-sm font-medium mb-2">Codice esterno</span>
              <input
                type="text"
                name="codiceEsterno"
                value={formData.codiceEsterno}
                onChange={handleChange}
                className="input-field"
              />
            </label>

            <label>
              <span className="block text-sm font-medium mb-2">Data vendita *</span>
              <input
                type="date"
                name="dataVendita"
                value={formData.dataVendita}
                onChange={handleChange}
                className="input-field"
                required
              />
            </label>

            <label className="md:col-span-2">
              <span className="block text-sm font-medium mb-2">Note</span>
              <textarea
                name="note"
                value={formData.note}
                onChange={handleChange}
                className="input-field"
                rows={3}
              />
            </label>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold mb-4">Assegnazione corriere</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label>
              <span className="block text-sm font-medium mb-2">Ditta corriere</span>
              <select
                name="tipoCorriere"
                value={formData.tipoCorriere}
                onChange={handleChange}
                className="input-field"
              >
                <option value="">Seleziona corriere</option>
                {COURIERS.map((courier) => (
                  <option key={courier} value={courier}>
                    {courier}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="block text-sm font-medium mb-2">Corriere incaricato</span>
              <select
                name="courierId"
                value={formData.courierId}
                onChange={handleChange}
                className="input-field"
              >
                <option value="">Non assegnato</option>
                {approvedCouriers.map((courier) => (
                  <option key={courier.id} value={courier.id}>
                    {courier.nome} {courier.cognome} ({courier.email})
                  </option>
                ))}
              </select>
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

          {items.length > 0 ? (
            <div className="space-y-3">
              {items.map((item, index) => {
                const product = getProduct(item.productId);
                return (
                  <div key={item.key} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <label className="md:col-span-5">
                      <span className="block text-sm font-medium mb-1">Prodotto</span>
                      <select
                        value={item.productId}
                        onChange={(e) => handleItemChange(index, 'productId', e.target.value)}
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
                      <span className="block text-sm font-medium mb-1">Quantita</span>
                      <input
                        type="number"
                        min="1"
                        value={item.quantita}
                        onChange={(e) => handleItemChange(index, 'quantita', e.target.value)}
                        className="input-field"
                      />
                    </label>

                    <label className="md:col-span-2">
                      <span className="block text-sm font-medium mb-1">Prezzo vendita unitario</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.prezzoVendita}
                        onChange={(e) => handleItemChange(index, 'prezzoVendita', e.target.value)}
                        className="input-field"
                        required
                      />
                    </label>

                    <div className="md:col-span-2 text-sm text-gray-600">
                      Disponibile: {product?.quantita ?? 0}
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
          ) : (
            <p className="text-gray-600">Nessun prodotto aggiunto</p>
          )}
        </div>

        <div className="flex gap-4">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Creazione...' : 'Crea ordine'}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-secondary">
            Annulla
          </button>
        </div>
      </form>
    </div>
  );
}
