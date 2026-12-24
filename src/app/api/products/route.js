import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

const SORTERS = {
  featured: (a, b) => (Number(Boolean(b.badge)) - Number(Boolean(a.badge))) || (b.reviews - a.reviews),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  'title-asc': (a, b) => a.name.localeCompare(b.name),
  'title-desc': (a, b) => b.name.localeCompare(a.name),
  rating: (a, b) => b.rating - a.rating,
  discount: (a, b) => b.off - a.off,
  newest: (a, b) => b.id - a.id,
  oldest: (a, b) => a.id - b.id
};

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category') || '';
  const concern = searchParams.get('concern') || '';
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const inStock = searchParams.get('inStock') === '1';
  const sort = searchParams.get('sort') || 'featured';
  const limit = Math.min(300, Math.max(1, Number(searchParams.get('limit')) || 200));

  const store = readDb();
  let list = store.products.filter(p => {
    if (category && p.category !== category) return false;
    if (concern && !(p.concerns || []).includes(concern)) return false;
    if (inStock && p.stock <= 0) return false;
    if (q && !`${p.name} ${p.tagline} ${p.description || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  list = list.slice().sort(SORTERS[sort] || SORTERS.featured);
  return NextResponse.json({ products: list.slice(0, limit), count: list.length });
}
