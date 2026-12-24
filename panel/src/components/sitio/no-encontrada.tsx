import { rutaEn, type Idioma } from '@/lib/i18n/idiomas';
import { textos } from '@/lib/i18n/sitio';

/** Contenido de la página 404 del sitio */
export function NoEncontrada({ idioma = 'es' }: { idioma?: Idioma }) {
  const t = textos(idioma).noEncontrada;
  return (
    <section style={{ padding: '120px 0', textAlign: 'center' }}>
      <div className="container">
        <span className="eyebrow">{t.etiqueta}</span>
        <h1 style={{ marginTop: '16px' }}>{t.h1}</h1>
        <p style={{ color: 'var(--ink-soft)', margin: '16px auto 32px', maxWidth: '50ch' }}>{t.texto}</p>
        <a href={rutaEn(idioma, '/')} className="btn btn-primary">{t.boton}</a>
      </div>
    </section>
  );
}
