import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { randomId } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug');
  const store = readDb();
  const reviews = slug ? store.reviews.filter(r => r.slug === slug) : store.reviews;
  return NextResponse.json({ reviews });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const slug = String(body.slug || '').trim();
  const name = String(body.name || '').trim();
  const city = String(body.city || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const text = String(body.body || '').trim();
  const rating = Math.round(Number(body.rating) || 0);

  if (name.length < 2) return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
  if (rating < 1 || rating > 5) return NextResponse.json({ error: 'Select 1 to 5 stars.' }, { status: 400 });
  if (text.length < 10) return NextResponse.json({ error: 'Write at least 10 characters.' }, { status: 400 });

  const store = readDb();
  const product = store.products.find(p => p.slug === slug);
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });

  const verified = Boolean(
    email && store.orders.some(o => o.email === email && o.items.some(i => i.name === product.name))
  );
  const review = {
    id: randomId('rev'),
    slug,
    product: product.name,
    name: name.slice(0, 60),
    city: city.slice(0, 40),
    rating,
    body: text.slice(0, 1200),
    verified,
    created_at: new Date().toISOString()
  };
  store.reviews.unshift(review);

  const prodReviews = store.reviews.filter(r => r.slug === slug);
  product.reviews = prodReviews.length;
  product.rating = Math.round((prodReviews.reduce((n, r) => n + r.rating, 0) / prodReviews.length) * 10) / 10;

  writeDb(store);
  return NextResponse.json({ review, reviews: prodReviews });
}
