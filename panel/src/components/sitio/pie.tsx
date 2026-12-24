/** Pie del sitio público */
export function Pie() {
  return (
    <footer>
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand"><img src="/img/logo.png" alt="Iagro" /> Iagro</div>
            <p>Pronóstico de lluvia para tu lote, pluviómetros digitales en tiempo real, radar y alertas por WhatsApp para productores de Santa Cruz, Bolivia.</p>
          </div>
          <div className="footer-col">
            <h4>IAGRO</h4>
            <a href="/#pluviometros">Pluviómetros en tiempo real</a>
            <a href="/#pronostico">Pronóstico de lluvia Santa Cruz</a>
            <a href="/#cultivos">Clima para soya, maíz, trigo y más</a>
            <a href="/#agente">Agente de WhatsApp</a>
            <a href="/#app">App IAGRO en Google Play</a>
            <a href="/#planes">Planes</a>
            <a href="/radar">Radar de lluvia</a>
            <a href="/contacto">Contacto</a>
          </div>
          <div className="footer-col">
            <h4>Legal</h4>
            <a href="/privacidad">Política de privacidad</a>
            <a href="/terminos">Términos de servicio</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Iagro 360 - Emprendimiento de Edilson Ortiz Serrano - NIT 9674845011 - Santa Cruz, Bolivia. Todos los derechos reservados.</span>
        </div>
      </div>
    </footer>
  );
}
