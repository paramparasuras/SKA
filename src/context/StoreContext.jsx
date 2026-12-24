'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const StoreContext = createContext(null);
const LS_CART = 'suras_next_cart_v1';
const LS_WISH = 'suras_next_wish_v1';

export function StoreProvider({ children }) {
  const [boot, setBoot] = useState(null);
  const [user, setUser] = useState(null);
  const [hasAdmin, setHasAdmin] = useState(false);
  const [cart, setCart] = useState({});
  const [wish, setWish] = useState([]);
  const [coupon, setCoupon] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, isErr = false) => {
    setToast({ msg, isErr, id: Date.now() });
    setTimeout(() => setToast(prev => (prev?.msg === msg ? null : prev)), 2800);
  }, []);

  const refreshAuth = useCallback(async () => {
    const res = await fetch('/api/auth/me', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user || null);
      setHasAdmin(Boolean(data.hasAdmin));
    }
  }, []);

  const refreshBoot = useCallback(async () => {
    const res = await fetch('/api/bootstrap', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setBoot(data);
      setHasAdmin(Boolean(data.hasAdmin));
      if (data.theme && typeof document !== 'undefined') {
        const r = document.documentElement.style;
        r.setProperty('--primary', data.theme.primary);
        r.setProperty('--green', data.theme.primary);
        r.setProperty('--accent', data.theme.accent);
        r.setProperty('--gold', data.theme.accent);
        r.setProperty('--orange', data.theme.accent);
        if (data.theme.terra) r.setProperty('--terra', data.theme.terra);
        r.setProperty('--ink', data.theme.ink);
        r.setProperty('--bg', data.theme.cream);
        r.setProperty('--cream', data.theme.cream);
      }
    }
  }, []);

  useEffect(() => {
    try { setCart(JSON.parse(localStorage.getItem(LS_CART) || '{}')); } catch {}
    try { setWish(JSON.parse(localStorage.getItem(LS_WISH) || '[]')); } catch {}
    refreshBoot();
    refreshAuth();
  }, [refreshBoot, refreshAuth]);

  const persistCart = next => {
    setCart(next);
    try { localStorage.setItem(LS_CART, JSON.stringify(next)); } catch {}
  };

  const addToCart = (product, variantId, qty = 1, openDrawer = true) => {
    const v = (product.variants || []).find(x => String(x.id) === String(variantId)) || product.variants?.[0];
    if (!v || v.stock <= 0) return showToast('This option is sold out.', true);
    const key = String(v.id);
    const existing = cart[key] || {
      variantId: v.id, productId: product.id, slug: product.slug,
      name: product.name, label: v.label, price: Number(v.price),
      mrp: Number(v.mrp), category: product.category, qty: 0,
      shippingCost: Math.max(0, Number(product.shippingCost) || 0),
      deliveryDays: product.deliveryDays || '2–4 business days',
      packageEmail: product.packageEmail || ''
    };
    const nextQty = Math.min(20, Math.min(v.stock, existing.qty + qty));
    persistCart({
      ...cart,
      [key]: {
        ...existing,
        qty: nextQty,
        price: Number(v.price),
        mrp: Number(v.mrp),
        label: v.label,
        shippingCost: Math.max(0, Number(product.shippingCost) || 0),
        deliveryDays: product.deliveryDays || '2–4 business days',
        packageEmail: product.packageEmail || ''
      }
    });
    showToast(`${product.name} added to basket`);
    if (openDrawer) setCartOpen(true);
  };

  const setQty = (variantId, qty) => {
    const key = String(variantId);
    const next = { ...cart };
    if (qty <= 0) delete next[key];
    else if (next[key]) next[key] = { ...next[key], qty: Math.min(20, qty) };
    persistCart(next);
  };

  const clearCart = () => {
    persistCart({});
    setCoupon(null);
  };

  const toggleWish = productId => {
    const next = wish.includes(productId) ? wish.filter(id => id !== productId) : [...wish, productId];
    setWish(next);
    try { localStorage.setItem(LS_WISH, JSON.stringify(next)); } catch {}
    showToast(next.includes(productId) ? 'Saved to wishlist' : 'Removed from wishlist');
  };

  const lines = Object.values(cart).filter(l => l && l.qty > 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const discount = coupon
    ? (coupon.type === 'pct' ? Math.round(subtotal * coupon.value / 100) : Math.min(coupon.value, subtotal))
    : 0;
  const taxRate = boot?.shop?.taxRate ?? 5;
  /* Per-product shipping calculation (each product carries its own shippingCost) */
  const shipping = lines.reduce((n, l) => n + Math.max(0, Number(l.shippingCost) || 0), 0);
  const tax = Math.round(((subtotal - discount) * taxRate) / (100 + taxRate));
  const total = Math.max(0, subtotal - discount + shipping);

  return (
    <StoreContext.Provider value={{
      boot, user, setUser, hasAdmin, setHasAdmin,
      refreshBoot, refreshAuth,
      cart, lines, count, subtotal, discount, shipping, tax, taxRate, total,
      coupon, setCoupon, addToCart, setQty, clearCart,
      cartOpen, setCartOpen,
      wish, toggleWish,
      toast, showToast
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
