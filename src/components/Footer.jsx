'use client';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';

const DEFAULT_CATS = [
  { slug: 'ghee', name: 'Ghee' },
  { slug: 'oil', name: 'Oil' },
  { slug: 'atta', name: 'Atta' },
  { slug: 'sweetener', name: 'Natural Sweetener' },
  { slug: 'immunity', name: 'Immunity Support' },
  { slug: 'rice', name: 'Rice' },
  { slug: 'breakfast', name: 'Breakfast & Snacks' },
  { slug: 'grains', name: 'Grains & Pulses' },
  { slug: 'spices', name: 'Spices & Preserves' }
];

export default function Footer() {
  const { boot, user } = useStore();
  const brand = boot?.brand || {
    name: 'SURAS PARAMPARA',
    sub: '',
    logo: '/logo.jpg'
  };
  const cats = boot?.categories?.length ? boot.categories : DEFAULT_CATS;
  const fullTitle = `${brand.name}${brand.sub ? ` ${brand.sub}` : ''}`.toUpperCase();

  return (
    <footer className="site">
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <div className="foot-brand-row">
              <span className="brand-logo-wrap foot-logo">
                <img src={brand.logo || '/logo.jpg'} alt={fullTitle} />
              </span>
              <b>{fullTitle}</b>
            </div>
            <p>
              Traditional farm-direct organic staples, cultured A2 bilona ghee, wood-pressed oils,
              ancient-grain flours, and raw forest honey — backed by secure authentication and verified payments.
            </p>
            <div className="stores">
              <Link href="/shop"><span>Shop All</span></Link>
              <Link href={user?.role === 'admin' ? '/admin' : '/account'}>
                <span>{user ? (user.role === 'admin' ? 'Admin Console' : 'My Account') : 'Sign In / Register'}</span>
              </Link>
            </div>
          </div>

          <div>
            <h4>CATEGORIES</h4>
            {cats.map(c => (
              <Link key={c.slug} href={`/shop?category=${c.slug}`}>{c.name}</Link>
            ))}
          </div>

          <div>
            <h4>GENERAL</h4>
            <Link href="/shop">Shop all</Link>
            <Link href="/account">My account</Link>
            <Link href="/wishlist">Wishlist</Link>
            <Link href="/cart">Basket</Link>
            <Link href="/faq">FAQ</Link>
          </div>

          <div>
            <h4>STORE INFO</h4>
            <Link href="/about">About us</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/returns">Returns &amp; refunds</Link>
            <Link href="/privacy">Privacy policy</Link>
            <Link href="/terms">Terms of service</Link>
            <Link href="/account">Account Login</Link>
          </div>
        </div>

        <div className="legal">
          <span>Suras Parampara Organic Store · Made by Raj Bhosale</span>
          <span>v3.0 Secure</span>
        </div>
      </div>
    </footer>
  );
}
