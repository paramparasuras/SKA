import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';

export async function POST(req) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return NextResponse.json({ error: 'Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env.local.' }, { status: 503 });
  }

  const body = await req.json().catch(() => ({}));
  const store = readDb();
  const order = store.orders.find(o => o.order_no === body.orderNo);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: Math.round(Number(order.total) * 100), /* paise */
      currency: 'INR',
      receipt: order.order_no
    })
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.description || 'Razorpay order creation failed.' }, { status: 502 });

  order.razorpay_order_id = data.id;
  writeDb(store);
  return NextResponse.json({ keyId, razorpayOrderId: data.id, amount: data.amount, currency: data.currency });
}
