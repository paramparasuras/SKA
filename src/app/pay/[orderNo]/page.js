'use client';
import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { generateQrDataUrl } from '@/lib/qr';
import { inr } from '@/lib/format';

const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank', 'Punjab National Bank', 'Bank of Baroda', 'IDFC First Bank'];
const WALLETS = ['PhonePe', 'Paytm', 'Amazon Pay', 'Mobikwik', 'Freecharge'];

export default function PayPage({ params }) {
  const { orderNo } = use(params);
  const { boot, showToast } = useStore();
  const router = useRouter();

  const [order, setOrder] = useState(null);
  const [method, setMethod] = useState('upi');
  const [qrUrl, setQrUrl] = useState('');
  const [utr, setUtr] = useState('');
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '', otp: '' });
  const [cardStep, setCardStep] = useState('form');
  const [bank, setBank] = useState(BANKS[0]);
  const [wallet, setWallet] = useState(WALLETS[0]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const upiId = boot?.shop?.upiId || 'suraskokanagro@upi';
  const rzpReady = Boolean(boot?.razorpayEnabled);

  useEffect(() => {
    fetch(`/api/orders/${encodeURIComponent(orderNo)}`, { cache: 'no-store' }).then(r => r.json()).then(d => {
      if (!d.order) return;
      if (d.order.payment === 'cod' || d.order.payment_status === 'paid' || d.order.payment_status === 'awaiting_verification') {
        router.replace(`/order/${orderNo}`);
        return;
      }
      setOrder(d.order);
    });
  }, [orderNo, router]);

  useEffect(() => {
    if (!order) return;
    const intent = 'upi://pay?' + new URLSearchParams({
      pa: upiId,
      pn: 'Suras Parampara',
      am: Number(order.total).toFixed(2),
      cu: 'INR',
      tn: `Order ${order.order_no}`,
      tr: order.order_no
    }).toString();
    setQrUrl(generateQrDataUrl(intent, 210));
  }, [order, upiId]);

  if (!order) return <div className="spin" />;

  const intentUrl = 'upi://pay?' + new URLSearchParams({
    pa: upiId, pn: 'Suras Parampara', am: Number(order.total).toFixed(2), cu: 'INR', tn: `Order ${order.order_no}`
  }).toString();

  const submitPayment = async payload => {
    setBusy(true); setErr('');
    const res = await fetch(`/api/pay/${encodeURIComponent(order.order_no)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const out = await res.json();
    setBusy(false);
    if (!res.ok) { setErr(out.error || 'Payment failed.'); showToast(out.error || 'Payment failed.', true); return; }
    showToast(payload.method === 'upi' ? 'UPI reference submitted!' : 'Payment verified!');
    router.push(`/order/${order.order_no}`);
  };

  const launchRazorpay = async () => {
    setBusy(true); setErr('');
    const res = await fetch('/api/pay/razorpay/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNo: order.order_no })
    });
    const data = await res.json();
    if (!res.ok) { setBusy(false); return setErr(data.error); }

    const loadScript = () => new Promise(resolve => {
      if (window.Razorpay) return resolve(true);
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });
    if (!(await loadScript())) { setBusy(false); return setErr('Could not load Razorpay SDK.'); }

    const rzp = new window.Razorpay({
      key: data.keyId,
      amount: data.amount,
      currency: data.currency,
      name: 'SURAS Parampara',
      description: `Order ${order.order_no}`,
      order_id: data.razorpayOrderId,
      prefill: { name: order.customer_name, email: order.email, contact: order.phone },
      theme: { color: '#E53927' },
      handler: async response => {
        const vRes = await fetch('/api/pay/razorpay/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderNo: order.order_no, ...response })
        });
        const vData = await vRes.json();
        setBusy(false);
        if (!vRes.ok) return setErr(vData.error || 'Signature verification failed.');
        showToast('Razorpay payment verified!');
        router.push(`/order/${order.order_no}`);
      }
    });
    rzp.on('payment.failed', () => { setBusy(false); setErr('Payment cancelled or failed.'); });
    rzp.open();
  };

  return (
    <div className="wrap pay-wrap">
      <div className="pay-card">
        <div className="pay-head">
          <div>
            <div className="eyebrow">SURAS Secure Payment Gateway</div>
            <h1 style={{ margin: '6px 0 2px', color: 'var(--primary)' }}>{inr(order.total)}</h1>
            <div className="muted" style={{ fontSize: 12.5 }}>Order {order.order_no} · {order.items.reduce((n, i) => n + i.qty, 0)} item(s)</div>
          </div>
          <div className="pay-lock"><span>🔒</span><span>Server Verified<br />Zero Card Storage</span></div>
        </div>

        {rzpReady && (
          <div style={{ marginTop: 16 }}>
            <button type="button" disabled={busy} className="btn btn-primary btn-block" onClick={launchRazorpay}>
              Pay {inr(order.total)} with Razorpay (Live Gateway)
            </button>
          </div>
        )}

        <div className="pay-tabs">
          {[['upi', 'UPI / QR'], ['card', 'Card'], ['netbanking', 'Netbanking'], ['wallet', 'Wallets']].map(([k, l]) => (
            <button key={k} type="button" className={`pay-tab ${method === k ? 'on' : ''}`} onClick={() => { setMethod(k); setErr(''); }}>{l}</button>
          ))}
        </div>

        {err && <div className="notice danger">{err}</div>}

        {method === 'upi' && (
          <div className="upi-grid">
            <div className="qr-box">
              {qrUrl ? <img src={qrUrl} alt="UPI QR code" width={200} height={200} /> : <div className="muted">QR unavailable</div>}
              <div className="qr-cap">Scan with any UPI app</div>
            </div>
            <div>
              <div className="field">
                <label>Pay to Merchant UPI ID</label>
                <div className="copy-row">
                  <input value={upiId} readOnly />
                  <button type="button" className="btn btn-ghost" onClick={() => { navigator.clipboard?.writeText(upiId); showToast('UPI ID copied'); }}>Copy</button>
                </div>
              </div>
              <a className="btn btn-secondary btn-block" style={{ marginTop: 10 }} href={intentUrl}>Open UPI App on Device</a>
              <form style={{ marginTop: 14 }} onSubmit={e => { e.preventDefault(); submitPayment({ method: 'upi', utr }); }}>
                <div className="field">
                  <label>12-Digit UPI Reference (UTR)</label>
                  <input inputMode="numeric" maxLength={12} placeholder="e.g. 402318765432" value={utr} onChange={e => setUtr(e.target.value)} />
                </div>
                <button type="submit" disabled={busy} className="btn btn-primary btn-block" style={{ marginTop: 10 }}>
                  {busy ? 'Submitting…' : 'Submit UPI Reference'}
                </button>
              </form>
            </div>
          </div>
        )}

        {method === 'card' && (
          <div>
            <div className="sandbox-note">
              <b>Sandbox Card Flow:</b> Server validates via Luhn check and never saves card number or CVV (only masked last 4 digits). Use test card <code>4111111111111111</code> and demo OTP <b>123456</b>.
            </div>
            {cardStep === 'form' ? (
              <form onSubmit={e => { e.preventDefault(); setCardStep('otp'); }}>
                <div className="form-grid">
                  <div className="field full"><label>Card Number</label><input inputMode="numeric" maxLength={19} placeholder="4111 1111 1111 1111" value={card.number} onChange={e => setCard({ ...card, number: e.target.value })} required /></div>
                  <div className="field"><label>Expiry (MM/YY)</label><input maxLength={5} placeholder="12/28" value={card.expiry} onChange={e => setCard({ ...card, expiry: e.target.value })} required /></div>
                  <div className="field"><label>CVV</label><input type="password" inputMode="numeric" maxLength={4} placeholder="123" value={card.cvv} onChange={e => setCard({ ...card, cvv: e.target.value })} required /></div>
                </div>
                <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 12 }}>Proceed to OTP · {inr(order.total)}</button>
              </form>
            ) : (
              <form onSubmit={e => { e.preventDefault(); submitPayment({ method: 'card', ...card }); }}>
                <div className="notice ok">Enter sandbox OTP <b>123456</b> to authorize {inr(order.total)}.</div>
                <div className="field"><label>6-Digit OTP</label><input inputMode="numeric" maxLength={6} value={card.otp} onChange={e => setCard({ ...card, otp: e.target.value })} /></div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setCardStep('form')}>Back</button>
                  <button type="submit" disabled={busy} className="btn btn-primary" style={{ flex: 1 }}>Verify &amp; Pay {inr(order.total)}</button>
                </div>
              </form>
            )}
          </div>
        )}

        {method === 'netbanking' && (
          <div>
            <div className="sandbox-note"><b>Sandbox Netbanking:</b> Simulates server callback verification. Set <code>RAZORPAY_KEY_ID</code> / <code>RAZORPAY_KEY_SECRET</code> for live bank redirects.</div>
            <div className="bank-grid">
              {BANKS.map(b => <button key={b} type="button" className={`bank-tile ${bank === b ? 'on' : ''}`} onClick={() => setBank(b)}>{b}</button>)}
            </div>
            <button type="button" disabled={busy} className="btn btn-primary btn-block" style={{ marginTop: 14 }} onClick={() => submitPayment({ method: 'netbanking', bank })}>
              Pay {inr(order.total)} via {bank}
            </button>
          </div>
        )}

        {method === 'wallet' && (
          <div>
            <div className="sandbox-note"><b>Sandbox Wallet:</b> Simulates wallet payment authorization.</div>
            <div className="bank-grid">
              {WALLETS.map(w => <button key={w} type="button" className={`bank-tile ${wallet === w ? 'on' : ''}`} onClick={() => setWallet(w)}>{w}</button>)}
            </div>
            <button type="button" disabled={busy} className="btn btn-primary btn-block" style={{ marginTop: 14 }} onClick={() => submitPayment({ method: 'wallet', wallet })}>
              Pay {inr(order.total)} via {wallet}
            </button>
          </div>
        )}

        <p className="pay-foot">Prices are re-calculated on the server. Raw card numbers, CVVs and UPI PINs are never saved.</p>
      </div>
    </div>
  );
}
