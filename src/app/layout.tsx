import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RAUL.DEV — Interactive CV',
  description: 'Frontend, full-stack and AI tooling engineer. Chat with my AI twin in the lounge.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b0d14' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
