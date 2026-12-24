import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = readDb();
  return NextResponse.json({
    brand: store.brand,
    theme: store.theme,
    hero: store.hero,
    shop: store.shop,
    categories: store.categories.map(c => ({
      ...c,
      count: store.products.filter(p => p.category === c.slug).length
    })),
    concerns: store.concerns,
    coupons: (store.coupons || []).filter(c => c.active !== false),
    hasAdmin: store.users.some(u => u.role === 'admin'),
    razorpayEnabled: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
  });
}
