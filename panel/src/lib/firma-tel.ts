import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Firma de los enlaces personales de cada número (página de alertas y pronóstico: /alertas/{tel}?k=firma).
 * Impide que alguien cambie el número del enlace y vea lo de otro.
 * La semilla "chat-web:" se mantiene para que los enlaces ya enviados sigan funcionando.
 */

export const telefonoValido = (t: string) => /^\d{8,15}$/.test(t);

function secreto() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET debe tener al menos 32 caracteres (ver .env.example).');
  return s;
}

export const firmaTel = (tel: string) => createHmac('sha256', secreto()).update(`chat-web:${tel}`).digest('base64url').slice(0, 12);

export function firmaValida(tel: string, k: string | null | undefined) {
  if (!telefonoValido(tel) || !k) return false;
  const esperado = Buffer.from(firmaTel(tel));
  const dado = Buffer.from(k);
  return esperado.length === dado.length && timingSafeEqual(esperado, dado);
}

/** Página de alertas del número (relativa: el sitio público es parte de esta misma app) */
export const rutaAlertas = (telefono: string) => {
  const tel = telefono.replace(/\D/g, '');
  return `/alertas/${tel}?k=${firmaTel(tel)}`;
};
