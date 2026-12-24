import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { verifyRazorpaySignature } from '@/lib/security';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const { orderNo, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

  const store = readDb();
  const order = store.orders.find(o => o.order_no === orderNo);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  if (order.razorpay_order_id !== razorpay_order_id) {
    return NextResponse.json({ error: 'Order ID mismatch.' }, { status: 400 });
  }

  const valid = verifyRazorpaySignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature
  });
  if (!valid) return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });

  Object.assign(order, {
    payment_status: 'paid',
    payment_gateway: 'razorpay',
    payment_method: 'razorpay',
    payment_detail: 'Razorpay Checkout',
    payment_ref: razorpay_payment_id,
    paid_at: new Date().toISOString(),
    status: order.status === 'pending' ? 'packed' : order.status
  });
  writeDb(store);
  return NextResponse.json({ ok: true, order });
}
