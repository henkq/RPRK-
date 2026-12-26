import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'RPRK Monitor — Dashboard Monitoring & Pelaporan Risiko',
  description:
    'Aplikasi web interaktif untuk monitoring real-time, analitik, ekspor laporan PDF & Excel, dan manajemen pengguna RPRK.',
  openGraph: {
    title: 'RPRK Monitor — Dashboard Monitoring & Pelaporan Risiko',
    description:
      'Aplikasi web interaktif untuk monitoring real-time, analitik, ekspor laporan PDF & Excel, dan manajemen pengguna RPRK.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RPRK Monitor — Dashboard Monitoring & Pelaporan Risiko',
    description:
      'Aplikasi web interaktif untuk monitoring real-time, analitik, ekspor laporan PDF & Excel, dan manajemen pengguna RPRK.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased bg-[#F5F7FA] text-slate-900" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
