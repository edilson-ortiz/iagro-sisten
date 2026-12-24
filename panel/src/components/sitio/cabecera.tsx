import { rutaEn, type Idioma } from '@/lib/i18n/idiomas';
import { textos } from '@/lib/i18n/sitio';
import { SelectorIdioma } from './selector-idioma';

/** Encabezado del sitio público (igual en todas las páginas) */
export function Cabecera({ idioma = 'es' }: { idioma?: Idioma }) {
  const t = textos(idioma).cabecera;
  const inicio = rutaEn(idioma, '/');
  const ancla = (id: string) => `${inicio === '/' ? '' : inicio}/#${id}`;
  return (
    <header className="site-header">
      <div className="container">
        <a href={inicio} className="brand">
          <img src="/img/logo.png" alt="IAGRO" />
          <span>IAGRO<span className="sub">{t.sub}</span></span>
        </a>
        <nav className="nav-links" aria-label={t.secciones}>
          <a href={ancla('ia')}>{t.nav.ia}</a>
          <a href={ancla('pluviometros')}>{t.nav.pluviometros}</a>
          <a href={ancla('pronostico')}>{t.nav.pronostico}</a>
          <a href={ancla('cultivos')}>{t.nav.cultivos}</a>
          <a href={ancla('app')}>{t.nav.app}</a>
          <a href={ancla('planes')}>{t.nav.planes}</a>
          <a href={rutaEn(idioma, '/radar')}>{t.nav.radar}</a>
          <a href={ancla('agente')} className="cta-link">{t.nav.agente}</a>
        </nav>
        <div className="header-tools">
          {/* Fuera del menú: en celular el menú se oculta y el idioma y el acceso tienen que seguir visibles */}
          <SelectorIdioma idioma={idioma} etiqueta={t.idioma} />
          <a href="/panel/login" className="login-link" aria-label={t.ingresar}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
            </svg>
            <span className="login-text">{t.ingresar}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
