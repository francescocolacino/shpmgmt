import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { parseExcelFile, parseColumnMapping, validateExcelRows } from '@/app/services/excelService';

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

    // Get headers from first row
    const headers = Object.keys(rows[0]);

    const mapping = parseColumnMapping(rawMapping, headers);

    // Validate rows
    const validation = await validateExcelRows(rows, mapping);

    return NextResponse.json(
      {
        headers,
        mapping,
        preview: rows.slice(0, 5),
        validCount: validation.valid.length,
        invalidCount: validation.invalid.length,
        invalidRows: validation.invalid,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Excel preview error:', error);
    return NextResponse.json(
      { error: error.message || 'Errore nel parsing del file Excel' },
      { status: 500 }
    );
  }
}
