import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getProductById,
  updateProduct,
  deleteProduct,
  getUniqueBrands,
  getUniqueCategories,
  getProductsByBrand,
  getVariantsByProductAndBrand,
  getTotalProductCount,
  getTotalQuantity,
  getLowStockProducts,
} from '@/app/services/productService';
import { validateProductData } from '@/app/validations';
import { logAdminAction } from '@/app/services/adminLogService';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    switch (id) {
      case 'brands':
        return NextResponse.json({ brands: await getUniqueBrands() });
      case 'categories':
        return NextResponse.json({ categories: await getUniqueCategories() });
      case 'by-brand': {
        const brand = request.nextUrl.searchParams.get('brand');
        if (!brand) {
          return NextResponse.json({ error: 'Brand richiesto' }, { status: 400 });
        }
        return NextResponse.json({ products: await getProductsByBrand(brand) });
      }
      case 'variants': {
        const brand = request.nextUrl.searchParams.get('brand');
        const nome = request.nextUrl.searchParams.get('nome');
        if (!brand || !nome) {
          return NextResponse.json(
            { error: 'Brand e nome richiesti' },
            { status: 400 }
          );
        }
        return NextResponse.json({
          variants: await getVariantsByProductAndBrand(brand, nome),
        });
      }
      case 'stats': {
        const [totalCount, totalQuantity, lowStockProducts] = await Promise.all([
          getTotalProductCount(),
          getTotalQuantity(),
          getLowStockProducts(),
        ]);
        return NextResponse.json({
          totalCount,
          totalQuantity,
          lowStockCount: lowStockProducts.length,
          lowStockProducts,
        });
      }
    }

    const product = await getProductById(id);

    if (!product) {
      return NextResponse.json(
        { error: 'Prodotto non trovato' },
        { status: 404 }
      );
    }

    return NextResponse.json({ product }, { status: 200 });
  } catch (error) {
    console.error('Get product error:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero del prodotto' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    const product = await getProductById(id);
    if (!product) {
      return NextResponse.json(
        { error: 'Prodotto non trovato' },
        { status: 404 }
      );
    }

    const data = await request.json();

    const validation = validateProductData({ ...product, ...data });
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Dati non validi', details: validation.errors },
        { status: 400 }
      );
    }

    const updated = await updateProduct(id, data, session.userId);

    await logAdminAction({
      userId: session.userId,
      azione: 'PRODUCT_UPDATE',
      descrizione: `Modificato prodotto ${updated.brand} ${updated.nome}`,
      tabella: 'Product',
      recordId: updated.id,
    });

    return NextResponse.json({ product: updated }, { status: 200 });
  } catch (error: any) {
    console.error('Update product error:', error);
    return NextResponse.json(
      { error: error.message || 'Errore nell\'aggiornamento del prodotto' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session.userId || session.ruolo !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Non autorizzato' },
        { status: 403 }
      );
    }

    const product = await getProductById(id);
    if (!product) {
      return NextResponse.json(
        { error: 'Prodotto non trovato' },
        { status: 404 }
      );
    }

    await deleteProduct(id);

    await logAdminAction({
      userId: session.userId,
      azione: 'PRODUCT_DELETE',
      descrizione: `Eliminato prodotto ${product.brand} ${product.nome}`,
      tabella: 'Product',
      recordId: product.id,
    });

    return NextResponse.json(
      { message: 'Prodotto eliminato con successo' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Delete product error:', error);
    return NextResponse.json(
      { error: 'Errore nell\'eliminazione del prodotto' },
      { status: 500 }
    );
  }
}
