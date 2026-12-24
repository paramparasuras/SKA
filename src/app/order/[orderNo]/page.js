'use client';
import Link from 'next/link';
import { use, useCallback, useEffect, useState } from 'react';
import { PAY_LABEL, inr } from '@/lib/format';
import { useStore } from '@/context/StoreContext';

export default function OrderPage({ params }) {
  const { orderNo } = use(params);
  const { showToast } = useStore();
  const [order, setOrder] = useState(null);
  const [checking, setChecking] = useState(false);

  const loadOrder = useCallback(async () => {
    const r = await fetch(`/api/orders/${encodeURIComponent(orderNo)}`, { cache: 'no-store' });
    const d = await r.json();
    if (d.order) setOrder(d.order);
  }, [orderNo]);

  const checkStatus = useCallback(async (manual = false) => {
    if (manual) setChecking(true);
    try {
      const r = await fetch(`/api/pay/status/${encodeURIComponent(orderNo)}`, { cache: 'no-store' });
      const s = await r.json();
      if (r.ok) {
        setOrder(prev => prev ? {
          ...prev,
          payment_status: s.payment_status,
          payment_ref: s.payment_ref || prev.payment_ref,
          payment_detail: s.payment_detail || prev.payment_detail,
          payment_fail_reason: s.payment_fail_reason || null,
          status: s.order_status || prev.status
        } : prev);
        if (manual) {
          if (s.payment_status === 'paid') showToast('Payment confirmed!');
          else if (s.payment_status === 'failed') showToast(s.payment_fail_reason || 'Payment not verified.', true);
          else showToast('Still awaiting payment confirmation.');
        }
      }
    } finally {
      if (manual) setChecking(false);
    }
  }, [orderNo, showToast]);

  useEffect(() => { loadOrder(); }, [loadOrder]);

  // Auto-check server payment status every 5 seconds while pending or awaiting verification
  useEffect(() => {
    if (!order || order.payment === 'cod') return;
    if (order.payment_status === 'paid' || order.payment_status === 'failed') return;
    const t = setInterval(() => checkStatus(false), 5000);
    return () => clearInterval(t);
  }, [order?.payment, order?.payment_status, checkStatus]);

  if (!order) return <div className="spin" />;
  const paid = order.payment_status === 'paid';
  const failed = order.payment_status === 'failed';
  const claimed = order.payment_status === 'awaiting_verification';

  return (
    <div className="wrap confirm">
      <div className={`tick ${failed ? 'bad' : claimed ? 'wait' : ''}`}>
        {paid || order.payment === 'cod' ? '✓' : failed ? '✕' : claimed ? '⟳' : '₹'}
      </div>
      <div className="eyebrow">
        {paid ? 'Payment Confirmed' : failed ? 'Payment Not Verified' : claimed ? 'Checking Payment Status' : order.payment === 'cod' ? 'Order Confirmed (COD)' : 'Awaiting Payment'}
      </div>
      <h1 style={{ margin: '8px 0 10px', color: 'var(--primary)' }}>Thank you, {order.customer_name.split(' ')[0]}!</h1>
      <p className="muted">Order <b>{order.order_no}</b> is saved on the server.</p>

      {claimed && (
        <div className="notice">
          We received your UPI payment details{order.payment_utr ? <> (UTR <b>{order.payment_utr}</b>)</> : ''}. This page auto-checks every 5 seconds and updates to <b>Paid</b> as soon as verification completes.
        </div>
      )}
      {failed && (
        <div className="notice danger">
          {order.payment_fail_reason || 'This payment could not be verified. Please retry payment.'}
        </div>
      )}

      <div className="order-box">
        <div className="sum-row"><span>Payment</span><b>{PAY_LABEL[order.payment_method] || order.payment} {order.payment_detail ? `· ${order.payment_detail}` : ''}</b></div>
        <div className="sum-row"><span>Reference</span><b>{order.payment_ref || '—'}</b></div>
        <div className="sum-row"><span>Payment Status</span><span className={`tag-pay ${order.payment_status}`}>{order.payment_status}</span></div>
        <div className="sum-row"><span>Order Status</span><span className={`status ${order.status}`}>{order.status}</span></div>
        <div style={{ borderTop: '1px solid var(--border)', margin: '10px 0' }} />
        {order.items.map((i, idx) => (
          <div key={idx} className="sum-row">
            <span>
              {i.qty} × {i.name} ({i.variant_label})
              {i.shippingCost !== undefined && <><br /><small className="muted">{Number(i.shippingCost) > 0 ? `Shipping ${inr(i.shippingCost)}` : 'Free shipping'}{i.packageEmail ? ` · ${i.packageEmail}` : ''}</small></>}
            </span>
            <b>{inr(i.price * i.qty)}</b>
          </div>
        ))}
        <div className="sum-row" style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 10 }}><span>Subtotal</span><b>{inr(order.subtotal)}</b></div>
        {order.discount > 0 && <div className="sum-row"><span>Discount</span><b>− {inr(order.discount)}</b></div>}
        <div className="sum-row"><span>Shipping (per product)</span><b>{order.shipping ? inr(order.shipping) : 'Free'}</b></div>
        <div className="sum-total"><span>Total</span><span>{inr(order.total)}</span></div>
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 22 }}>
        {!paid && order.payment !== 'cod' && (
          <button type="button" className="btn btn-secondary" disabled={checking} onClick={() => checkStatus(true)}>
            {checking ? 'Checking…' : 'Check Payment Status'}
          </button>
        )}
        {!paid && order.payment !== 'cod' && (
          <Link className="btn btn-primary" href={`/pay/${order.order_no}`}>
            {failed ? 'Retry Payment' : claimed ? 'Payment Screen' : 'Complete Payment'}
          </Link>
        )}
        <Link className="btn btn-secondary" href={`/invoice/${order.order_no}`}>GST Invoice</Link>
        <Link className="btn btn-ghost" href="/shop">Continue Shopping</Link>
      </div>
    </div>
  );
}
