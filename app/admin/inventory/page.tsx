'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface Product {
  id: string;
  brand: string;
  nome: string;
  variante?: string;
  quantita: number;
  unita: string;
  quantitaMinima: number;
  sku?: string;
  categoria?: string;
  prezzoAcquisto?: number | string | null;
  prezzoVendita?: number | string | null;
}

interface ImportPreview {
  headers: string[];
  mapping: Record<string, number>;
  preview: Record<string, unknown>[];
  validCount: number;
  invalidCount: number;
  invalidRows: Array<{ row: number; errors: string[] }>;
}

interface ImportResult {
  imported: number;
  updated: number;
  errors: Array<{ row: number; error: string }>;
}

const importFields = [
  { key: 'brand', label: 'Brand', required: true },
  { key: 'nome', label: 'Nome', required: true },
  { key: 'categoria', label: 'Categoria' },
  { key: 'variante', label: 'Variante' },
  { key: 'quantita', label: 'Quantita' },
  { key: 'unita', label: 'Unita' },
  { key: 'sku', label: 'SKU' },
  { key: 'prezzoAcquisto', label: 'Prezzo acquisto' },
  { key: 'prezzoVendita', label: 'Prezzo vendita' },
  { key: 'quantitaMinima', label: 'Quantita minima' },
  { key: 'note', label: 'Note' },
];

const formatCurrency = (value?: number | string | null) =>
  value === null || value === undefined
    ? '-'
    : new Intl.NumberFormat('it-IT', {
        style: 'currency',
        currency: 'EUR',
      }).format(Number(value));

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showLowStock, setShowLowStock] = useState(false);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importMapping, setImportMapping] = useState<Record<string, number>>({});
  const [updateExisting, setUpdateExisting] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  useEffect(() => {
    loadData();
  }, [searchTerm, selectedBrand, selectedCategory, showLowStock]);

  const loadData = async () => {
    try {
      setLoading(true);
      const productsRes = await fetch(
        `/api/products?${new URLSearchParams({
          brand: selectedBrand,
          categoria: selectedCategory,
          search: searchTerm,
          lowStock: showLowStock.toString(),
        })}`
      );

      if (productsRes.ok) {
        const data = await productsRes.json();
        setProducts(data.products);
      }

      const brandsRes = await fetch('/api/products/brands');
      if (brandsRes.ok) {
        const data = await brandsRes.json();
        setBrands(data.brands);
      }

      const categoriesRes = await fetch('/api/products/categories');
      if (categoriesRes.ok) {
        const data = await categoriesRes.json();
        setCategories(data.categories);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Errore nel caricamento dei dati');
    } finally {
      setLoading(false);
    }
  };

  const resetImportState = () => {
    setImportFile(null);
    setImportPreview(null);
    setImportMapping({});
    setUpdateExisting(false);
    setPreviewLoading(false);
    setImportLoading(false);
    setImportResult(null);
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Sei sicuro di voler eliminare questo prodotto?')) return;

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Prodotto eliminato');
        loadData();
      } else {
        toast.error("Errore nell'eliminazione");
      }
    } catch {
      toast.error('Errore nel server');
    }
  };

  const handleImportClick = () => {
    resetImportState();
    setShowImportModal(true);
  };

  const closeImportModal = () => {
    setShowImportModal(false);
    resetImportState();
  };

  const runImportPreview = async (
    file: File,
    mapping: Record<string, number> = {}
  ) => {
    try {
      setPreviewLoading(true);
      setImportResult(null);

      const formData = new FormData();
      formData.append('file', file);
      if (Object.keys(mapping).length > 0) {
        formData.append('mapping', JSON.stringify(mapping));
      }

      const response = await fetch('/api/import/preview', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || 'Errore nella preview');
        return;
      }

      setImportPreview(data);
      setImportMapping(data.mapping || mapping);
    } catch {
      toast.error('Errore nella preview');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleImportFileChange = async (file: File | null) => {
    setImportFile(file);
    setImportPreview(null);
    setImportMapping({});
    setImportResult(null);

    if (file) {
      await runImportPreview(file);
    }
  };

  const handleMappingChange = (field: string, value: string) => {
    setImportMapping((current) => {
      const next = { ...current };
      if (value === '') {
        delete next[field];
      } else {
        next[field] = Number(value);
      }
      return next;
    });
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) {
      toast.error('Seleziona un file');
      return;
    }

    if (importMapping.brand === undefined || importMapping.nome === undefined) {
      toast.error('Mappa almeno Brand e Nome');
      return;
    }

    try {
      setImportLoading(true);
      setImportResult(null);

      const formData = new FormData();
      formData.append('file', importFile);
      formData.append('mapping', JSON.stringify(importMapping));
      formData.append('updateExisting', updateExisting.toString());

      const response = await fetch('/api/import/products', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        const errors = data.errors?.length || 0;
        toast.success(
          `Importati ${data.imported}, aggiornati ${data.updated}, errori ${errors}`
        );
        await loadData();

        if (errors > 0) {
          setImportResult(data);
        } else {
          closeImportModal();
        }
      } else {
        setImportResult(data);
        toast.error(data.error || "Errore nell'importazione");
      }
    } catch {
      toast.error("Errore nell'importazione");
    } finally {
      setImportLoading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await fetch('/api/import/template');
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'prodotti_esempio.xlsx';
        a.click();
        window.URL.revokeObjectURL(url);
        toast.success('Template scaricato');
      }
    } catch {
      toast.error('Errore nel download');
    }
  };

  const canImport =
    Boolean(importFile) &&
    Boolean(importPreview) &&
    importPreview?.validCount !== 0 &&
    importMapping.brand !== undefined &&
    importMapping.nome !== undefined &&
    !importLoading &&
    !previewLoading;
  const importErrors = importResult?.errors ?? [];

  if (loading) {
    return <div className="loader"></div>;
  }

  return (
    <div>
      <div className="flex flex-col gap-4 mb-8 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="text-3xl font-bold">Inventario</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/inventory/new" className="btn-primary">
            Nuovo prodotto
          </Link>
          <button onClick={handleImportClick} className="btn-secondary">
            Importa Excel
          </button>
          <button onClick={handleDownloadTemplate} className="btn-secondary">
            Scarica template
          </button>
        </div>
      </div>

      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <input
            type="text"
            placeholder="Cerca prodotto..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field"
          />

          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="input-field"
          >
            <option value="">Tutti i brand</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input-field"
          >
            <option value="">Tutte le categorie</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <label className="flex items-center space-x-2 p-2">
            <input
              type="checkbox"
              checked={showLowStock}
              onChange={(e) => setShowLowStock(e.target.checked)}
              className="rounded"
            />
            <span>Solo scorte basse</span>
          </label>
        </div>

        <button
          onClick={() => {
            setSearchTerm('');
            setSelectedBrand('');
            setSelectedCategory('');
            setShowLowStock(false);
          }}
          className="btn-secondary mt-4"
        >
          Ripristina filtri
        </button>
      </div>

      <div className="card table-container">
        {products.length > 0 ? (
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 text-left">Brand</th>
                <th className="px-4 py-2 text-left">Prodotto</th>
                <th className="px-4 py-2 text-left">Variante</th>
                <th className="px-4 py-2 text-right">Quantita</th>
                <th className="px-4 py-2 text-right">Prezzo vendita</th>
                <th className="px-4 py-2 text-right">Guadagno netto</th>
                <th className="px-4 py-2 text-center">Stato</th>
                <th className="px-4 py-2 text-center">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const isLowStock = product.quantita <= product.quantitaMinima;
                return (
                  <tr
                    key={product.id}
                    className={isLowStock ? 'bg-yellow-50' : ''}
                  >
                    <td className="px-4 py-2">{product.brand}</td>
                    <td className="px-4 py-2">{product.nome}</td>
                    <td className="px-4 py-2">{product.variante || '-'}</td>
                    <td className="px-4 py-2 text-right font-semibold">
                      {product.quantita}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {formatCurrency(product.prezzoVendita)}
                    </td>
                    <td className="px-4 py-2 text-right font-semibold">
                      {product.prezzoVendita === null || product.prezzoVendita === undefined ||
                      product.prezzoAcquisto === null || product.prezzoAcquisto === undefined
                        ? '-'
                        : formatCurrency(
                            Number(product.prezzoVendita) - Number(product.prezzoAcquisto)
                          )}
                    </td>
                    <td className="px-4 py-2 text-center">
                      {isLowStock ? (
                        <span className="badge badge-warning">Scorte basse</span>
                      ) : (
                        <span className="badge badge-success">OK</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-center space-x-2">
                      <Link
                        href={`/admin/inventory/${product.id}`}
                        className="btn-small btn-primary"
                      >
                        Modifica
                      </Link>
                      <button
                        onClick={() => handleDeleteProduct(product.id)}
                        className="btn-small btn-danger"
                      >
                        Elimina
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="py-8 text-center text-gray-600">
            Nessun prodotto trovato
          </div>
        )}
      </div>

      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-lg max-w-5xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-2xl font-bold">Importa prodotti</h2>
                <p className="text-sm text-gray-600">
                  Carica un file .xlsx, controlla le colonne e importa solo righe valide.
                </p>
              </div>
              <button type="button" onClick={closeImportModal} className="btn-secondary">
                Chiudi
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-6">
              <div>
                <label htmlFor="file" className="block text-sm font-medium mb-2">
                  File Excel
                </label>
                <input
                  type="file"
                  id="file"
                  accept=".xlsx"
                  onChange={(e) => handleImportFileChange(e.target.files?.[0] || null)}
                  className="input-field"
                  required
                />
              </div>

              {previewLoading && (
                <div className="flex items-center gap-2 text-gray-700">
                  <span className="loader"></span>
                  <span>Analisi file in corso...</span>
                </div>
              )}

              {importPreview && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="rounded border border-gray-200 p-3">
                      <p className="text-sm text-gray-500">Righe valide</p>
                      <p className="text-2xl font-semibold">{importPreview.validCount}</p>
                    </div>
                    <div className="rounded border border-gray-200 p-3">
                      <p className="text-sm text-gray-500">Righe non valide</p>
                      <p className="text-2xl font-semibold">{importPreview.invalidCount}</p>
                    </div>
                    <div className="rounded border border-gray-200 p-3">
                      <p className="text-sm text-gray-500">Colonne trovate</p>
                      <p className="text-2xl font-semibold">{importPreview.headers.length}</p>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <h3 className="text-lg font-semibold">Mapping colonne</h3>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={!importFile || previewLoading}
                        onClick={() => importFile && runImportPreview(importFile, importMapping)}
                      >
                        Ricalcola preview
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {importFields.map((field) => (
                        <label key={field.key} className="block">
                          <span className="block text-sm font-medium mb-1">
                            {field.label}
                            {field.required ? ' *' : ''}
                          </span>
                          <select
                            value={importMapping[field.key] ?? ''}
                            onChange={(e) =>
                              handleMappingChange(field.key, e.target.value)
                            }
                            className="input-field"
                          >
                            <option value="">Non importare</option>
                            {importPreview.headers.map((header, index) => (
                              <option key={`${field.key}-${header}-${index}`} value={index}>
                                {header}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={updateExisting}
                      onChange={(e) => setUpdateExisting(e.target.checked)}
                      className="rounded"
                    />
                    <span>Aggiorna prodotti esistenti trovati per SKU o brand/nome/variante</span>
                  </label>

                  <div>
                    <h3 className="text-lg font-semibold mb-3">Preview righe</h3>
                    <div className="table-container border border-gray-200 rounded">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100">
                          <tr>
                            {importPreview.headers.map((header) => (
                              <th key={header} className="px-3 py-2 text-left">
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {importPreview.preview.map((row, index) => (
                            <tr key={index} className="border-t border-gray-100">
                              {importPreview.headers.map((header) => (
                                <td key={`${index}-${header}`} className="px-3 py-2">
                                  {String(row[header] ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {importPreview.invalidRows.length > 0 && (
                    <div className="rounded border border-yellow-200 bg-yellow-50 p-3">
                      <h3 className="font-semibold mb-2">Righe da correggere</h3>
                      <ul className="space-y-1 text-sm">
                        {importPreview.invalidRows.slice(0, 10).map((row) => (
                          <li key={row.row}>
                            Riga {row.row}: {row.errors.join(', ')}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {importErrors.length > 0 && (
                    <div className="rounded border border-red-200 bg-red-50 p-3">
                      <h3 className="font-semibold mb-2">Errori importazione</h3>
                      <ul className="space-y-1 text-sm">
                        {importErrors.slice(0, 10).map((row) => (
                          <li key={`${row.row}-${row.error}`}>
                            Riga {row.row}: {row.error}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="submit"
                  className="btn-primary flex-1"
                  disabled={!canImport}
                >
                  {importLoading ? 'Importazione...' : 'Conferma import'}
                </button>
                <button
                  type="button"
                  onClick={closeImportModal}
                  className="btn-secondary flex-1"
                >
                  Annulla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
