'use client';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { useStore } from '@/context/StoreContext';
import { inr } from '@/lib/format';

const EMPTY_DRAFT = {
  id: null,
  name: '',
  tagline: '',
  category: 'spices',
  badge: 'New Launch',
  concerns: [],
  description: '',
  ingredients: '',
  storage: '',
  usage: '',
  notesText: '',
  packageEmail: '',
  shippingCost: 0,
  deliveryDays: '2–4 business days',
  image: null,
  variants: [{ label: '500 g', price: 399, mrp: 499, stock: 50 }]
};

const CATS = ['ghee', 'oil', 'atta', 'sweetener', 'immunity', 'rice', 'breakfast', 'grains', 'spices'];
const CONCERNS = [
  ['low-gi', 'Low GI'],
  ['digestive', 'Digestive Support'],
  ['immunity', 'Immunity Support'],
  ['wellness', 'Overall Wellness']
];

export default function AdminPage() {
  const { user, refreshBoot, showToast } = useStore();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('overview');
  const [denied, setDenied] = useState(false);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [prodQuery, setProdQuery] = useState('');
  const [settings, setSettings] = useState(null);
  const [couponDraft, setCouponDraft] = useState({ originalCode: null, code: '', type: 'pct', value: 10, minSubtotal: 0, active: true });

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/overview', { cache: 'no-store' });
    if (res.status === 403 || res.status === 401) { setDenied(true); return; }
    const out = await res.json();
    setDenied(false);
    setData(out);
    setSettings({ brand: out.brand, theme: out.theme, shop: out.shop });
  }, []);

  useEffect(() => { load(); }, [load, user]);

  if (denied || (user && user.role !== 'admin')) {
    return (
      <div className="wrap" style={{ padding: '48px 0' }}>
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <img src="/logo.jpg" alt="Logo" style={{ width: 60, height: 60, borderRadius: '50%', margin: '0 auto 12px' }} />
          <h2 style={{ color: 'var(--primary)' }}>Admin Access Required</h2>
          <p className="muted" style={{ margin: '10px 0 18px' }}>
            This route is protected on the server (<code>403 Forbidden</code>). Sign in through the normal user login page with an account that has the <b>admin</b> role.
          </p>
          <Link className="btn btn-primary" href="/account">Go to Sign In</Link>
        </div>
      </div>
    );
  }

  if (!data) return <div className="spin" />;

  const startNew = () => setDraft({ ...EMPTY_DRAFT, variants: [{ label: '500 g', price: 399, mrp: 499, stock: 50 }] });
  const startEdit = p => setDraft({
    id: p.id,
    name: p.name || '',
    tagline: p.tagline || '',
    category: p.category || 'spices',
    badge: p.badge || '',
    concerns: Array.isArray(p.concerns) ? [...p.concerns] : [],
    description: p.description || '',
    ingredients: p.ingredients || '',
    storage: p.storage || '',
    usage: p.usage || '',
    notesText: Array.isArray(p.notes) ? p.notes.join('\n') : '',
    packageEmail: p.packageEmail || '',
    shippingCost: Number(p.shippingCost) || 0,
    deliveryDays: p.deliveryDays || '2–4 business days',
    image: p.image || null,
    variants: (p.variants || []).map(v => ({ ...v }))
  });

  const handleImageUpload = file => {
    if (!file || !/^image\//.test(file.type)) return showToast('Please choose a valid image file.', true);
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 800 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        setDraft(prev => ({ ...prev, image: canvas.toDataURL('image/jpeg', 0.84) }));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  };

  const toggleConcern = slug => {
    setDraft(prev => ({
      ...prev,
      concerns: prev.concerns.includes(slug)
        ? prev.concerns.filter(c => c !== slug)
        : [...prev.concerns, slug]
    }));
  };

  const updateVariant = (idx, field, value) => {
    setDraft(prev => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, [field]: value } : v))
    }));
  };

  const addVariant = () => {
    setDraft(prev => ({
      ...prev,
      variants: [...prev.variants, { id: Date.now(), label: '1 kg', price: 0, mrp: 0, stock: 25 }]
    }));
  };

  const removeVariant = idx => {
    if (draft.variants.length <= 1) return showToast('Keep at least one pack size.', true);
    setDraft(prev => ({ ...prev, variants: prev.variants.filter((_, i) => i !== idx) }));
  };

  const saveProduct = async e => {
    e.preventDefault();
    if (!draft.name.trim()) return showToast('Product name is required.', true);
    setSaving(true);
    const payload = {
      id: draft.id,
      name: draft.name,
      tagline: draft.tagline,
      category: draft.category,
      badge: draft.badge || null,
      concerns: draft.concerns,
      description: draft.description,
      ingredients: draft.ingredients,
      storage: draft.storage,
      usage: draft.usage,
      notes: draft.notesText.split('\n').map(s => s.trim()).filter(Boolean),
      packageEmail: draft.packageEmail,
      shippingCost: Number(draft.shippingCost) || 0,
      deliveryDays: draft.deliveryDays,
      image: draft.image,
      variants: draft.variants
    };
    const method = draft.id ? 'PATCH' : 'POST';
    const res = await fetch('/api/admin/products', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const out = await res.json();
    setSaving(false);
    if (!res.ok) return showToast(out.error || 'Could not save product.', true);
    showToast(draft.id ? 'Product updated!' : 'Product added!');
    setDraft(null);
    await load();
    refreshBoot();
  };

  const deleteProduct = async p => {
    if (!confirm(`Delete "${p.name}" from the store?`)) return;
    const res = await fetch(`/api/admin/products?id=${p.id}`, { method: 'DELETE' });
    if (!res.ok) return showToast('Could not delete product.', true);
    showToast('Product deleted');
    if (draft?.id === p.id) setDraft(null);
    load();
    refreshBoot();
  };

  const patchOrder = async (orderNo, payload) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNo, ...payload })
    });
    if (res.ok) { showToast('Order updated'); load(); }
  };

  const toggleRole = async u => {
    const nextRole = u.role === 'admin' ? 'customer' : 'admin';
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: u.id, role: nextRole })
    });
    const out = await res.json();
    if (!res.ok) return showToast(out.error, true);
    showToast(`${u.email} → ${nextRole}`);
    load();
  };

  const saveSettings = async () => {
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    if (!res.ok) return showToast('Failed to save settings', true);
    showToast('Settings & theme saved!');
    await refreshBoot();
    load();
  };

  const saveCoupon = async e => {
    e.preventDefault();
    const method = couponDraft.originalCode ? 'PATCH' : 'POST';
    const res = await fetch('/api/admin/coupons', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(couponDraft)
    });
    const out = await res.json();
    if (!res.ok) return showToast(out.error || 'Could not save coupon.', true);
    showToast(couponDraft.originalCode ? `Updated ${out.coupon.code}` : `Created ${out.coupon.code}`);
    setCouponDraft({ originalCode: null, code: '', type: 'pct', value: 10, minSubtotal: 0, active: true });
    await load();
    refreshBoot();
  };

  const toggleCouponActive = async c => {
    const res = await fetch('/api/admin/coupons', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalCode: c.code, active: c.active === false })
    });
    if (!res.ok) return showToast('Could not update coupon.', true);
    showToast(`${c.code} ${c.active === false ? 'enabled' : 'disabled'}`);
    await load();
    refreshBoot();
  };

  const deleteCoupon = async c => {
    if (!confirm(`Delete coupon "${c.code}"?`)) return;
    const res = await fetch(`/api/admin/coupons?code=${encodeURIComponent(c.code)}`, { method: 'DELETE' });
    if (!res.ok) return showToast('Could not delete coupon.', true);
    showToast(`Deleted ${c.code}`);
    if (couponDraft.originalCode === c.code) {
      setCouponDraft({ originalCode: null, code: '', type: 'pct', value: 10, minSubtotal: 0, active: true });
    }
    await load();
    refreshBoot();
  };

  const sales = data.orders.filter(o => o.status !== 'cancelled').reduce((n, o) => n + Number(o.total || 0), 0);
  const pendingUpi = data.orders.filter(o => o.payment_status === 'awaiting_verification').length;
  const filteredProds = data.products.filter(p =>
    !prodQuery.trim() || `${p.name} ${p.categoryName} ${p.tagline}`.toLowerCase().includes(prodQuery.trim().toLowerCase())
  );

  return (
    <div id="adm" style={{ position: 'static', minHeight: '80vh' }}>
      <div className="adm-shell">
        <aside className="adm-side">
          <div className="who">
            <img src={data.brand.logo || '/logo.jpg'} alt="Logo" />
            <div><b>{data.brand.name}</b><span>Server Admin</span></div>
          </div>
          <nav className="adm-nav">
            {[['overview', 'Overview'], ['orders', 'Orders'], ['products', 'Products'], ['coupons', 'Coupons'], ['users', 'Users & Roles'], ['settings', 'Branding & Settings']].map(([k, l]) => (
              <button key={k} type="button" className="tab" aria-pressed={tab === k} onClick={() => { setTab(k); setDraft(null); }}>{l}</button>
            ))}
          </nav>
          <div className="adm-side-foot">
            <Link className="btn" href="/">View Store ↗</Link>
          </div>
        </aside>

        <main>
          <header className="adm-topbar">
            <div><h1>Admin Console</h1><div className="muted" style={{ fontSize: 11.5 }}>Server-verified role: admin ({user?.email})</div></div>
            <Link className="btn" href="/account">My Account</Link>
          </header>

          <div className="wrapx">
            {tab === 'overview' && (
              <>
                <div className="stats">
                  <div className="stat"><span>Total Sales</span><b>{inr(sales)}</b><em>{data.orders.length} orders</em></div>
                  <div className="stat"><span>UPI Verification</span><b>{pendingUpi}</b><em>awaiting check</em></div>
                  <div className="stat"><span>Products</span><b>{data.products.length}</b><em>individual shipping &amp; copy</em></div>
                  <div className="stat"><span>Coupons</span><b>{(data.coupons || []).filter(c => c.active !== false).length}</b><em>{(data.coupons || []).length} total</em></div>
                  <div className="stat"><span>Users</span><b>{data.users.length}</b><em>{data.users.filter(u => u.role === 'admin').length} admin(s)</em></div>
                </div>
                <div className="card">
                  <h3>Latest Orders</h3>
                  <div className="scroll"><table>
                    <thead><tr><th>Order</th><th>Customer</th><th>Payment</th><th>Total</th><th>Status</th></tr></thead>
                    <tbody>
                      {data.orders.slice(0, 6).map(o => (
                        <tr key={o.order_no}><td><b>{o.order_no}</b></td><td>{o.customer_name}</td><td>{o.payment_method} ({o.payment_status})</td><td>{inr(o.total)}</td><td>{o.status}</td></tr>
                      ))}
                    </tbody>
                  </table></div>
                </div>
              </>
            )}

            {tab === 'orders' && (
              <div className="card"><div className="scroll"><table>
                <thead><tr><th>Order</th><th>Customer</th><th>Items &amp; Pkg Email</th><th>Total</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {data.orders.map(o => (
                    <tr key={o.order_no}>
                      <td><b>{o.order_no}</b></td>
                      <td>{o.customer_name}<br /><small className="muted">{o.phone}</small></td>
                      <td>{o.items.map((i, idx) => (
                        <div key={idx}>
                          {i.qty} × {i.name} ({i.variant_label})
                          <br /><small className="muted">Ship: {Number(i.shippingCost) > 0 ? inr(i.shippingCost) : 'Free'}{i.packageEmail ? ` · ${i.packageEmail}` : ''}</small>
                        </div>
                      ))}</td>
                      <td><b>{inr(o.total)}</b><br /><small className="muted">Ship: {inr(o.shipping)}</small></td>
                      <td>{o.payment_method}<br /><small className="muted">{o.payment_status}{o.payment_utr ? ` · UTR ${o.payment_utr}` : ''}</small></td>
                      <td>{o.status}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {o.payment_status === 'awaiting_verification' && (
                          <>
                            <button type="button" className="btn sm primary" onClick={() => patchOrder(o.order_no, { confirmPaid: true })}>Confirm Paid</button>{' '}
                            <button type="button" className="btn sm danger" onClick={() => patchOrder(o.order_no, { rejectPayment: true })}>Reject</button>{' '}
                          </>
                        )}
                        {o.status === 'pending' && <button type="button" className="btn sm" onClick={() => patchOrder(o.order_no, { status: 'packed' })}>Pack</button>}{' '}
                        {o.status === 'packed' && <button type="button" className="btn sm" onClick={() => patchOrder(o.order_no, { status: 'shipped' })}>Ship</button>}{' '}
                        {o.status === 'shipped' && <button type="button" className="btn sm" onClick={() => patchOrder(o.order_no, { status: 'delivered' })}>Deliver</button>}{' '}
                        {o.status !== 'cancelled' && o.status !== 'delivered' && <button type="button" className="btn sm danger" onClick={() => patchOrder(o.order_no, { status: 'cancelled' })}>Cancel</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div></div>
            )}

            {tab === 'products' && !draft && (
              <>
                <div className="bar">
                  <input className="grow" placeholder="Search products…" value={prodQuery} onChange={e => setProdQuery(e.target.value)} style={{ marginTop: 0 }} />
                  <button type="button" className="btn primary" onClick={startNew}>+ Add New Product</button>
                </div>
                <div className="card"><div className="scroll"><table>
                  <thead><tr><th>Image</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Shipping (Item)</th><th>Package Email</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredProds.map(p => (
                      <tr key={p.id}>
                        <td>
                          {p.image
                            ? <img className="thumb" src={p.image} alt={p.name} />
                            : <div className="thumb">No Img</div>}
                        </td>
                        <td><b>{p.name}</b><br /><small className="muted">{p.variants?.length || 1} pack size(s)</small></td>
                        <td>{p.categoryName}</td>
                        <td>{inr(p.price)}</td>
                        <td>{p.stock}</td>
                        <td>{Number(p.shippingCost) > 0 ? inr(p.shippingCost) : 'Free'}<br /><small className="muted">{p.deliveryDays || '2–4 days'}</small></td>
                        <td><small>{p.packageEmail || '—'}</small></td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <button type="button" className="btn sm" onClick={() => startEdit(p)}>Edit</button>{' '}
                          <button type="button" className="btn sm danger" onClick={() => deleteProduct(p)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table></div></div>
              </>
            )}

            {tab === 'products' && draft && (
              <form onSubmit={saveProduct}>
                <div className="bar">
                  <button type="button" className="btn" onClick={() => setDraft(null)}>← Back to Products</button>
                  <div className="grow" />
                  {draft.id && <button type="button" className="btn danger" onClick={() => deleteProduct(draft)}>Delete Product</button>}
                  <button type="submit" disabled={saving} className="btn primary">{saving ? 'Saving…' : draft.id ? 'Save Changes' : 'Create Product'}</button>
                </div>

                <div className="cols">
                  {/* Left column: Image + Badge + Per-Product Package & Shipping */}
                  <div>
                    <div className="card" style={{ marginTop: 0 }}>
                      <h3>Product Image</h3>
                      <div className="imgbox">
                        {draft.image ? <img src={draft.image} alt="Preview" /> : <span className="muted">No image uploaded</span>}
                      </div>
                      <label>Upload Photo (JPG/PNG/WebP)
                        <input type="file" accept="image/*" onChange={e => handleImageUpload(e.target.files?.[0])} />
                      </label>
                      <label>Or Image URL (https:// or /path)
                        <input placeholder="https://..." value={draft.image && !draft.image.startsWith('data:') ? draft.image : ''} onChange={e => setDraft({ ...draft, image: e.target.value || null })} />
                      </label>
                      {draft.image && (
                        <button type="button" className="btn sm danger" onClick={() => setDraft({ ...draft, image: null })}>Remove Image</button>
                      )}
                    </div>

                    <div className="card">
                      <h3>Package &amp; Delivery (This Product Only)</h3>
                      <label>Package / Support Email
                        <input type="email" placeholder="support@yourdomain.com" value={draft.packageEmail} onChange={e => setDraft({ ...draft, packageEmail: e.target.value })} />
                      </label>
                      <div className="row2">
                        <label>Delivery / Shipping Cost (₹)
                          <input type="number" min={0} value={draft.shippingCost} onChange={e => setDraft({ ...draft, shippingCost: e.target.value })} />
                        </label>
                        <label>Delivery Time
                          <input placeholder="2–4 business days" value={draft.deliveryDays} onChange={e => setDraft({ ...draft, deliveryDays: e.target.value })} />
                        </label>
                      </div>
                      <p className="muted" style={{ fontSize: 11.5, margin: 0 }}>Set shipping to <b>0</b> for Free Delivery on this product. Calculated individually per product at checkout.</p>
                    </div>
                  </div>

                  {/* Right column: Details + Ingredients + Storage + Usage + Why It Stands Out + Variants */}
                  <div>
                    <div className="card" style={{ marginTop: 0 }}>
                      <h3>Basic Details</h3>
                      <label>Product Name *<input required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
                      <label>Short Tagline<input placeholder="Bilona-made | Glyphosate-free" value={draft.tagline} onChange={e => setDraft({ ...draft, tagline: e.target.value })} /></label>
                      <div className="row2">
                        <label>Category
                          <select value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}>
                            {CATS.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </label>
                        <label>Badge
                          <select value={draft.badge} onChange={e => setDraft({ ...draft, badge: e.target.value })}>
                            {['', 'Trending', 'New Launch', 'Sale', 'Best Seller', 'Winter Special'].map(b => (
                              <option key={b} value={b}>{b || 'None'}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <label>Description<textarea rows={3} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /></label>
                      <div style={{ marginTop: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#62605b', display: 'block', marginBottom: 6 }}>Concerns / Tags</span>
                        <div className="chips" style={{ marginBottom: 0 }}>
                          {CONCERNS.map(([slug, label]) => (
                            <button
                              key={slug}
                              type="button"
                              className={`chip ${draft.concerns.includes(slug) ? 'on' : ''}`}
                              onClick={() => toggleConcern(slug)}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="card">
                      <h3>Product Information (Shown on Product Page)</h3>
                      <label>Ingredients
                        <textarea rows={2} placeholder="100% A2 Gir cow milk fat, cultured curd…" value={draft.ingredients} onChange={e => setDraft({ ...draft, ingredients: e.target.value })} />
                      </label>
                      <label>Storage Instructions
                        <textarea rows={2} placeholder="Store in a cool, dry place. Use a dry spoon only." value={draft.storage} onChange={e => setDraft({ ...draft, storage: e.target.value })} />
                      </label>
                      <label>How to Use
                        <textarea rows={2} placeholder="Add a spoon to hot rotis, dal, or warm milk." value={draft.usage} onChange={e => setDraft({ ...draft, usage: e.target.value })} />
                      </label>
                      <label>Why It Stands Out (one bullet point per line)
                        <textarea rows={4} placeholder={"Single-herd Gir cows\nChurned using traditional wooden bilona\nLab-tested for purity"} value={draft.notesText} onChange={e => setDraft({ ...draft, notesText: e.target.value })} />
                      </label>
                    </div>

                    <div className="card">
                      <h3>Pack Sizes, Pricing &amp; Stock</h3>
                      {draft.variants.map((v, i) => (
                        <div key={v.id || i} className="varrow">
                          <label>Size Label<input value={v.label} onChange={e => updateVariant(i, 'label', e.target.value)} /></label>
                          <label>Price ₹<input type="number" min={0} value={v.price} onChange={e => updateVariant(i, 'price', e.target.value)} /></label>
                          <label>MRP ₹<input type="number" min={0} value={v.mrp} onChange={e => updateVariant(i, 'mrp', e.target.value)} /></label>
                          <label>Stock<input type="number" min={0} value={v.stock} onChange={e => updateVariant(i, 'stock', e.target.value)} /></label>
                          <button type="button" className="btn danger sm" onClick={() => removeVariant(i)}>×</button>
                        </div>
                      ))}
                      <button type="button" className="btn sm" onClick={addVariant}>+ Add Pack Size</button>
                    </div>
                  </div>
                </div>
              </form>
            )}

            {tab === 'coupons' && (
              <div className="cols wide">
                <form className="card" style={{ marginTop: 0 }} onSubmit={saveCoupon}>
                  <h3>{couponDraft.originalCode ? `Edit Coupon: ${couponDraft.originalCode}` : 'Add New Coupon'}</h3>
                  <label>Coupon Code *
                    <input
                      required
                      placeholder="e.g. FESTIVE15"
                      value={couponDraft.code}
                      onChange={e => setCouponDraft({ ...couponDraft, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })}
                    />
                  </label>
                  <div className="row2">
                    <label>Discount Type
                      <select value={couponDraft.type} onChange={e => setCouponDraft({ ...couponDraft, type: e.target.value })}>
                        <option value="pct">Percentage (% Off)</option>
                        <option value="flat">Flat Amount (₹ Off)</option>
                      </select>
                    </label>
                    <label>{couponDraft.type === 'pct' ? 'Percent Off (%)' : 'Flat Off (₹)'}
                      <input
                        type="number"
                        min={1}
                        max={couponDraft.type === 'pct' ? 100 : undefined}
                        required
                        value={couponDraft.value}
                        onChange={e => setCouponDraft({ ...couponDraft, value: e.target.value })}
                      />
                    </label>
                  </div>
                  <label>Minimum Order Subtotal (₹)
                    <input
                      type="number"
                      min={0}
                      value={couponDraft.minSubtotal}
                      onChange={e => setCouponDraft({ ...couponDraft, minSubtotal: e.target.value })}
                    />
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      style={{ width: 16, height: 16, marginTop: 0 }}
                      checked={couponDraft.active !== false}
                      onChange={e => setCouponDraft({ ...couponDraft, active: e.target.checked })}
                    />
                    Active (customers can apply this coupon)
                  </label>
                  <div className="bar" style={{ marginTop: 12, marginBottom: 0 }}>
                    <button type="submit" className="btn primary">{couponDraft.originalCode ? 'Update Coupon' : '+ Create Coupon'}</button>
                    {couponDraft.originalCode && (
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setCouponDraft({ originalCode: null, code: '', type: 'pct', value: 10, minSubtotal: 0, active: true })}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="card" style={{ marginTop: 0 }}>
                  <h3>All Coupons ({(data.coupons || []).length})</h3>
                  <div className="scroll"><table>
                    <thead><tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {(data.coupons || []).length ? (data.coupons || []).map(c => (
                        <tr key={c.code}>
                          <td><b>{c.code}</b></td>
                          <td>{c.type === 'pct' ? `${c.value}% OFF` : `${inr(c.value)} OFF`}</td>
                          <td>{c.minSubtotal > 0 ? `${inr(c.minSubtotal)}+` : 'No minimum'}</td>
                          <td>
                            <span className={`tag-pay ${c.active === false ? 'cancelled' : 'paid'}`}>
                              {c.active === false ? 'Disabled' : 'Active'}
                            </span>
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              className="btn sm"
                              onClick={() => setCouponDraft({
                                originalCode: c.code,
                                code: c.code,
                                type: c.type,
                                value: c.value,
                                minSubtotal: c.minSubtotal || 0,
                                active: c.active !== false
                              })}
                            >
                              Edit
                            </button>{' '}
                            <button type="button" className="btn sm" onClick={() => toggleCouponActive(c)}>
                              {c.active === false ? 'Enable' : 'Disable'}
                            </button>{' '}
                            <button type="button" className="btn sm danger" onClick={() => deleteCoupon(c)}>Delete</button>
                          </td>
                        </tr>
                      )) : (
                        <tr><td colSpan={5} className="muted">No coupons yet. Create one using the form.</td></tr>
                      )}
                    </tbody>
                  </table></div>
                </div>
              </div>
            )}

            {tab === 'users' && (
              <div className="card"><div className="scroll"><table>
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Action</th></tr></thead>
                <tbody>
                  {data.users.map(u => (
                    <tr key={u.id}>
                      <td><b>{u.name}</b></td><td>{u.email}</td><td><span className="role-badge">{u.role}</span></td>
                      <td>{u.id === user?.id ? 'Current Admin' : <button type="button" className="btn sm" onClick={() => toggleRole(u)}>{u.role === 'admin' ? 'Set Customer' : 'Make Admin'}</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div></div>
            )}

            {tab === 'settings' && settings && (
              <div className="cols wide">
                <div className="card">
                  <h3>Brand &amp; Theme</h3>
                  <label>Brand Name<input value={settings.brand.name} onChange={e => setSettings({ ...settings, brand: { ...settings.brand, name: e.target.value } })} /></label>
                  <label>Subtitle<input value={settings.brand.sub} onChange={e => setSettings({ ...settings, brand: { ...settings.brand, sub: e.target.value } })} /></label>
                  <label>Announcement<input value={settings.brand.announcement} onChange={e => setSettings({ ...settings, brand: { ...settings.brand, announcement: e.target.value } })} /></label>
                  <div className="row2">
                    <label>Primary (Red)<input type="color" value={settings.theme.primary} onChange={e => setSettings({ ...settings, theme: { ...settings.theme, primary: e.target.value } })} /></label>
                    <label>Accent (Yellow)<input type="color" value={settings.theme.accent} onChange={e => setSettings({ ...settings, theme: { ...settings.theme, accent: e.target.value } })} /></label>
                  </div>
                </div>
                <div className="card">
                  <h3>Tax &amp; Payment Settings</h3>
                  <p className="muted" style={{ fontSize: 12 }}>Shipping cost and package email are configured <b>per individual product</b> under Products → Edit.</p>
                  <label>GST %<input type="number" value={settings.shop.taxRate} onChange={e => setSettings({ ...settings, shop: { ...settings.shop, taxRate: e.target.value } })} /></label>
                  <label>Merchant UPI ID<input value={settings.shop.upiId} onChange={e => setSettings({ ...settings, shop: { ...settings.shop, upiId: e.target.value } })} /></label>
                  <label>GSTIN<input value={settings.shop.gstin} onChange={e => setSettings({ ...settings, shop: { ...settings.shop, gstin: e.target.value } })} /></label>
                  <button type="button" className="btn primary" onClick={saveSettings}>Save Store Settings</button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
