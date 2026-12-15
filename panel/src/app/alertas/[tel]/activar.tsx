'use client';

import { useEffect, useRef, useState } from 'react';
import s from './alertas.module.css';

/**
 * Activación de las alertas en este navegador: permiso → service worker (/alertas-sw.js) → suscripción push
 * → el servidor la liga al número y manda la notificación de bienvenida.
 * Casos especiales: navegador dentro de WhatsApp (se ofrece abrir en Chrome), iPhone sin agregar a la
 * pantalla de inicio (se explica cómo) y permiso bloqueado (se explica cómo desbloquearlo).
 */

type Props = {
  telefono: string; firma: string; clave: string | null; nombre: string | null; lugar: string;
  titulo: string; texto: string; boton: string; botones: string[]; whatsapp: string; volver: boolean;
};

type Estado = 'cargando' | 'inicio' | 'activando' | 'listo' | 'yaActiva' | 'probando' | 'bloqueado' | 'chrome' | 'iphone' | 'error';

const aBytes = (b64: string) => {
  const relleno = '='.repeat((4 - (b64.length % 4)) % 4);
  const crudo = atob((b64 + relleno).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(crudo, (ch) => ch.charCodeAt(0));
};

/** "Ding-ding" de la alerta (sintetizado: no hace falta descargar un audio). Solo suena tras un toque. */
function sonar() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [[880, 0], [1320, 0.18], [1760, 0.36]].forEach(([f, t]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f!;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t!);
      g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + t! + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t! + 0.9);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t!);
      o.stop(ctx.currentTime + t! + 1);
    });
    setTimeout(() => ctx.close().catch(() => {}), 2000);
  } catch { /* sin sonido no pasa nada */ }
  navigator.vibrate?.([120, 80, 120, 80, 120, 200, 400]);
}

/** Número y texto del enlace wa.me de IAGRO */
function partes(url: string) {
  const u = new URL(url);
  return { numero: u.pathname.replace(/\D/g, ''), texto: u.searchParams.get('text') ?? '' };
}

/**
 * Con un toque en la página (botón), Android abre la app de WhatsApp directo con intent://; si no la tiene,
 * sigue a la pantalla verde (/alertas/wa/abrir), que prueba WhatsApp Business. En iPhone y computadora, wa.me.
 */
function abrirWhatsapp(url: string) {
  const { numero, texto } = partes(url);
  if (!/Android/i.test(navigator.userAgent)) { window.location.href = url; return; }
  const respaldo = `${window.location.origin}/alertas/wa/abrir?t=${encodeURIComponent(texto)}&p=b`;
  window.location.href = `intent://send/?phone=${numero}&text=${encodeURIComponent(texto)}#Intent;scheme=whatsapp;package=com.whatsapp;S.browser_fallback_url=${encodeURIComponent(respaldo)};end`;
}

/** Sin toque (vuelta automática): Chrome no abre apps solo, así que va a la pantalla verde de WhatsApp */
function volverSolo(url: string) {
  if (!/Android/i.test(navigator.userAgent)) { window.location.href = url; return; }
  window.location.href = `/alertas/wa/abrir?t=${encodeURIComponent(partes(url).texto)}`;
}

function enlaceChrome() {
  const { host, pathname, search, href } = window.location;
  return `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}

export function Activar(p: Props) {
  const [estado, setEstado] = useState<Estado>('cargando');
  const [error, setError] = useState('');
  const [android, setAndroid] = useState(false);
  const suscripcion = useRef<PushSubscription | null>(null);

  // Qué puede hacer este navegador
  useEffect(() => {
    const ua = navigator.userAgent;
    const esIos = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const instalada = window.matchMedia('(display-mode: standalone)').matches
      || (navigator as unknown as { standalone?: boolean }).standalone === true;
    const soporta = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const dentroDeApp = /WhatsApp|FBAN|FBAV|Instagram|; wv\)/i.test(ua);
    setAndroid(/Android/i.test(ua));

    if (esIos && !instalada) return setEstado('iphone');
    if (!soporta || dentroDeApp) return setEstado(/Android/i.test(ua) ? 'chrome' : 'error');
    if (Notification.permission === 'denied') return setEstado('bloqueado');

    // Ya las tenía en este celular: se vuelve a guardar (por si se borró) y se ofrece una prueba
    if (Notification.permission === 'granted') {
      navigator.serviceWorker.getRegistration('/alertas/').then(async (reg) => {
        const sub = await reg?.pushManager.getSubscription();
        if (sub) {
          suscripcion.current = sub;
          await guardar(sub, false).catch(() => {});
          setEstado('yaActiva');
        } else {
          setEstado('inicio');
        }
      }).catch(() => setEstado('inicio'));
      return;
    }
    setEstado('inicio');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function guardar(sub: PushSubscription, bienvenida: boolean) {
    const r = await fetch(`/alertas/${p.telefono}/suscribir`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ k: p.firma, suscripcion: sub.toJSON(), bienvenida }),
    });
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? 'No se pudo guardar.');
  }

  async function activar() {
    sonar();
    setEstado('activando');
    setError('');
    try {
      if (!p.clave) throw new Error('Las alertas no están disponibles en este momento. Inténtalo más tarde.');
      const permiso = await Notification.requestPermission();
      if (permiso !== 'granted') return setEstado('bloqueado');
      const reg = await navigator.serviceWorker.register('/alertas-sw.js', { scope: '/alertas/' });
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription())
        ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(p.clave) });
      await guardar(sub, true);     // el servidor manda la notificación de prueba antes de responder
      setEstado('listo');
      // De vuelta a WhatsApp con "Ver pronóstico" escrito (el cliente solo toca enviar)
      if (p.volver) setTimeout(() => volverSolo(p.whatsapp), 700);
    } catch (err) {
      setError((err as Error).message || 'No se pudo activar.');
      setEstado('error');
    }
  }

  /** Ya activas: manda otra vez la notificación de prueba y vuelve a WhatsApp */
  async function probar() {
    if (!suscripcion.current) return;
    setEstado('probando');
    try {
      await guardar(suscripcion.current, true);
      setEstado('listo');
      if (p.volver) setTimeout(() => volverSolo(p.whatsapp), 700);
    } catch (err) {
      setError((err as Error).message || 'No se pudo enviar la prueba.');
      setEstado('error');
    }
  }

  const listo = estado === 'listo' || estado === 'yaActiva' || estado === 'probando';

  return (
    <section className={s.tarjeta}>
      <div className={s.lluvia} aria-hidden="true">
        {Array.from({ length: 22 }, (_, i) => <i key={i} style={{ left: `${(i * 47) % 100}%`, animationDelay: `${(i * 0.37) % 2.2}s`, animationDuration: `${1.1 + ((i * 13) % 7) / 10}s` }} />)}
      </div>

      <header className={s.marca}>
        <img src="/img/app-192.png" alt="" width={36} height={36} />
        <span>IAGRO <b>Clima</b></span>
      </header>

      <div className={`${s.campana} ${listo ? s.campanaLista : ''}`} aria-hidden="true">
        <span className={s.onda} /><span className={s.onda} /><span className={s.onda} />
        {listo ? (
          <svg viewBox="0 0 24 24" width="58" height="58"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" fill="currentColor" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="58" height="58" className={s.badajo}>
            <path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1z" fill="currentColor" />
          </svg>
        )}
      </div>

      {estado === 'yaActiva' || estado === 'probando' ? (
        <>
          <h1 className={s.titulo}>{p.nombre ? `${p.nombre}, ya` : 'Ya'} tienes las alertas activas</h1>
          <p className={s.texto}>Te avisamos en este celular cuando se venga lluvia fuerte a {p.lugar}.</p>
          <button type="button" className={s.boton} onClick={probar} disabled={estado === 'probando'}>
            {estado === 'probando' ? 'Enviando…' : '🔔 Enviarme una notificación de prueba'}
          </button>
          <p className={s.pie}><button type="button" className={s.enlace} onClick={() => abrirWhatsapp(p.whatsapp)}>Volver a WhatsApp</button></p>
        </>
      ) : listo ? (
        <>
          <h1 className={s.titulo}>¡Listo{p.nombre ? `, ${p.nombre}` : ''}! Ya estás protegido</h1>
          <p className={s.texto}>Te enviamos una notificación de prueba. Cuando se venga lluvia fuerte a {p.lugar}, te avisamos aquí, con sonido.</p>
          <button type="button" className={s.boton} onClick={() => abrirWhatsapp(p.whatsapp)}>Volver a WhatsApp</button>
          <p className={s.pie}>{p.volver ? 'Te llevamos a WhatsApp…' : 'Puedes cerrar esta página: las alertas te llegan igual.'}</p>
        </>
      ) : (
        <>
          <h1 className={s.titulo}>{p.nombre ? `${p.nombre}, ${p.titulo.charAt(0).toLowerCase()}${p.titulo.slice(1)}` : p.titulo}</h1>
          <p className={s.texto}>{p.texto}</p>

          {/* Así se ve la alerta */}
          <div className={s.muestra} aria-label="Ejemplo de alerta">
            <div className={s.muestraCab}><img src="/img/app-96.png" alt="" width={16} height={16} /> IAGRO Clima · ahora</div>
            <strong>🌧️ Mañana se viene lluvia fuerte</strong>
            <span>📍 {p.lugar}: 32 mm (85 %) desde las 15:00 · máx 31° · mín 21°</span>
            {p.botones.length > 0 && <div className={s.muestraBotones}>{p.botones.map((b) => <em key={b}>{b}</em>)}</div>}
          </div>

          {estado === 'cargando' || estado === 'inicio' || estado === 'activando' ? (
            <button type="button" className={`${s.boton} ${s.latido}`} onClick={activar} disabled={estado !== 'inicio'}>
              {estado === 'activando' ? 'Activando…' : `🔔 ${p.boton}`}
            </button>
          ) : null}

          {estado === 'chrome' && (
            <div className={s.ayuda}>
              <p><b>Este navegador no permite alertas.</b> Ábrela en Chrome y toca el botón:</p>
              <a className={s.boton} href={enlaceChrome()}>Abrir en Chrome</a>
              <p className={s.chico}>Si no se abre: toca los tres puntos ⋮ arriba a la derecha → <b>Abrir en Chrome</b>.</p>
            </div>
          )}

          {estado === 'iphone' && (
            <div className={s.ayuda}>
              <p><b>En iPhone, 2 pasos:</b></p>
              <ol>
                <li>Toca <b>Compartir</b> <span aria-hidden="true">⎋</span> abajo en Safari.</li>
                <li>Elige <b>Agregar a inicio</b>, abre <b>IAGRO Alertas</b> desde tu pantalla y toca <b>{p.boton}</b>.</li>
              </ol>
            </div>
          )}

          {estado === 'bloqueado' && (
            <div className={s.ayuda}>
              <p><b>Las notificaciones están bloqueadas.</b> Para permitirlas:</p>
              <ol>
                <li>Toca el candado 🔒 al lado de la dirección, arriba.</li>
                <li>Entra a <b>Permisos</b> → <b>Notificaciones</b> → <b>Permitir</b>.</li>
              </ol>
              <button type="button" className={s.boton} onClick={() => window.location.reload()}>Ya lo permití</button>
            </div>
          )}

          {estado === 'error' && (
            <div className={s.ayuda}>
              <p>{error || 'Este navegador no permite alertas. Abre este enlace en Chrome.'}</p>
              {android && <a className={s.boton} href={enlaceChrome()}>Abrir en Chrome</a>}
              {!android && error && <button type="button" className={s.boton} onClick={activar}>Intentar de nuevo</button>}
            </div>
          )}

          <ul className={s.confianza}>
            <li>Gratis</li><li>Sin descargar nada</li><li>Las quitas cuando quieras</li>
          </ul>
        </>
      )}
    </section>
  );
}
