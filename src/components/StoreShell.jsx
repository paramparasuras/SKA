'use client';
import Link from 'next/link';
import Header from './Header';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import { useStore } from '@/context/StoreContext';

export default function StoreShell({ children }) {
  const { toast, boot } = useStore();
  const wa = (boot?.brand?.wa || '919076334477').replace(/\D/g, '');
  return (
    <>
      <Header />
      <main id="app">{children}</main>
      <Footer />
      <CartDrawer />
      {toast && <div className={`toast on ${toast.isErr ? 'err' : ''}`}>{toast.msg}</div>}
      <a className="wa" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
        <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20zm4.5-5.9c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.7 1-.3.2-.5.1a6.5 6.5 0 0 1-1.9-1.2 7.3 7.3 0 0 1-1.3-1.7c-.1-.2 0-.3.1-.4l.4-.5.2-.4v-.4l-.8-1.9c-.2-.5-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5 5 0 0 0 1.1 2.7 11 11 0 0 0 4.3 3.8c1.6.6 1.9.5 2.3.5a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .1-1.2z" /></svg>
      </a>
      <nav className="bottomnav">
        <Link href="/"><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" /></svg>Home</Link>
        <Link href="/shop"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1" /><rect x="13" y="4" width="7" height="7" rx="1" /><rect x="4" y="13" width="7" height="7" rx="1" /><rect x="13" y="13" width="7" height="7" rx="1" /></svg>Shop</Link>
        <Link href="/account"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.4" /><path d="M5 20c1.2-3.6 3.7-5.2 7-5.2s5.8 1.6 7 5.2" /></svg>Account</Link>
        <Link href="/cart"><svg viewBox="0 0 24 24"><path d="M4 7h16l-1.3 11.2a2 2 0 0 1-2 1.8H7.3a2 2 0 0 1-2-1.8L4 7z" /><path d="M9 7V6a3 3 0 0 1 6 0v1" /></svg>Cart</Link>
      </nav>
    </>
  );
}
