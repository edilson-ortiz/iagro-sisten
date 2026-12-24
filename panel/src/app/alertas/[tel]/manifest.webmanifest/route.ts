import { NextResponse } from 'next/server';
import { firmaValida } from '@/lib/firma-tel';

/** Manifest de la página de alertas: en iPhone las notificaciones solo funcionan agregándola a la pantalla de inicio */
export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ tel: string }> }) {
  const { tel } = await params;
  const k = new URL(req.url).searchParams.get('k');
  if (!firmaValida(tel, k)) return NextResponse.json({ error: 'Enlace no válido.' }, { status: 404 });

  return NextResponse.json({
    id: `/alertas/${tel}`,
    name: 'IAGRO Alertas',
    short_name: 'IAGRO Alertas',
    description: 'Alertas de lluvia para tu lote.',
    lang: 'es',
    start_url: `/alertas/${tel}?k=${encodeURIComponent(k!)}`,
    scope: '/alertas/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#16231C',
    theme_color: '#16231C',
    icons: [
      { src: '/img/app-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/img/app-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/img/app-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-store' } });
}
