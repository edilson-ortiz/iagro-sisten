import { fmt, rutaEn, type Idioma } from '@/lib/i18n/idiomas';
import { textos } from '@/lib/i18n/sitio';

/** Pie del sitio público */
export function Pie({ idioma = 'es' }: { idioma?: Idioma }) {
  const t = textos(idioma).pie;
  const inicio = rutaEn(idioma, '/');
  const ancla = (id: string) => `${inicio === '/' ? '' : inicio}/#${id}`;
  return (
    <footer>
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand"><img src="/img/logo.png" alt="Iagro" /> Iagro</div>
            <p>{t.descripcion}</p>
          </div>
          <div className="footer-col">
            <h4>IAGRO</h4>
            <a href={ancla('pluviometros')}>{t.enlaces.pluviometros}</a>
            <a href={ancla('pronostico')}>{t.enlaces.pronostico}</a>
            <a href={ancla('cultivos')}>{t.enlaces.cultivos}</a>
            <a href={ancla('agente')}>{t.enlaces.agente}</a>
            <a href={ancla('app')}>{t.enlaces.app}</a>
            <a href={ancla('planes')}>{t.enlaces.planes}</a>
            <a href={rutaEn(idioma, '/radar')}>{t.enlaces.radar}</a>
            <a href={rutaEn(idioma, '/contacto')}>{t.enlaces.contacto}</a>
          </div>
          <div className="footer-col">
            <h4>{t.legal}</h4>
            <a href={rutaEn(idioma, '/privacidad')}>{t.privacidad}</a>
            <a href={rutaEn(idioma, '/terminos')}>{t.terminos}</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>{fmt(t.derechos, { anio: new Date().getFullYear() })}</span>
        </div>
      </div>
    </footer>
  );
}
