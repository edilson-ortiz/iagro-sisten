import type { Metadata } from 'next';
import { idiomaDe, metaPagina } from '@/lib/i18n/meta';
import { textos } from '@/lib/i18n/sitio';

type Props = { params: Promise<{ idioma: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const idioma = await idiomaDe(params);
  const t = textos(idioma).radar;
  return metaPagina(idioma, '/radar', t.titulo, t.descripcion);
}

/** /radar sin id: qué es el radar y cómo obtener el tuyo (el radar de cada campo es /radar/{id}) */
export default async function RadarInicio({ params }: Props) {
  const t = textos(await idiomaDe(params)).radar;
  return (
    <section style={{ padding: '120px 0', textAlign: 'center' }}>
      <div className="container">
        <span className="eyebrow">{t.etiqueta}</span>
        <h1 style={{ marginTop: '16px' }}>{t.h1}</h1>
        <p style={{ color: 'var(--ink-soft)', margin: '16px auto 32px', maxWidth: '52ch' }}>{t.texto}</p>
        <a href="/registro" className="btn btn-primary">{t.boton}</a>
      </div>
    </section>
  );
}
