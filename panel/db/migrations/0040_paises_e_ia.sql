-- =====================================================================
-- 0040 · Bot de WhatsApp por país (idioma, moneda, planes y QR) + agente con IA (Groq) y notas de voz
--  · paises: Bolivia (como hasta ahora), Brasil (portugués, R$) y Argentina (ARS). Cada plan es de un país y
--    tiene su QR. El país de un número: el puesto a mano en el cliente → la lista de números de prueba →
--    el prefijo (solo países activos) → Bolivia.
--  · wa_numeros_prueba: para emular otro país desde un número cualquiera.
--  · IA: wa_ia_mensajes (memoria de la conversación y uso) y wa_perfil_ia (cultivo del cliente).
-- =====================================================================

CREATE TABLE IF NOT EXISTS bot_clima.paises (
  codigo       char(2)      PRIMARY KEY,
  nombre       varchar(40)  NOT NULL,
  bandera      varchar(8)   NOT NULL DEFAULT '',
  prefijo      varchar(6)   NOT NULL,
  idioma       varchar(2)   NOT NULL DEFAULT 'es' CHECK (idioma IN ('es', 'pt')),
  moneda       char(3)      NOT NULL DEFAULT 'BOB',
  pago_texto   text,
  activo       boolean      NOT NULL DEFAULT true,
  orden        integer      NOT NULL DEFAULT 0,
  updated_at   timestamptz  NOT NULL DEFAULT now()
);
COMMENT ON TABLE bot_clima.paises IS 'Perfil de cada país del bot: idioma, moneda y texto de pago. activo = se reconoce por el prefijo del número';
COMMENT ON COLUMN bot_clima.paises.pago_texto IS 'Cómo pagar (va debajo de los planes). Vacío = el texto de siempre en el idioma del país';

INSERT INTO bot_clima.paises (codigo, nombre, bandera, prefijo, idioma, moneda, activo, orden) VALUES
('BO', 'Bolivia',   '🇧🇴', '591', 'es', 'BOB', true,  1),
('BR', 'Brasil',    '🇧🇷', '55',  'pt', 'BRL', false, 2),
('AR', 'Argentina', '🇦🇷', '54',  'es', 'ARS', false, 3)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS bot_clima.wa_numeros_prueba (
  numero     varchar(20)  PRIMARY KEY,
  pais       char(2)      NOT NULL REFERENCES bot_clima.paises(codigo) ON UPDATE CASCADE ON DELETE CASCADE,
  nota       varchar(80),
  creado_el  timestamptz  NOT NULL DEFAULT now()
);
COMMENT ON TABLE bot_clima.wa_numeros_prueba IS 'Números que el bot atiende como si fueran de otro país (para probar)';
INSERT INTO bot_clima.wa_numeros_prueba (numero, pais, nota) VALUES ('59167816051', 'BR', 'Prueba de Brasil') ON CONFLICT DO NOTHING;

ALTER TABLE bot_clima.planes ADD COLUMN IF NOT EXISTS pais char(2) NOT NULL DEFAULT 'BO'
  REFERENCES bot_clima.paises(codigo) ON UPDATE CASCADE;
ALTER TABLE bot_clima.usuarios ADD COLUMN IF NOT EXISTS pais char(2)
  REFERENCES bot_clima.paises(codigo) ON UPDATE CASCADE ON DELETE SET NULL;
COMMENT ON COLUMN bot_clima.usuarios.pais IS 'País puesto a mano (vacío = según el número)';

-- País de un número de WhatsApp
CREATE OR REPLACE FUNCTION bot_clima.wa_pais(p_telefono text) RETURNS jsonb
LANGUAGE sql STABLE AS $$
  WITH t AS (SELECT regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g') AS tel),
  c AS (
    SELECT p.*, 1 AS prioridad FROM t JOIN bot_clima.usuarios u ON u.telefono = t.tel JOIN bot_clima.paises p ON p.codigo = u.pais
    UNION ALL
    SELECT p.*, 2 FROM t JOIN bot_clima.wa_numeros_prueba n ON n.numero = t.tel JOIN bot_clima.paises p ON p.codigo = n.pais
    UNION ALL
    SELECT p.*, 3 FROM t JOIN bot_clima.paises p ON p.activo AND t.tel LIKE p.prefijo || '%' AND length(t.tel) >= length(p.prefijo) + 7
    UNION ALL
    SELECT p.*, 9 FROM bot_clima.paises p WHERE p.codigo = 'BO'
  )
  SELECT jsonb_build_object('codigo', codigo, 'nombre', nombre, 'bandera', bandera, 'idioma', idioma, 'moneda', moneda,
                            'pago_texto', nullif(trim(coalesce(pago_texto, '')), ''))
    FROM c ORDER BY prioridad, length(prefijo) DESC LIMIT 1
$$;

-- Precio con su moneda: 95 Bs · R$ 49,90 · $ 15000 · US$ 20
CREATE OR REPLACE FUNCTION bot_clima.fmt_precio(p_monto numeric, p_moneda text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE upper(coalesce(p_moneda, 'BOB'))
           WHEN 'BOB' THEN m || ' Bs'
           WHEN 'BRL' THEN 'R$ ' || replace(regexp_replace(m2, '\.00$', ''), '.', ',')
           WHEN 'ARS' THEN '$ ' || m
           WHEN 'USD' THEN 'US$ ' || m
           ELSE m || ' ' || upper(p_moneda) END
    FROM (SELECT rtrim(rtrim(round(coalesce(p_monto, 0), 2)::numeric(14, 2)::text, '0'), '.') AS m,
                 to_char(round(coalesce(p_monto, 0), 2), 'FM999999990.00') AS m2) x
$$;

-- Planes del bot de un país (por defecto Bolivia: así siguen funcionando las llamadas de antes)
DROP FUNCTION IF EXISTS bot_clima.wa_planes();
CREATE OR REPLACE FUNCTION bot_clima.wa_planes(p_pais text DEFAULT 'BO') RETURNS jsonb
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'id', p.id, 'nombre', p.nombre, 'subtitulo', p.subtitulo, 'dias', p.dias, 'monto', p.monto,
           'moneda', p.moneda, 'destacado', p.destacado, 'qr', p.qr IS NOT NULL,
           'qr_v', extract(epoch FROM p.updated_at)::bigint,
           'precio', bot_clima.fmt_precio(p.monto, p.moneda),
           'por_mes', CASE WHEN p.dias >= 60 THEN round(p.monto / (p.dias / 30.0)) END,
           'boton', left(p.nombre || ' · ' || bot_clima.fmt_precio(p.monto, p.moneda), 20)
         ) ORDER BY p.orden, p.id), '[]'::jsonb)
    FROM (SELECT x.* FROM bot_clima.planes x
           WHERE x.activo AND x.monto > 0 AND x.pais = coalesce(nullif(upper(trim(p_pais)), ''), 'BO')
           ORDER BY x.orden, x.id LIMIT 6) p
$$;

-- wa_cliente: igual que en 0031, con los planes del país del número y el país en la respuesta
DROP FUNCTION IF EXISTS bot_clima.wa_cliente(text, text, double precision, double precision, text, text, boolean, bigint);
CREATE OR REPLACE FUNCTION bot_clima.wa_cliente(
  p_telefono text, p_nombre text, p_lat double precision, p_lon double precision, p_codigo_invitado text,
  p_texto text DEFAULT NULL, p_consulta boolean DEFAULT false, p_conversacion bigint DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  v_tel      text := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
  v_r        jsonb;
  v_guardada boolean := false;
  v_nuevo    boolean := false;
  v_u        bot_clima.usuarios;
  v_pais     jsonb := bot_clima.wa_pais(p_telefono);
  v_planes   jsonb;
  v_elegido  jsonb;
  v_hoy      date := bot_clima.hoy();
  v_gracia   integer := GREATEST(bot_clima.cfg_num('gracia_consultas', 3)::int, 0);
  v_aviso    integer := GREATEST(bot_clima.cfg_num('aviso_plan_dias', 3)::int, 0);
  v_dias     integer;
  v_usadas   integer := 0;
  v_acceso   boolean := true;
  v_estado   text;
BEGIN
  IF length(v_tel) < 8 THEN RETURN NULL; END IF;
  v_planes := bot_clima.wa_planes(v_pais->>'codigo');

  IF nullif(trim(p_codigo_invitado), '') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM bot_clima.usuarios WHERE telefono = v_tel) THEN
    PERFORM bot_clima.registro_chat_guardar(v_tel, 'ESPERANDO_UBICACION', 'fc', NULL, NULL, p_codigo_invitado);
  END IF;

  IF p_lat IS NOT NULL AND p_lon IS NOT NULL THEN
    v_r := bot_clima.registrar_desde_chat(v_tel, nullif(trim(p_nombre), ''), p_lat, p_lon, NULL, 'pin', NULL);
    v_guardada := true;
    v_nuevo := coalesce((v_r->>'es_nuevo')::boolean, false);
  END IF;

  SELECT * INTO v_u FROM bot_clima.usuarios WHERE telefono = v_tel;

  -- Tocó el botón de un plan ("3 meses · 95 Bs"): queda el pedido (reemplaza al que tuviera pendiente)
  IF nullif(trim(p_texto), '') IS NOT NULL THEN
    SELECT e INTO v_elegido FROM jsonb_array_elements(v_planes) e WHERE lower(e->>'boton') = lower(trim(p_texto)) LIMIT 1;
    IF v_elegido IS NOT NULL THEN
      UPDATE bot_clima.pagos_pedidos SET estado = 'cancelado', resuelto_el = now()
       WHERE telefono = v_tel AND estado = 'pendiente';
      INSERT INTO bot_clima.pagos_pedidos (telefono, usuario_id, plan_id, monto, chatwoot_conversation_id)
      VALUES (v_tel, v_u.id, (v_elegido->>'id')::bigint, (v_elegido->>'monto')::numeric, p_conversacion);
    END IF;
  END IF;

  -- Estado del plan: activo | por_vencer | gracia | bloqueado | sin_registro
  IF v_u.id IS NULL THEN
    v_estado := 'sin_registro';
  ELSIF v_u.cortesia THEN
    v_estado := 'activo';
  ELSE
    v_dias := v_u.vence_el - v_hoy;
    IF v_dias >= 0 THEN
      v_estado := CASE WHEN v_dias <= v_aviso THEN 'por_vencer' ELSE 'activo' END;
    ELSE
      IF v_u.gracia_vence_el IS DISTINCT FROM v_u.vence_el THEN
        UPDATE bot_clima.usuarios SET gracia_usadas = 0, gracia_vence_el = vence_el WHERE id = v_u.id;
        v_u.gracia_usadas := 0;
      END IF;
      v_usadas := v_u.gracia_usadas;
      IF p_consulta THEN
        IF v_usadas < v_gracia THEN
          v_usadas := v_usadas + 1;
          UPDATE bot_clima.usuarios SET gracia_usadas = v_usadas WHERE id = v_u.id;
          v_estado := 'gracia';
        ELSE
          v_acceso := false;
          v_estado := 'bloqueado';
        END IF;
      ELSE
        v_estado := CASE WHEN v_usadas < v_gracia THEN 'gracia' ELSE 'bloqueado' END;
      END IF;
    END IF;
  END IF;

  IF p_consulta THEN
    INSERT INTO bot_clima.notif_clientes (telefono, ultima_consulta_el, conversacion)
    VALUES (v_tel, now(), p_conversacion)
    ON CONFLICT (telefono) DO UPDATE
      SET ultima_consulta_el = now(),
          conversacion = coalesce(EXCLUDED.conversacion, bot_clima.notif_clientes.conversacion);
  END IF;

  UPDATE bot_clima.notif_toques SET respondio_el = now()
   WHERE telefono = v_tel AND respondio_el IS NULL AND creado_el > now() - interval '6 hours';

  RETURN jsonb_build_object(
    'id', v_u.id, 'nombre', v_u.nombre, 'zona', v_u.zona, 'lat', v_u.latitud, 'lon', v_u.longitud,
    'ubicacion_guardada', v_guardada, 'nuevo', v_nuevo,
    'pais', v_pais,
    'plan', jsonb_build_object(
      'estado', v_estado, 'tipo', v_u.estado, 'vence_el', v_u.vence_el, 'dias_restantes', v_dias,
      'gracia_restante', GREATEST(v_gracia - v_usadas, 0), 'acceso', v_acceso, 'cortesia', coalesce(v_u.cortesia, false),
      'pendiente', EXISTS (SELECT 1 FROM bot_clima.pagos_pedidos WHERE telefono = v_tel AND estado = 'pendiente')),
    'planes', v_planes,
    'plan_elegido', v_elegido);
END $$;

-- ---------- Agente con IA ----------
CREATE TABLE IF NOT EXISTS bot_clima.wa_ia_mensajes (
  id         bigserial    PRIMARY KEY,
  telefono   varchar(20)  NOT NULL,
  rol        varchar(10)  NOT NULL CHECK (rol IN ('usuario', 'asistente')),
  texto      text         NOT NULL,
  voz        boolean      NOT NULL DEFAULT false,
  idioma     varchar(2),
  modelo     varchar(60),
  tokens     integer,
  ms         integer,
  error      text,
  creado_el  timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wa_ia_mensajes_tel ON bot_clima.wa_ia_mensajes (telefono, creado_el DESC);
CREATE INDEX IF NOT EXISTS idx_wa_ia_mensajes_fecha ON bot_clima.wa_ia_mensajes (creado_el DESC);
COMMENT ON TABLE bot_clima.wa_ia_mensajes IS 'Conversación del agente con IA del bot de WhatsApp (memoria, uso y revisión en el panel)';

CREATE TABLE IF NOT EXISTS bot_clima.wa_perfil_ia (
  telefono        varchar(20)  PRIMARY KEY,
  cultivo         varchar(40),
  siembra         date,
  notas           varchar(300),
  actualizado_el  timestamptz  NOT NULL DEFAULT now()
);
COMMENT ON TABLE bot_clima.wa_perfil_ia IS 'Lo que el agente con IA recuerda del cliente (cultivo, fecha de siembra)';

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden) VALUES
('ia_activa', 'true', 'booleano', 'ia', 'Agente con IA activo',
 'El bot responde con IA (Groq) lo que las reglas no entienden y las preguntas libres. Apagado = solo reglas, como antes.', 1),
('groq_api_key', '""', 'secreto', 'ia', 'Clave de Groq (API key)',
 'De console.groq.com → API Keys. Vacía = usa la variable GROQ_API_KEY del servidor.', 2),
('ia_modelo', '"openai/gpt-oss-120b"', 'texto', 'ia', 'Modelo de IA',
 'Modelo de Groq para conversar (ej. openai/gpt-oss-120b, openai/gpt-oss-20b).', 3),
('ia_limite_diario', '30', 'numero', 'ia', 'Mensajes con IA por cliente al día',
 'Después de este límite responde el bot de reglas hasta el día siguiente.', 4),
('ia_voz', 'true', 'booleano', 'ia', 'Entender notas de voz',
 'Las notas de voz se pasan a texto (Whisper en Groq) y se responden como un mensaje escrito.', 5),
('ia_instrucciones', '""', 'texto_largo', 'ia', 'Instrucciones extra para la IA',
 'Lo que quieras que la IA sepa o haga siempre (promociones, zonas, tono). Opcional.', 6)
ON CONFLICT DO NOTHING;
