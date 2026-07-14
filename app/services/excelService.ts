import ExcelJS from 'exceljs';
import prisma from '@/lib/db';

export interface ExcelColumnMapping {
  [field: string]: number;
}

export interface ExcelRow {
  [header: string]: unknown;
}

export async function parseExcelFile(fileBuffer: Buffer): Promise<ExcelRow[]> {
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(fileBuffer as unknown as ExcelJS.Buffer);
    const worksheet = workbook.worksheets[0];
    if (!worksheet) return [];

    const headers = worksheet.getRow(1).values;
    if (!Array.isArray(headers)) return [];

    const normalizedHeaders = headers.slice(1).map((value, index) => {
      const header = cellValueToString(value).trim();
      return header || `Colonna ${index + 1}`;
    });

    const rows: ExcelRow[] = [];
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const parsed: ExcelRow = {};
      let hasAnyValue = false;

      normalizedHeaders.forEach((header, index) => {
        const value = normalizeCellValue(row.getCell(index + 1).value);
        parsed[header] = value;
        if (hasValue(value)) hasAnyValue = true;
      });

      if (hasAnyValue) rows.push(parsed);
    });

    return rows;
  } catch {
    throw new Error('Errore nella lettura del file Excel');
  }
}

function normalizeCellValue(value: ExcelJS.CellValue | undefined): unknown {
  if (value === null || value === undefined) return '';
  if (value instanceof Date || typeof value !== 'object') return value;
  if ('result' in value) return value.result ?? '';
  if ('richText' in value) return value.richText.map((part) => part.text).join('');
  if ('text' in value) return value.text;
  return String(value);
}

function cellValueToString(value: ExcelJS.CellValue | undefined) {
  const normalized = normalizeCellValue(value);
  return normalized instanceof Date ? normalized.toISOString() : String(normalized);
}

function getMappedValue(
  row: ExcelRow,
  mapping: ExcelColumnMapping,
  field: string,
  fallback: unknown = ''
) {
  const columnIndex = mapping[field];
  if (columnIndex === undefined) return fallback;

  return Object.values(row)[columnIndex] ?? fallback;
}

function hasValue(value: unknown) {
  return value !== null && value !== undefined && String(value).trim() !== '';
}

function toCleanString(value: unknown, fallback = '') {
  if (!hasValue(value)) return fallback;
  return String(value).trim();
}

function toInt(value: unknown, fallback = 0) {
  if (!hasValue(value)) return fallback;
  const parsed = Number.parseInt(String(value).replace(',', '.'), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toDecimal(value: unknown) {
  if (!hasValue(value)) return null;
  const parsed = Number.parseFloat(String(value).replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeHeaderName(header: string) {
  return header
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function autoDetectColumns(headers: string[]): ExcelColumnMapping {
  const mapping: ExcelColumnMapping = {};

  const keywords: Record<string, string[]> = {
    brand: ['brand', 'marca', 'marchio'],
    nome: ['nome', 'product name', 'prodotto', 'name'],
    categoria: ['categoria', 'category', 'tipo'],
    variante: ['variante', 'variant', 'colore', 'color', 'taglia', 'size'],
    quantita: ['quantita', 'quantity', 'qty', 'qta', 'stock'],
    unita: ['unita', 'unit', 'u.m', 'um'],
    sku: ['sku', 'codice', 'code', 'articolo'],
    prezzoAcquisto: ['prezzo acquisto', 'purchase price', 'costo', 'cost'],
    prezzoVendita: ['prezzo vendita', 'selling price', 'prezzo', 'price'],
    note: ['note', 'notes', 'descrizione', 'description'],
    quantitaMinima: ['quantita minima', 'min quantity', 'min stock'],
  };

  headers.forEach((header, index) => {
    const normalizedHeader = normalizeHeaderName(header);
    for (const [field, fieldKeywords] of Object.entries(keywords)) {
      if (fieldKeywords.some((keyword) => normalizedHeader.includes(keyword))) {
        mapping[field] = index;
        break;
      }
    }
  });

  return mapping;
}

export function parseColumnMapping(rawMapping: unknown, headers: string[]): ExcelColumnMapping {
  if (typeof rawMapping !== 'string' || rawMapping.trim() === '') {
    return autoDetectColumns(headers);
  }

  try {
    const parsed = JSON.parse(rawMapping);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return autoDetectColumns(headers);
    }

    const mapping: ExcelColumnMapping = {};
    Object.entries(parsed).forEach(([field, value]) => {
      const columnIndex = Number(value);
      if (
        field &&
        Number.isInteger(columnIndex) &&
        columnIndex >= 0 &&
        columnIndex < headers.length
      ) {
        mapping[field] = columnIndex;
      }
    });

    return mapping;
  } catch {
    return autoDetectColumns(headers);
  }
}

export async function validateExcelRows(
  rows: ExcelRow[],
  mapping: ExcelColumnMapping
): Promise<{
  valid: ExcelRow[];
  invalid: Array<{ row: number; errors: string[] }>;
}> {
  const valid: ExcelRow[] = [];
  const invalid: Array<{ row: number; errors: string[] }> = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const errors: string[] = [];

    const brand = getMappedValue(row, mapping, 'brand');
    const nome = getMappedValue(row, mapping, 'nome');

    if (!hasValue(brand)) errors.push('Brand mancante');
    if (!hasValue(nome)) errors.push('Nome mancante');

    const numericFields = [
      { field: 'quantita', label: 'Quantita', integer: true },
      { field: 'quantitaMinima', label: 'Quantita minima', integer: true },
      { field: 'prezzoAcquisto', label: 'Prezzo acquisto', integer: false },
      { field: 'prezzoVendita', label: 'Prezzo vendita', integer: false },
    ];

    numericFields.forEach(({ field, label, integer }) => {
      const value = getMappedValue(row, mapping, field);
      if (!hasValue(value)) return;

      const parsed = integer
        ? Number.parseInt(String(value).replace(',', '.'), 10)
        : Number.parseFloat(String(value).replace(',', '.'));

      if (!Number.isFinite(parsed)) {
        errors.push(`${label} non numerico`);
      }
    });

    if (errors.length > 0) {
      invalid.push({ row: i + 2, errors });
    } else {
      valid.push(row);
    }
  }

  return { valid, invalid };
}

export async function importProductsFromExcel(
  rows: ExcelRow[],
  mapping: ExcelColumnMapping,
  adminId: string,
  updateExisting = false
): Promise<{
  imported: number;
  updated: number;
  errors: Array<{ row: number; error: string }>;
}> {
  let imported = 0;
  let updated = 0;
  const errors: Array<{ row: number; error: string }> = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];

    try {
      const brand = toCleanString(getMappedValue(row, mapping, 'brand'));
      const nome = toCleanString(getMappedValue(row, mapping, 'nome'));
      const categoria = toCleanString(getMappedValue(row, mapping, 'categoria')) || null;
      const variante = toCleanString(getMappedValue(row, mapping, 'variante')) || null;
      const quantita = Math.max(0, toInt(getMappedValue(row, mapping, 'quantita', 0)));
      const unita = toCleanString(getMappedValue(row, mapping, 'unita'), 'pezzo');
      const sku = toCleanString(getMappedValue(row, mapping, 'sku')).toUpperCase() || null;
      const prezzoAcquisto = toDecimal(getMappedValue(row, mapping, 'prezzoAcquisto'));
      const prezzoVendita = toDecimal(getMappedValue(row, mapping, 'prezzoVendita'));
      const note = toCleanString(getMappedValue(row, mapping, 'note')) || null;
      const quantitaMinima = Math.max(
        0,
        toInt(getMappedValue(row, mapping, 'quantitaMinima', 0))
      );

      const existingProduct = sku
        ? await prisma.product.findUnique({ where: { sku } })
        : await prisma.product.findFirst({
            where: {
              brand,
              nome,
              variante,
            },
          });

      if (existingProduct) {
        if (!updateExisting) {
          errors.push({
            row: i + 2,
            error: 'Prodotto gia esistente - non aggiornato',
          });
          continue;
        }

        await prisma.$transaction(async (tx) => {
          await tx.product.update({
            where: { id: existingProduct.id },
            data: {
              brand,
              nome,
              categoria,
              variante,
              quantita,
              unita,
              quantitaMinima,
              prezzoAcquisto: prezzoAcquisto ?? undefined,
              prezzoVendita: prezzoVendita ?? undefined,
              note,
            },
          });

          if (quantita !== existingProduct.quantita) {
            await tx.inventoryMovement.create({
              data: {
                productId: existingProduct.id,
                userId: adminId,
                tipo: 'MODIFICA_MANUALE',
                quantitaPrecedente: existingProduct.quantita,
                variazione: quantita - existingProduct.quantita,
                quantitaSuccessiva: quantita,
                note: 'Aggiornamento da importazione Excel',
              },
            });
          }
        });

        updated++;
      } else {
        await prisma.$transaction(async (tx) => {
          const newProduct = await tx.product.create({
            data: {
              brand,
              nome,
              categoria: categoria || undefined,
              variante: variante || undefined,
              quantita,
              unita,
              quantitaMinima,
              sku: sku || undefined,
              prezzoAcquisto: prezzoAcquisto ?? undefined,
              prezzoVendita: prezzoVendita ?? undefined,
              note,
            },
          });

          await tx.inventoryMovement.create({
            data: {
              productId: newProduct.id,
              userId: adminId,
              tipo: 'IMPORTAZIONE_EXCEL',
              quantitaPrecedente: 0,
              variazione: newProduct.quantita,
              quantitaSuccessiva: newProduct.quantita,
              note: 'Importazione da file Excel',
            },
          });
        });

        imported++;
      }
    } catch (error: any) {
      errors.push({
        row: i + 2,
        error: error.message || 'Errore sconosciuto',
      });
    }
  }

  return { imported, updated, errors };
}
