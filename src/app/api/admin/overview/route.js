import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';
import { getSession, sanitizeUser } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const store = readDb();
  return NextResponse.json({
    orders: store.orders,
    products: store.products,
    coupons: store.coupons || [],
    reviews: store.reviews,
    users: store.users.map(sanitizeUser),
    brand: store.brand,
    theme: store.theme,
    shop: store.shop,
    hero: store.hero
  });
}
