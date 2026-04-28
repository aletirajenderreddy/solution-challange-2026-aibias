import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FairSight AI 3.0 — Bias Detection & Auditing Platform',
  description: 'AI-powered bias detection, fairness auditing and mitigation for Indian use cases. DPDP 2023, GDPR & EU AI Act compliant.',
  keywords: 'AI bias, fairness, DPDP, India, audit, ML fairness, disparate impact',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Preconnect to font origins — eliminates render-blocking latency */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Load Inter with display=swap so text renders immediately in system font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
        />
        {/* DNS prefetch for backend & Supabase so TCP handshakes start early */}
        <link rel="dns-prefetch" href="https://fairsight-backend.onrender.com" />
        <link rel="preconnect" href="https://fairsight-backend.onrender.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
