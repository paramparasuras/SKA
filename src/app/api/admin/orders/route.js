import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { getSession } from '@/lib/security';

export async function PATCH(req) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const store = readDb();
  const order = store.orders.find(o => o.order_no === body.orderNo);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });

  if (body.confirmPaid) {
    order.payment_status = 'paid';
    order.payment_fail_reason = null;
    order.paid_at = new Date().toISOString();
    if (order.status === 'pending') order.status = 'packed';
  }
  if (body.rejectPayment) {
    order.payment_status = 'failed';
    order.payment_fail_reason = String(body.reason || 'Payment reference could not be verified in the bank statement.').slice(0, 200);
  }
  const allowed = ['pending', 'packed', 'shipped', 'delivered', 'cancelled'];
  if (body.status && allowed.includes(body.status)) {
    order.status = body.status;
  }
  writeDb(store);
  return NextResponse.json({ order });
}
