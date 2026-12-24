'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { PAY_LABEL, inr } from '@/lib/format';

export default function InvoicePage({ params }) {
  const { orderNo } = use(params);
  const { boot } = useStore();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    fetch(`/api/orders/${encodeURIComponent(orderNo)}`).then(r => r.json()).then(d => setOrder(d.order));
  }, [orderNo]);

  if (!order) return <div className="spin" />;
  const rate = boot?.shop?.taxRate ?? 5;
  const gross = Number(order.subtotal) - Number(order.discount || 0);
  const tax = Number(order.tax || 0);
  const half = Math.round((tax / 2) * 100) / 100;
  const taxable = Math.round((gross - tax) * 100) / 100;
  const brand = boot?.brand || { name: 'SURAS', sub: 'Parampara', legal: 'M/S Suras Kokan Agro', address: '', email: '', logo: '/logo.jpg' };

  return (
    <div className="wrap inv-wrap">
      <div className="inv-actions no-print">
        <Link className="btn btn-ghost" href={`/order/${order.order_no}`}>← Back to Order</Link>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print / Save PDF</button>
      </div>
      <div className="inv">
        <div className="inv-head">
          <div className="inv-brand">
            <img src={brand.logo || '/logo.jpg'} alt="Logo" />
            <div><b style={{ color: 'var(--primary)' }}>{brand.name} {brand.sub}</b><div className="muted" style={{ fontSize: 11 }}>{brand.legal}</div></div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h2>TAX INVOICE</h2>
            <span className={`tag-pay ${order.payment_status}`}>{order.payment_status}</span>
          </div>
        </div>
        <div className="inv-meta">
          <div><strong>Billed To</strong><br />{order.customer_name}<br />{order.address}<br />{order.city}, {order.state} {order.pincode}<br />{order.phone} · {order.email}</div>
          <div><strong>Order #</strong> {order.order_no}<br /><strong>Date:</strong> {new Date(order.created_at).toLocaleDateString('en-IN')}<br /><strong>Payment:</strong> {PAY_LABEL[order.payment_method] || order.payment}<br /><strong>Ref:</strong> {order.payment_ref || '—'}</div>
        </div>
        <table className="inv-table">
          <thead><tr><th>#</th><th>Item</th><th className="r">Qty</th><th className="r">Rate</th><th className="r">Amount</th></tr></thead>
          <tbody>
            {order.items.map((i, idx) => (
              <tr key={idx}>
                <td>{idx + 1}</td>
                <td>
                  {i.name}<br />
                  <small className="muted">
                    {i.variant_label}
                    {i.shippingCost !== undefined ? ` · ${Number(i.shippingCost) > 0 ? `Shipping ${inr(i.shippingCost)}` : 'Free shipping'}` : ''}
                    {i.packageEmail ? ` · ${i.packageEmail}` : ''}
                  </small>
                </td>
                <td className="r">{i.qty}</td>
                <td className="r">{inr(i.price)}</td>
                <td className="r">{inr(i.price * i.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="inv-foot">
          <div className="muted" style={{ fontSize: 12 }}><strong>Sold By:</strong><br />{brand.legal}<br />{brand.address}{boot?.shop?.gstin && <><br />GSTIN: {boot.shop.gstin}</>}</div>
          <div className="inv-total">
            <div className="row"><span>Subtotal</span><b>{inr(order.subtotal)}</b></div>
            {order.discount > 0 && <div className="row"><span>Discount</span><b>− {inr(order.discount)}</b></div>}
            <div className="row"><span>Taxable Value</span><b>{inr(taxable)}</b></div>
            <div className="row"><span>CGST {(rate / 2).toFixed(1)}%</span><b>{inr(half)}</b></div>
            <div className="row"><span>SGST {(rate / 2).toFixed(1)}%</span><b>{inr(tax - half)}</b></div>
            <div className="row"><span>Shipping</span><b>{order.shipping ? inr(order.shipping) : 'Free'}</b></div>
            <div className="row grand"><span>Total</span><b>{inr(order.total)}</b></div>
          </div>
        </div>
      </div>
    </div>
  );
}
