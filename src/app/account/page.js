'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { inr } from '@/lib/format';

export default function AccountPage() {
  const { user, setUser, hasAdmin, setHasAdmin, showToast } = useStore();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');
  const [orders, setOrders] = useState([]);
  const [profile, setProfile] = useState({ name: '', phone: '' });

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name, phone: user.phone || '' });
      fetch('/api/orders').then(r => r.json()).then(d => setOrders(d.orders || []));
    }
  }, [user]);

  const submitAuth = async e => {
    e.preventDefault();
    setErr('');
    const endpoint = mode === 'setup' ? '/api/auth/setup-admin' : mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    const out = await res.json();
    if (!res.ok) return setErr(out.error || 'Authentication failed.');
    setUser(out.user);
    if (out.hasAdmin) setHasAdmin(true);
    setMode('login');
    showToast(`Welcome, ${out.user.name.split(' ')[0]}!`);
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setOrders([]);
    showToast('Signed out');
  };

  const saveProfile = async e => {
    e.preventDefault();
    const res = await fetch('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile)
    });
    const out = await res.json();
    if (!res.ok) return showToast(out.error, true);
    setUser(out.user);
    showToast('Profile saved');
  };

  if (!user) {
    const isSetup = mode === 'setup' && !hasAdmin;
    const isReg = mode === 'register';
    return (
      <div className="wrap" style={{ padding: '36px 0 60px' }}>
        <div className="auth-card">
          <div className="eyebrow" style={{ marginBottom: 6 }}>{isSetup ? 'First-Time Setup' : 'Account'}</div>
          <h2 style={{ color: 'var(--primary)', marginBottom: 4 }}>
            {isSetup ? 'Create Owner Account' : isReg ? 'Create Account' : 'Sign In'}
          </h2>
          <p className="muted" style={{ fontSize: 12.5 }}>
            {isSetup
              ? 'No store owner account exists yet. Create your account to get started.'
              : 'Sign in with your email and password to manage your orders and profile.'}
          </p>

          {!hasAdmin && !isSetup && (
            <div className="notice">
              <b>First-time setup:</b> No owner account exists yet.{' '}
              <button type="button" className="link" onClick={() => setMode('setup')}>Set up Account</button>
            </div>
          )}

          <form onSubmit={submitAuth} noValidate>
            {(isReg || isSetup) && (
              <div className="field" style={{ marginBottom: 10 }}>
                <label>Full Name</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} autoComplete="name" />
              </div>
            )}
            <div className="field" style={{ marginBottom: 10 }}>
              <label>Email Address</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} autoComplete="username" />
            </div>
            <div className="field" style={{ marginBottom: 10 }}>
              <label>Password{(isReg || isSetup) ? ' (min 8 chars)' : ''}</label>
              <div className="pw-wrap">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  autoComplete={isReg || isSetup ? 'new-password' : 'current-password'}
                />
                <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)}>{showPw ? 'Hide' : 'Show'}</button>
              </div>
            </div>
            {(isReg || isSetup) && (
              <div className="field" style={{ marginBottom: 10 }}>
                <label>Mobile (optional)</label>
                <input inputMode="numeric" maxLength={10} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
            )}
            {err && <div className="err" style={{ marginBottom: 8 }}>{err}</div>}
            <button type="submit" className="btn btn-primary btn-block">
              {isSetup ? 'Create Owner Account' : isReg ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <div className="auth-switch">
            {isSetup ? (
              <button type="button" className="link" onClick={() => setMode('login')}>Back to Sign In</button>
            ) : isReg ? (
              <>Already have an account? <button type="button" className="link" onClick={() => setMode('login')}>Sign In</button></>
            ) : (
              <>New here? <button type="button" className="link" onClick={() => setMode('register')}>Create Account</button></>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap" style={{ padding: '24px 0 54px' }}>
      <div className="sec-head">
        <div>
          <div className="muted" style={{ fontSize: 12 }}><Link href="/">Home</Link> / Account</div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--primary)' }}>
            Hello, {user.name.split(' ')[0]}
            <span className="role-badge">{user.role}</span>
          </h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {user.role === 'admin' && <Link className="btn btn-primary" href="/admin">Open Admin Console</Link>}
          <button type="button" className="btn btn-ghost" onClick={logout}>Sign Out</button>
        </div>
      </div>

      {user.role === 'admin' && (
        <div className="notice ok">
          Signed in as <b>Admin</b>. Manage orders, verify UPI payments, edit products, manage user roles, and customize branding in the <Link className="link" href="/admin">Admin Console</Link>.
        </div>
      )}

      <div className="cart-layout">
        <div>
          <h3 style={{ marginBottom: 12 }}>{user.role === 'admin' ? 'All Store Orders' : 'Your Orders'} ({orders.length})</h3>
          <div className="orders-list">
            {orders.length ? orders.map(o => (
              <div key={o.order_no} className="order-card">
                <div className="top">
                  <b>{o.order_no}</b>
                  <span className={`status ${o.status}`}>{o.status}</span>
                  <span className={`tag-pay ${o.payment_status}`}>{o.payment_status}</span>
                  <span>{new Date(o.created_at).toLocaleDateString('en-IN')}</span>
                </div>
                {o.items.map((i, idx) => <div key={idx} className="sum-row"><span>{i.qty} × {i.name} ({i.variant_label})</span><b>{inr(i.price * i.qty)}</b></div>)}
                <div className="sum-total" style={{ fontSize: 14 }}><span>Total</span><span>{inr(o.total)}</span></div>
                <div style={{ marginTop: 8, display: 'flex', gap: 14 }}>
                  <Link className="link" href={`/order/${o.order_no}`}>View Order</Link>
                  <Link className="link" href={`/invoice/${o.order_no}`}>GST Invoice</Link>
                </div>
              </div>
            )) : <p className="muted">No orders yet.</p>}
          </div>
        </div>
        <div className="summary">
          <h3 style={{ marginBottom: 10 }}>Profile</h3>
          <form onSubmit={saveProfile}>
            <div className="field" style={{ marginBottom: 8 }}><label>Name</label><input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} /></div>
            <div className="field" style={{ marginBottom: 8 }}><label>Mobile</label><input maxLength={10} value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} /></div>
            <div className="field" style={{ marginBottom: 12 }}><label>Email</label><input value={user.email} disabled /></div>
            <button type="submit" className="btn btn-primary btn-block">Save Profile</button>
          </form>
        </div>
      </div>
    </div>
  );
}
