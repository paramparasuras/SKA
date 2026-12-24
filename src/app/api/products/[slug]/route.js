import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_req, context) {
  const { slug } = await context.params;
  const store = readDb();
  const product = store.products.find(p => p.slug === slug);
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
  const reviews = store.reviews.filter(r => r.slug === slug);
  const related = store.products.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
  return NextResponse.json({ product, reviews, related });
}
