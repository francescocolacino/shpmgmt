'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import toast from 'react-hot-toast';

interface ProductFormData {
  brand: string;
  nome: string;
  categoria: string;
  variante: string;
  quantita: number;
  unita: string;
  quantitaMinima: number;
  sku: string;
  prezzoAcquisto: number;
  prezzoVendita: number;
  note: string;
}

export default function ProductFormPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params?.id as string | undefined;

  const [formData, setFormData] = useState<ProductFormData>({
    brand: '',
    nome: '',
    categoria: '',
    variante: '',
    quantita: 0,
    unita: 'pezzo',
    quantitaMinima: 0,
    sku: '',
    prezzoAcquisto: 0,
    prezzoVendita: 0,
    note: '',
  });

  const [loading, setLoading] = useState(!!productId);

  useEffect(() => {
    if (productId) {
      loadProduct();
    }
  }, [productId]);

  const loadProduct = async () => {
    try {
      const response = await fetch(`/api/products/${productId}`);
      if (response.ok) {
        const data = await response.json();
        setFormData(data.product);
      } else {
        toast.error('Prodotto non trovato');
        router.back();
      }
    } catch (error) {
      toast.error('Errore nel caricamento');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    let parsedValue: any = value;

    if (type === 'number') {
      parsedValue = value === '' ? 0 : parseFloat(value);
    }

    setFormData(prev => ({
      ...prev,
      [name]: parsedValue,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const url = productId ? `/api/products/${productId}` : '/api/products';
      const method = productId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.details) {
          toast.error(data.details.join('\n'));
        } else {
          toast.error(data.error);
        }
        setLoading(false);
        return;
      }

      toast.success(productId ? 'Prodotto aggiornato' : 'Prodotto creato');
      router.push('/admin/inventory');
    } catch (error) {
      toast.error('Errore nell\'operazione');
      setLoading(false);
    }
  };

  if (loading && productId) {
    return <div className="loader"></div>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">
        {productId ? 'Modifica Prodotto' : 'Nuovo Prodotto'}
      </h1>

      <form onSubmit={handleSubmit} className="max-w-2xl card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium mb-2">Brand *</label>
            <input
              type="text"
              name="brand"
              value={formData.brand}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Nome Prodotto *</label>
            <input
              type="text"
              name="nome"
              value={formData.nome}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Categoria</label>
            <input
              type="text"
              name="categoria"
              value={formData.categoria}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Variante/Colore</label>
            <input
              type="text"
              name="variante"
              value={formData.variante}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Quantità *</label>
            <input
              type="number"
              name="quantita"
              value={formData.quantita}
              onChange={handleChange}
              className="input-field"
              required
              min="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Unità di Misura</label>
            <select
              name="unita"
              value={formData.unita}
              onChange={handleChange}
              className="input-field"
            >
              <option>pezzo</option>
              <option>confezione</option>
              <option>set</option>
              <option>ml</option>
              <option>g</option>
              <option>kg</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Quantità Minima</label>
            <input
              type="number"
              name="quantitaMinima"
              value={formData.quantitaMinima}
              onChange={handleChange}
              className="input-field"
              min="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">SKU</label>
            <input
              type="text"
              name="sku"
              value={formData.sku}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Prezzo Acquisto</label>
            <input
              type="number"
              name="prezzoAcquisto"
              value={formData.prezzoAcquisto}
              onChange={handleChange}
              className="input-field"
              step="0.01"
              min="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Prezzo Vendita</label>
            <input
              type="number"
              name="prezzoVendita"
              value={formData.prezzoVendita}
              onChange={handleChange}
              className="input-field"
              step="0.01"
              min="0"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-2">Note</label>
            <textarea
              name="note"
              value={formData.note}
              onChange={handleChange}
              className="input-field"
              rows={4}
            />
          </div>
        </div>

        <div className="flex space-x-4 mt-6">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Salvataggio...' : 'Salva'}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="btn-secondary"
          >
            Annulla
          </button>
        </div>
      </form>
    </div>
  );
}
