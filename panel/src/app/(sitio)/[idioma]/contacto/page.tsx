import type { Metadata } from 'next';
import { rutaEn } from '@/lib/i18n/idiomas';
import { idiomaDe, metaPagina } from '@/lib/i18n/meta';
import { textos } from '@/lib/i18n/sitio';
import { FormContacto } from '@/components/sitio/form-contacto';

type Props = { params: Promise<{ idioma: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const idioma = await idiomaDe(params);
  const t = textos(idioma).contacto;
  return metaPagina(idioma, '/contacto', t.titulo, t.descripcion);
}

export default async function Pagina({ params }: Props) {
  const idioma = await idiomaDe(params);
  const d = textos(idioma);
  const t = d.contacto;
  return (
    <>
      <section className="legal-hero">
        <div className="container">
          <span className="eyebrow">{t.etiqueta}</span>
          <h1>{t.h1}</h1>
          <p className="updated" style={{ fontFamily: 'var(--font-body)', fontSize: '1rem', maxWidth: '56ch' }}>{t.bajada}</p>
        </div>
      </section>

      <section className="legal-body">
        <div className="container contact-page-grid">

          <div className="form-card">
            <h3 style={{ marginBottom: '22px' }}>{t.formTitulo}</h3>
            <FormContacto t={d.form} privacidad={rutaEn(idioma, '/privacidad')} />
          </div>

          <div>
            <div className="contact-card" style={{ marginBottom: '24px' }}>
              <div className="contact-list">
                <div className="contact-item">
                  <div className="ci-icon"><svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 6 12 13 2 6" /><path d="M2 6h20v12H2z" /></svg></div>
                  <div><div className="ci-label">{t.email}</div><div className="ci-value">serranoluizedil@gmail.com</div></div>
                </div>
                <div className="contact-item" id="whatsapp">
                  <div className="ci-icon"><svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg></div>
                  <div><div className="ci-label">{t.whatsapp}</div><div className="ci-value"><a href="https://wa.me/59176871405" target="_blank" rel="noopener">+591 76871405</a></div></div>
                </div>
              </div>
            </div>

            <div className="contact-card" style={{ marginBottom: '24px' }}>
              <h3 style={{ marginBottom: '14px' }}>{t.legales}</h3>
              <div className="contact-list">
                <div className="contact-item"><div><div className="ci-label">{t.razon}</div><div className="ci-value">Edilson Ortiz Serrano</div></div></div>
                <div className="contact-item"><div><div className="ci-label">{t.nit}</div><div className="ci-value">9674845011</div></div></div>
                <div className="contact-item"><div><div className="ci-label">{t.emprendimiento}</div><div className="ci-value">Iagro 360</div></div></div>
                <div className="contact-item"><div><div className="ci-label">{t.direccion}</div><div className="ci-value">{t.direccionValor}</div></div></div>
              </div>
            </div>

            <a href="https://wa.me/59176871405" target="_blank" rel="noopener" className="wa-band" style={{ display: 'flex', textDecoration: 'none', marginBottom: '24px' }}>
              <div>
                <h3>{t.waTitulo}</h3>
                <p>{t.waTexto}</p>
              </div>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="#fff" style={{ flexShrink: '0' }}><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.39 1.27 4.81L2 22l5.43-1.36a9.85 9.85 0 0 0 4.61 1.17h.01c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2z" /></svg>
            </a>

            <div className="map-frame">
              <iframe src="https://www.openstreetmap.org/export/embed.html?bbox=-63.20%2C-17.76%2C-63.13%2C-17.70&layer=mapnik" loading="lazy" referrerPolicy="no-referrer-when-downgrade" title={t.mapa}></iframe>
            </div>
          </div>

        </div>
      </section>
    </>
  );
}
