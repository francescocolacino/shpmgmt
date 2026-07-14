import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  parseExcelFile,
  parseColumnMapping,
  validateExcelRows,
  importProductsFromExcel,
} from '@/app/services/excelService';
import { logAdminAction } from '@/app/services/adminLogService';

const MAX_EXCEL_SIZE = 10 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const updateExistingStr = formData.get('updateExisting') as string;
    const updateExisting = updateExistingStr === 'true';
    const rawMapping = formData.get('mapping');

    if (!file) {
      return NextResponse.json(
        { error: 'Nessun file caricato' },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      return NextResponse.json(
        { error: 'File non valido. Caricare un file .xlsx' },
        { status: 400 }
      );
    }
    if (file.size > MAX_EXCEL_SIZE) {
      return NextResponse.json({ error: 'Il file supera il limite di 10 MB' }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();
    const rows = await parseExcelFile(Buffer.from(buffer));

    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'Il file Excel è vuoto' },
        { status: 400 }
      );
    }

    const headers = Object.keys(rows[0]);
    const mapping = parseColumnMapping(rawMapping, headers);

    // Validate rows
    const validation = await validateExcelRows(rows, mapping);

    if (validation.valid.length === 0) {
      return NextResponse.json(
        {
          error: 'Nessuna riga valida nel file',
          invalidRows: validation.invalid,
        },
        { status: 400 }
      );
    }

    // Import products
    const result = await importProductsFromExcel(
      validation.valid,
      mapping,
      session.userId,
      updateExisting
    );

    await logAdminAction({
      userId: session.userId,
      azione: 'PRODUCT_IMPORT',
      descrizione: `Import Excel completato: ${result.imported} creati, ${result.updated} aggiornati, ${result.errors.length} errori`,
      tabella: 'Product',
    });

    return NextResponse.json(
      {
        message: 'Importazione completata',
        imported: result.imported,
        updated: result.updated,
        errors: result.errors,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Excel import error:', error);
    return NextResponse.json(
      { error: error.message || 'Errore nell\'importazione del file Excel' },
      { status: 500 }
    );
  }
}
