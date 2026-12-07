import type { Metadata } from 'next';
import { Inter, Nunito } from 'next/font/google';
import './globals.css';

const nunito = Nunito({
  subsets: ['latin', 'cyrillic'],
  weight: ['700', '800', '900'],
  variable: '--font-nunito',
});

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'ZURTA! — Зур. Таа. Инээлд.',
  description: 'Draw it. Guess it. Laugh together. Multiplayer drawing & guessing party game.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="mn" className={`${nunito.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-[#FFF8EE] text-[#28243E] antialiased selection:bg-[#FFD166]/60">
        {children}
      </body>
    </html>
  );
}
