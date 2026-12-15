import type { Metadata } from 'next';
import { query, sql } from '@/lib/db';
import { firmaValida } from '@/lib/chat-web';
import { clavesVapid } from '@/lib/chat-push';
import { confNotif, enlaceAlerta, paginaVista } from '@/lib/notificaciones';
import { interRadar as inter, zillaRadar as zilla } from '@/fuentes/fuentes';
import { Activar } from './activar';
import s from './alertas.module.css';

/**
 * Página "Activar alertas" (/alertas/{teléfono}?k=firma). Llega desde el botón de la invitación por
 * WhatsApp; suscribe este navegador a las notificaciones y las liga al número del cliente.
 */
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ tel: string }>; searchParams: Promise<{ k?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { tel } = await params;
  const { k } = await searchParams;
  return {
    title: { absolute: 'Activa tus alertas · IAGRO' },
    description: 'Te avisamos en tu celular antes de que llueva en tu lote.',
    icons: { icon: '/img/app-192.png', apple: '/img/app-apple-180.png' },
    robots: { index: false, follow: false },
    // En iPhone las notificaciones solo funcionan con la página agregada a la pantalla de inicio
    manifest: firmaValida(tel, k) ? `/alertas/${tel}/manifest.webmanifest?k=${encodeURIComponent(k!)}` : undefined,
    appleWebApp: { capable: true, title: 'IAGRO Alertas', statusBarStyle: 'default' },
    openGraph: { title: 'Activa tus alertas de lluvia', description: 'Gratis, en tu celular. Te avisamos antes de que llueva.' },
  };
}

export const viewport = { themeColor: '#16231C' };

export default async function AlertasPage({ params, searchParams }: Props) {
  const { tel } = await params;
  const { k } = await searchParams;
  const fuentes = `${zilla.variable} ${inter.variable}`;
  if (!firmaValida(tel, k)) {
    return (
      <main className={`${s.pagina} ${fuentes}`}>
        <section className={s.aviso}>
          <img src="/img/logo.png" alt="IAGRO" width={64} height={64} />
          <h1>Enlace no válido</h1>
          <p>Escribe a IAGRO por WhatsApp y te enviamos de nuevo el enlace para activar tus alertas.</p>
        </section>
      </main>
    );
  }

  const [c, [u], clave] = await Promise.all([
    confNotif(),
    query<{ nombre: string | null; zona: string | null }>(sql`SELECT nombre, zona FROM bot_clima.usuarios WHERE telefono = ${tel} LIMIT 1`),
    clavesVapid().then((x) => x.publica).catch(() => null),
    paginaVista(tel),
  ]);

  return (
    <main className={`${s.pagina} ${fuentes}`}>
      <Activar
        telefono={tel}
        firma={k!}
        clave={clave}
        nombre={(u?.nombre ?? '').trim().split(/\s+/)[0] || null}
        lugar={u?.zona || 'tu lote'}
        titulo={c.txt('notif_pagina_titulo', 'Te avisamos antes de que llueva')}
        texto={c.txt('notif_pagina_texto', 'Activa las alertas y te llega un aviso en tu celular cuando se viene lluvia fuerte a tu lote.')}
        boton={c.txt('notif_pagina_boton', 'Activar alertas')}
        botones={[1, 2].map((i) => c.txt(`notif_boton${i}_titulo`).trim()).filter(Boolean)}
        whatsapp={enlaceAlerta(c.txt('notif_toque_texto', 'Ver pronóstico'))}
        volver={c.bool('notif_volver_whatsapp', true)}
      />
    </main>
  );
}
