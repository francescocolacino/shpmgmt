import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getProducts,
  createProduct,
  getUniqueBrands,
  getUniqueCategories,
} from '@/app/services/productService';
import { validateProductData } from '@/app/validations';
import { logAdminAction } from '@/app/services/adminLogService';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session.userId) {
      return NextResponse.json(
        { error: 'Non autenticato' },
        { status: 401 }
      );
    }

    if (session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Solo gli amministratori possono visualizzare i prodotti' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const brand = searchParams.get('brand') || undefined;
    const categoria = searchParams.get('categoria') || undefined;
    const search = searchParams.get('search') || undefined;
    const lowStock = searchParams.get('lowStock') === 'true';

    const products = await getProducts({
      brand,
      categoria,
      search,
      lowStock,
    });

    return NextResponse.json({ products }, { status: 200 });
  } catch (error) {
    console.error('Get products error:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero dei prodotti' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session.userId) {
      return NextResponse.json(
        { error: 'Non autenticato' },
        { status: 401 }
      );
    }

    if (session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Solo gli amministratori possono creare prodotti' },
        { status: 403 }
      );
    }

    const data = await request.json();

    const validation = validateProductData(data);
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Dati non validi', details: validation.errors },
        { status: 400 }
      );
    }

    const product = await createProduct({
      brand: data.brand,
      nome: data.nome,
      categoria: data.categoria,
      variante: data.variante,
      quantita: data.quantita,
      unita: data.unita,
      quantitaMinima: data.quantitaMinima,
      sku: data.sku,
      prezzoAcquisto: data.prezzoAcquisto,
      prezzoVendita: data.prezzoVendita,
      note: data.note,
    }, session.userId);

    await logAdminAction({
      userId: session.userId,
      azione: 'PRODUCT_CREATE',
      descrizione: `Creato prodotto ${product.brand} ${product.nome}`,
      tabella: 'Product',
      recordId: product.id,
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error: any) {
    console.error('Create product error:', error);
    return NextResponse.json(
      { error: error.message || 'Errore nella creazione del prodotto' },
      { status: 500 }
    );
  }
}
