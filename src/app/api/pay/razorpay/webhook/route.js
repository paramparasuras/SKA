import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';

export async function POST(req) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'Webhook secret not configured.' }, { status: 503 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') || '';
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
  }

  let event;
  try { event = JSON.parse(rawBody); } catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }); }

  const payEntity = event?.payload?.payment?.entity;
  const rzpOrderId = payEntity?.order_id;
  if (!rzpOrderId) return NextResponse.json({ ok: true, ignored: true });

  const store = readDb();
  const order = store.orders.find(o => o.razorpay_order_id === rzpOrderId);
  if (!order) return NextResponse.json({ ok: true, ignored: true });

  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    Object.assign(order, {
      payment_status: 'paid',
      payment_gateway: 'razorpay',
      payment_method: payEntity.method || 'razorpay',
      payment_detail: payEntity.vpa ? `UPI (${payEntity.vpa})` : 'Razorpay Verified',
      payment_ref: payEntity.acquirer_data?.upi_transaction_id || payEntity.id,
      paid_at: new Date().toISOString(),
      status: order.status === 'pending' ? 'packed' : order.status
    });
    writeDb(store);
  } else if (event.event === 'payment.failed' && order.payment_status !== 'paid') {
    order.payment_status = 'failed';
    order.payment_fail_reason = payEntity.error_description || 'Payment failed.';
    writeDb(store);
  }

  return NextResponse.json({ ok: true });
}
