import React from 'react';
import { Inter, Source_Serif_4 } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import './globals.css';
import { StoreProvider } from '@/lib/context';
import { Footer } from '@/components/Footer';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-source-serif',
  display: 'swap',
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${sourceSerif.variable}`}>
      <body className="font-sans antialiased bg-[#f2f3f5] text-[#23272e]">
        <StoreProvider>
          <div className="animate-page-fade min-h-screen flex flex-col">
            <div className="flex-1 flex flex-col">{children}</div>
            <Footer />
          </div>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3200,
              className: 'animate-toast-in',
              style: {
                borderRadius: '3px',
                border: '1px solid #c5cbd5',
                borderLeft: '4px solid #e0a82e',
                background: '#ffffff',
                color: '#23272e',
                fontSize: '13px',
                fontWeight: 500,
                boxShadow: '0 6px 18px rgba(35, 39, 46, 0.1)',
              },
            }}
          />
        </StoreProvider>
      </body>
    </html>
  );
}
