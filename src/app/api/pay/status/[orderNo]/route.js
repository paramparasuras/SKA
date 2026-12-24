import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_req, context) {
  const { orderNo } = await context.params;
  const store = readDb();
  const order = store.orders.find(o => o.order_no === orderNo);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

  let source = 'server_db';
  let changed = false;

  /* If Razorpay is configured and this order has a Razorpay order ID, actively check live status */
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (keyId && keySecret && order.razorpay_order_id && order.payment_status !== 'paid') {
    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const r = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(order.razorpay_order_id)}/payments`, {
        headers: { Authorization: `Basic ${auth}` },
        cache: 'no-store'
      });
      if (r.ok) {
        source = 'razorpay_api';
        const data = await r.json();
        const items = Array.isArray(data.items) ? data.items : [];
        const captured = items.find(p => p.status === 'captured' || p.status === 'authorized');
        const failed = !captured && items.length > 0 && items.every(p => p.status === 'failed');

        if (captured) {
          Object.assign(order, {
            payment_status: 'paid',
            payment_gateway: 'razorpay',
            payment_method: captured.method || 'razorpay',
            payment_detail: captured.vpa ? `UPI (${captured.vpa})` : (captured.bank || 'Razorpay Checkout'),
            payment_ref: captured.acquirer_data?.upi_transaction_id || captured.id,
            paid_at: new Date().toISOString(),
            status: order.status === 'pending' ? 'packed' : order.status
          });
          changed = true;
        } else if (failed && order.payment_status !== 'failed') {
          order.payment_status = 'failed';
          order.payment_fail_reason = items[0]?.error_description || 'Payment failed at bank/UPI app.';
          changed = true;
        }
      }
    } catch {
      /* Network unavailable or transient error — fall back cleanly to DB status */
    }
  }

  if (changed) writeDb(store);

  return NextResponse.json({
    order_no: order.order_no,
    total: order.total,
    payment_status: order.payment_status,
    payment_method: order.payment_method,
    payment_gateway: order.payment_gateway,
    payment_detail: order.payment_detail,
    payment_ref: order.payment_ref,
    payment_utr: order.payment_utr,
    payment_vpa: order.payment_vpa || null,
    payment_fail_reason: order.payment_fail_reason || null,
    order_status: order.status,
    paid_at: order.paid_at || null,
    source,
    checked_at: new Date().toISOString()
  });
}
