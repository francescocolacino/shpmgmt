import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';

export async function GET(request: NextRequest) {
  try {
    // Create sample data
    const sampleData = [
      {
        brand: 'Nike',
        nome: 'Scarpe Running',
        categoria: 'Scarpe',
        variante: 'Nero',
        quantita: 50,
        unita: 'pezzo',
        sku: 'NIKE-RUN-001',
        prezzoAcquisto: 45.00,
        prezzoVendita: 89.99,
        quantitaMinima: 10,
        note: 'Prodotto di qualità',
      },
      {
        brand: 'Adidas',
        nome: 'Maglietta Sportiva',
        categoria: 'Abbigliamento',
        variante: 'Blu',
        quantita: 100,
        unita: 'pezzo',
        sku: 'ADIDAS-TEE-001',
        prezzoAcquisto: 15.00,
        prezzoVendita: 29.99,
        quantitaMinima: 20,
        note: 'Materiale traspirante',
      },
      {
        brand: 'Puma',
        nome: 'Zaino Casual',
        categoria: 'Accessori',
        variante: 'Rosso',
        quantita: 30,
        unita: 'pezzo',
        sku: 'PUMA-BAG-001',
        prezzoAcquisto: 25.00,
        prezzoVendita: 49.99,
        quantitaMinima: 5,
        note: 'Design moderno',
      },
    ];

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Prodotti');
    worksheet.columns = [
      { header: 'brand', key: 'brand', width: 15 },
      { header: 'nome', key: 'nome', width: 24 },
      { header: 'categoria', key: 'categoria', width: 18 },
      { header: 'variante', key: 'variante', width: 18 },
      { header: 'quantita', key: 'quantita', width: 12 },
      { header: 'unita', key: 'unita', width: 14 },
      { header: 'sku', key: 'sku', width: 20 },
      { header: 'prezzoAcquisto', key: 'prezzoAcquisto', width: 18 },
      { header: 'prezzoVendita', key: 'prezzoVendita', width: 18 },
      { header: 'quantitaMinima', key: 'quantitaMinima', width: 18 },
      { header: 'note', key: 'note', width: 28 },
    ];
    worksheet.addRows(sampleData);
    worksheet.getRow(1).font = { bold: true };

    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="prodotti_esempio.xlsx"',
      },
    });
  } catch (error: any) {
    console.error('Download template error:', error);
    return NextResponse.json(
      { error: 'Errore nel download del template' },
      { status: 500 }
    );
  }
}
