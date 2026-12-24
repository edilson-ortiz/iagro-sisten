import { Fragment } from 'react';
import { fmt, type Idioma } from '@/lib/i18n/idiomas';
import { textos } from '@/lib/i18n/sitio';
import type { Bloque, Documento } from '@/lib/i18n/sitio/legales';

/** **negrita** → <strong> */
const conNegrita = (t: string) => t.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>));

function Contenido({ b }: { b: Bloque }) {
  if ('p' in b) return <p>{conNegrita(b.p)}</p>;
  if ('h3' in b) return <h3>{b.h3}</h3>;
  if ('ul' in b) return <ul>{b.ul.map((x) => <li key={x}>{conNegrita(x)}</li>)}</ul>;
  if ('nota' in b) return <div className="legal-note">{conNegrita(b.nota)}</div>;
  return (
    <table>
      <thead><tr><th>{b.tabla.cab[0]}</th><th>{b.tabla.cab[1]}</th></tr></thead>
      <tbody>{b.tabla.filas.map(([a, c]) => <tr key={a}><td>{a}</td><td>{c}</td></tr>)}</tbody>
    </table>
  );
}

/** Política de privacidad o términos: índice a la izquierda y secciones numeradas */
export function DocumentoLegal({ doc, idioma }: { doc: Documento; idioma: Idioma }) {
  const t = textos(idioma).legal;
  return (
    <>
      <section className="legal-hero">
        <div className="container">
          <span className="eyebrow">{t.etiqueta}</span>
          <h1>{doc.titulo}</h1>
          <p className="updated">{fmt(t.actualizado, { fecha: doc.actualizado })}</p>
        </div>
      </section>
      <section className="legal-body">
        <div className="container legal-layout">
          <aside className="legal-toc">
            <h4>{t.contenido}</h4>
            {doc.secciones.map((s, i) => <a key={s.id} href={`#${s.id}`}>{i + 1}. {s.titulo}</a>)}
          </aside>
          <article className="legal-content">
            {doc.secciones.map((s, i) => (
              <Fragment key={s.id}>
                <h2 id={s.id}>{i + 1}. {s.titulo}</h2>
                {s.bloques.map((b, n) => <Contenido key={n} b={b} />)}
              </Fragment>
            ))}
          </article>
        </div>
      </section>
    </>
  );
}
