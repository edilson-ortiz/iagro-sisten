-- =====================================================================
-- 0039 · App IAGRO en Google Play: com.iagro360.app (solo si todavía está vacío)
-- =====================================================================

UPDATE bot_clima.configuracion SET valor = '"https://play.google.com/store/apps/details?id=com.iagro360.app"'
 WHERE clave = 'app_play_url' AND coalesce(valor #>> '{}', '') = '';

UPDATE bot_clima.configuracion SET valor = '"com.iagro360.app"'
 WHERE clave = 'app_paquete_android' AND coalesce(valor #>> '{}', '') = '';
