import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Yasin Ahmad Abdullah — AI/ML Research & Computer Science (DIU)',
  description:
    'Interactive 3D celestial portfolio of Yasin Ahmad Abdullah — Undergraduate in Computer Science & Engineering at Daffodil International University (DIU), specializing in Artificial Intelligence, Machine Learning research, C, C++, Python, and PyTorch.',
  keywords: [
    'Yasin Ahmad Abdullah',
    'Daffodil International University',
    'DIU CSE',
    'AI/ML Research',
    'Machine Learning',
    'PyTorch',
    'Python',
    'C++',
    'Computer Science and Engineering',
  ],
  authors: [{ name: 'Yasin Ahmad Abdullah' }],
};

export const viewport: Viewport = {
  themeColor: '#010204',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#010204] text-[#f4f7ff] antialiased">{children}</body>
    </html>
  );
}
