import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_req, context) {
  const { orderNo } = await context.params;
  const store = readDb();
  const order = store.orders.find(o => o.order_no === orderNo);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  return NextResponse.json({ order });
}
