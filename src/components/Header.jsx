'use client';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';
import { useStore } from '@/context/StoreContext';

const CAT_ICONS = {
  ghee: <><path d="M6 9h12l-1 9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" /><path d="M8 9c0-2 1.5-3 4-3s4 1 4 3" /></>,
  oil: <path d="M10 2h4v4l2 3v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l2-3z" />,
  atta: <><path d="M6 8h12l1 11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" /><path d="M6 8c0-2 2.7-3.5 6-3.5S18 6 18 8" /></>,
  sweetener: <><rect x="4" y="6" width="5" height="7" rx="1" /><rect x="10" y="6" width="5" height="7" rx="1" /><rect x="16" y="6" width="5" height="7" rx="1" /><path d="M3 15h19l-2 4H5z" /></>,
  immunity: <path d="M8 5h8v3l1.5 12a1.5 1.5 0 0 1-1.5 1.6H8A1.5 1.5 0 0 1 6.5 20L8 8z" />,
  rice: <><path d="M6 8h12l1 11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" /><path d="M12 11v6" /></>,
  breakfast: <><path d="M4 11h16a8 8 0 0 1-16 0z" /><path d="M8 7c0-1.5 1-2.5 2.5-2.5" /></>,
  grains: <><path d="M4 11h16a8 8 0 0 1-16 0z" /><circle cx="9" cy="14" r="1" /><circle cx="15" cy="14" r="1" /></>,
  spices: <><path d="M5 12h9a5 5 0 0 1-9 0z" /><path d="M14 6l5 12" /></>
};

export default function Header() {
  const { boot, user, count, wish, setCartOpen } = useStore();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const handleSearch = e => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  const brand = boot?.brand || {
    name: 'SURAS',
    sub: 'Parampara',
    logo: '/logo.jpg',
    announcement: 'ATTA AANDOLAN IS LIVE! 12% off all attas with code KHAPLI12 · Pure Konkan & Maharashtra staples!'
  };
  const cats = boot?.categories || [];

  return (
    <>
      <header className="site">
        <div className="wrap">
          <div className="nav">
            <div className="nav-left">
              <button type="button" className="icon-btn" id="menuBtn" onClick={() => setMenuOpen(true)} aria-label="Open menu">
                <svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
              </button>
              <nav className="nav-links" aria-label="Categories">
                {cats.slice(0, 6).map(c => (
                  <Link
                    key={c.slug}
                    href={`/shop?category=${c.slug}`}
                    className={pathname === '/shop' ? '' : ''}
                  >
                    {c.name}
                  </Link>
                ))}
                {user?.role === 'admin' && (
                  <Link href="/admin" className="admin-link">Admin</Link>
                )}
              </nav>
            </div>

            <Link className="brand" href="/" aria-label="Store Home">
              <span className="brand-logo-wrap">
                <img src={brand.logo || '/logo.jpg'} alt={brand.name} />
              </span>
              <span className="brand-txt">
                <b className="brand-name">{brand.name}</b>
                <span className="brand-sub">{brand.sub}</span>
              </span>
            </Link>

            <div className="nav-tools">
              <Link className="icon-btn" href="/account" aria-label="Account" title={user ? `${user.name} (${user.role})` : 'Sign In'}>
                <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.4" /><path d="M5 20c1.2-3.6 3.7-5.2 7-5.2s5.8 1.6 7 5.2" /></svg>
              </Link>
              <Link className="icon-btn" href="/wishlist" aria-label="Wishlist" title="Wishlist">
                <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-9.3A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 7 2.7C19 15.6 12 20 12 20z" /></svg>
                {wish.length > 0 && <i className="count">{wish.length}</i>}
              </Link>
              <button type="button" className="icon-btn" onClick={() => setCartOpen(true)} aria-label="Open cart" title="Cart">
                <svg viewBox="0 0 24 24"><path d="M4 7h16l-1.3 11.2a2 2 0 0 1-2 1.8H7.3a2 2 0 0 1-2-1.8L4 7z" /><path d="M9 7V6a3 3 0 0 1 6 0v1" /></svg>
                {count > 0 && <i className="count">{count}</i>}
              </button>
            </div>
          </div>

          <div className="searchbar">
            <form className="search-form" onSubmit={handleSearch} role="search">
              <button type="submit" aria-label="Search">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
              </button>
              <input
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search for Khapli Atta, Bilona Ghee, Honey…"
                aria-label="Search products"
              />
            </form>
          </div>
        </div>
      </header>

      <aside className={`drawer ${menuOpen ? 'on' : ''}`} aria-label="Menu">
        <div className="drawer-head">
          <strong>Browse Categories</strong>
          <button type="button" className="close-x" onClick={() => setMenuOpen(false)} aria-label="Close">&times;</button>
        </div>
        <div className="appbanner">
          <div>
            <b>Farm-Direct Pantry</b>
            <span>Pure Konkan Staples · Use KHAPLI12</span>
          </div>
        </div>
        <div className="catgrid" onClick={() => setMenuOpen(false)}>
          {cats.map(c => (
            <Link key={c.slug} href={`/shop?category=${c.slug}`}>
              <svg viewBox="0 0 24 24">{CAT_ICONS[c.slug] || CAT_ICONS.atta}</svg>
              <span>{c.name}</span>
            </Link>
          ))}
        </div>
        <div className="drawer-list" onClick={() => setMenuOpen(false)}>
          <Link href="/shop">Shop all products</Link>
          <Link href="/shop?sort=newest">New launches</Link>
          <Link href="/faq">FAQ &amp; Lab testing</Link>
          {user?.role === 'admin' && (
            <Link href="/admin" className="gold">
              Admin Panel <small>Manage products, images, ingredients &amp; orders</small>
            </Link>
          )}
        </div>
        <div className="drawer-foot" onClick={() => setMenuOpen(false)}>
          <Link href="/account">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="8" r="3.4" /><path d="M5 20c1.2-3.6 3.7-5.2 7-5.2s5.8 1.6 7 5.2" /></svg>
            <span>{user ? user.name : 'Account / Sign In'}</span>
          </Link>
        </div>
      </aside>
      {menuOpen && <div className="overlay on" onClick={() => setMenuOpen(false)} />}
    </>
  );
}
