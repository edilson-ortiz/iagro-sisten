-- =====================================================================
-- 0037 · El QR del plan con versión: WhatsApp (Meta) guarda la imagen por su dirección, así que al cambiar
-- el QR en el panel seguía mandando el viejo. wa_planes devuelve qr_v (cambia en cada UPDATE del plan) y el
-- bot lo agrega a la dirección (?v=…), así Meta descarga el QR nuevo.
-- =====================================================================

CREATE OR REPLACE FUNCTION bot_clima.wa_planes() RETURNS jsonb
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'id', p.id, 'nombre', p.nombre, 'subtitulo', p.subtitulo, 'dias', p.dias, 'monto', p.monto,
           'moneda', p.moneda, 'destacado', p.destacado, 'qr', p.qr IS NOT NULL,
           'qr_v', extract(epoch FROM p.updated_at)::bigint,
           'precio', p.precio || CASE WHEN p.moneda = 'BOB' THEN ' Bs' ELSE ' ' || p.moneda END,
           'por_mes', CASE WHEN p.dias >= 60 THEN round(p.monto / (p.dias / 30.0)) END,
           'boton', left(p.nombre || ' · ' || p.precio || CASE WHEN p.moneda = 'BOB' THEN ' Bs' ELSE ' ' || p.moneda END, 20)
         ) ORDER BY p.orden, p.id), '[]'::jsonb)
    FROM (SELECT x.*, rtrim(rtrim(x.monto::text, '0'), '.') AS precio
            FROM bot_clima.planes x WHERE x.activo AND x.monto > 0 ORDER BY x.orden, x.id LIMIT 6) p
$$;
