'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requerirSesion } from '@/lib/auth';
import { query, registrarLog, sql } from '@/lib/db';
import type { Resultado } from '@/app/panel/(app)/usuarios/actions';

const esquemaPais = z.object({
  codigo: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, 'El código del país son 2 letras (BO, BR, AR…)'),
  nombre: z.string().trim().min(2, 'Falta el nombre').max(40),
  bandera: z.string().trim().max(8).default(''),
  prefijo: z.string().trim().regex(/^\d{1,4}$/, 'El prefijo son 1 a 4 números, sin + (ej. 55)'),
  idioma: z.enum(['es', 'pt']),
  moneda: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, 'La moneda es un código de 3 letras (BOB, BRL, ARS, USD)'),
  pago_texto: z.string().trim().max(600).default(''),
  activo: z.boolean(),
});

export async function guardarPais(entrada: z.input<typeof esquemaPais>, nuevo = false): Promise<Resultado> {
  const sesion = await requerirSesion();
  const d = esquemaPais.safeParse(entrada);
  if (!d.success) return { ok: false, error: d.error.issues[0]?.message ?? 'Datos inválidos' };
  const p = d.data;
  if (p.codigo === 'BO' && !p.activo) return { ok: false, error: 'Bolivia es el país de siempre: no se puede desactivar.' };
  try {
    const [otro] = await query<{ codigo: string }>(sql`SELECT codigo FROM bot_clima.paises WHERE prefijo = ${p.prefijo} AND codigo <> ${p.codigo}`);
    if (otro) return { ok: false, error: `El prefijo ${p.prefijo} ya es de ${otro.codigo}.` };
    if (nuevo) {
      const [ya] = await query<{ codigo: string }>(sql`SELECT codigo FROM bot_clima.paises WHERE codigo = ${p.codigo}`);
      if (ya) return { ok: false, error: `Ya existe el país ${p.codigo}.` };
      await query(sql`INSERT INTO bot_clima.paises (codigo, nombre, bandera, prefijo, idioma, moneda, pago_texto, activo, orden)
                      VALUES (${p.codigo}, ${p.nombre}, ${p.bandera}, ${p.prefijo}, ${p.idioma}, ${p.moneda}, ${p.pago_texto || null}, ${p.activo},
                              (SELECT coalesce(max(orden), 0) + 1 FROM bot_clima.paises))`);
    } else {
      await query(sql`UPDATE bot_clima.paises SET nombre = ${p.nombre}, bandera = ${p.bandera}, prefijo = ${p.prefijo}, idioma = ${p.idioma},
                      moneda = ${p.moneda}, pago_texto = ${p.pago_texto || null}, activo = ${p.activo}, updated_at = now() WHERE codigo = ${p.codigo}`);
    }
    await registrarLog('info', 'panel:paises', nuevo ? 'País creado' : 'País editado', { ...p, admin: sesion.usuario });
    revalidatePath('/panel/paises');
    return { ok: true, mensaje: nuevo ? `${p.nombre} agregado.` : `${p.nombre} guardado.` };
  } catch (err) {
    return { ok: false, error: `No se pudo guardar: ${(err as Error).message}` };
  }
}

export async function agregarNumeroPrueba(numero: string, pais: string, nota: string): Promise<Resultado> {
  const sesion = await requerirSesion();
  const n = numero.replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(n)) return { ok: false, error: 'El número va con código de país y sin +, ej. 59167816051.' };
  const codigo = pais.trim().toUpperCase();
  try {
    await query(sql`INSERT INTO bot_clima.wa_numeros_prueba (numero, pais, nota) VALUES (${n}, ${codigo}, ${nota.trim().slice(0, 80) || null})
                    ON CONFLICT (numero) DO UPDATE SET pais = EXCLUDED.pais, nota = EXCLUDED.nota`);
    await registrarLog('info', 'panel:paises', 'Número de prueba', { numero: n, pais: codigo, admin: sesion.usuario });
    revalidatePath('/panel/paises');
    return { ok: true, mensaje: `Listo: el bot atiende a ${n} como ${codigo}.` };
  } catch (err) {
    return { ok: false, error: `No se pudo guardar: ${(err as Error).message}` };
  }
}

export async function quitarNumeroPrueba(numero: string): Promise<Resultado> {
  const sesion = await requerirSesion();
  await query(sql`DELETE FROM bot_clima.wa_numeros_prueba WHERE numero = ${numero.replace(/\D/g, '')}`);
  await registrarLog('info', 'panel:paises', 'Número de prueba quitado', { numero, admin: sesion.usuario });
  revalidatePath('/panel/paises');
  return { ok: true, mensaje: 'Número quitado: vuelve a su país por el prefijo.' };
}

/** País puesto a mano para un cliente (vacío = según su número) */
export async function cambiarPaisUsuario(usuarioId: number, pais: string): Promise<Resultado> {
  const sesion = await requerirSesion();
  if (!Number.isInteger(usuarioId) || usuarioId <= 0) return { ok: false, error: 'Usuario inválido.' };
  const codigo = pais.trim().toUpperCase();
  if (codigo && !/^[A-Z]{2}$/.test(codigo)) return { ok: false, error: 'País inválido.' };
  await query(sql`UPDATE bot_clima.usuarios SET pais = ${codigo || null} WHERE id = ${usuarioId}`);
  await registrarLog('info', 'panel:paises', 'País del cliente', { usuarioId, pais: codigo || 'según el número', admin: sesion.usuario });
  revalidatePath(`/panel/usuarios/${usuarioId}`);
  return { ok: true, mensaje: codigo ? `País del cliente: ${codigo}.` : 'El país vuelve a salir del número.' };
}
