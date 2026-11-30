import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Self-hosted variable fonts (OFL-licensed): Fraunces for the wordmark and
// headings, Work Sans for everything else. Self-hosting keeps builds offline-
// friendly and avoids a runtime request to Google.
const fraunces = localFont({
  src: '../fonts/fraunces-variable.woff2',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
  variable: '--font-fraunces',
});

const workSans = localFont({
  src: '../fonts/work-sans-variable.woff2',
  weight: '400 600',
  style: 'normal',
  display: 'swap',
  variable: '--font-work-sans',
});

export const metadata: Metadata = {
  title: 'Showing Day Planner',
  description:
    'Picks the best days and time slots for showings and open houses across the GTA, based on the week’s weather.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#faf6ef',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${workSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
