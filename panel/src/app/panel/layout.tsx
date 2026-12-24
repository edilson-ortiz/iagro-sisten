import type { Metadata, Viewport } from 'next';
import { Providers } from '@/components/providers';
import { manropePanel as manrope } from '@/fuentes/fuentes';
import '../globals.css';

export const metadata: Metadata = {
  title: { default: 'IAGRO Panel', template: '%s · IAGRO Panel' },
  description: 'Administración del bot de alertas de clima IAGRO',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f2f4f0' },
    { media: '(prefers-color-scheme: dark)', color: '#0e1511' },
  ],
};

export default function PanelRaizLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${manrope.variable} min-h-dvh bg-background font-sans text-foreground`}>
      <Providers>{children}</Providers>
    </div>
  );
}
