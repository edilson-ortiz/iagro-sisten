'use client';

import type { Diccionario } from '@/lib/i18n/sitio';

const fmt = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');

/** Formulario de contacto: arma un mensaje de WhatsApp con los datos */
export function FormContacto({ t, privacidad }: { t: Diccionario['form']; privacidad: string }) {
  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? '').trim();
    const partes = [
      fmt(t.wa.hola, { nombre: v('nombre') }),
      v('telefono') ? fmt(t.wa.contacto, { v: v('telefono') }) : '',
      v('email') ? fmt(t.wa.email, { v: v('email') }) : '',
      v('ubicacion') ? fmt(t.wa.ubicacion, { v: v('ubicacion') }) : '',
      v('mensaje') ? fmt(t.wa.detalle, { v: v('mensaje') }) : '',
    ].filter(Boolean).join('\n');
    window.open(`https://wa.me/59176871405?text=${encodeURIComponent(partes)}`, '_blank', 'noopener');
  }

  return (
    <form id="contact-form" onSubmit={enviar}>
      <div className="field">
        <label htmlFor="nombre">{t.nombre}</label>
        <input type="text" id="nombre" name="nombre" placeholder={t.nombrePh} required autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="telefono">{t.telefono}</label>
        <input type="tel" id="telefono" name="telefono" placeholder="+591 ..." required autoComplete="tel" />
      </div>
      <div className="field">
        <label htmlFor="email">{t.email}</label>
        <input type="email" id="email" name="email" placeholder={t.emailPh} autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="ubicacion">{t.ubicacion}</label>
        <input type="text" id="ubicacion" name="ubicacion" placeholder={t.ubicacionPh} />
      </div>
      <div className="field">
        <label htmlFor="mensaje">{t.mensaje}</label>
        <textarea id="mensaje" name="mensaje" placeholder={t.mensajePh}></textarea>
      </div>
      <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>{t.enviar}</button>
      <p className="form-note">{t.notaAntes} <a href={privacidad} style={{ color: 'var(--azure)', textDecoration: 'underline' }}>{t.notaEnlace}</a>{t.notaDespues}</p>
    </form>
  );
}
