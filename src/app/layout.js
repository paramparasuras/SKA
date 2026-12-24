import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import StoreShell from '@/components/StoreShell';

export const metadata = {
  title: 'SURAS Parampara — Farm-Direct Organic Storefront',
  description: 'Authentic spices, cold-pressed oils, bilona A2 ghee and organic staples from the Konkan belt and Maharashtra.',
  icons: { icon: '/logo.jpg' }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <StoreProvider>
          <StoreShell>{children}</StoreShell>
        </StoreProvider>
      </body>
    </html>
  );
}
