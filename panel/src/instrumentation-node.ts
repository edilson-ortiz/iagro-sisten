import { randomBytes } from 'node:crypto';

/** Parte de instrumentation.ts que solo corre en Node (el middleware se compila para edge y no tiene node:crypto) */
export function arrancarTrabajador() {
  process.env.TRABAJADOR_TOKEN = randomBytes(24).toString('hex');

  const url = `http://127.0.0.1:${process.env.PORT || 3000}/panel/api/trabajador`;
  const ciclo = async () => {
    try {
      await fetch(url, {
        method: 'POST',
        headers: { 'x-trabajador': process.env.TRABAJADOR_TOKEN! },
        signal: AbortSignal.timeout(120_000),
      });
    } catch {
      // el servidor todavía arranca o está ocupado: se reintenta en el próximo ciclo
    }
  };
  setTimeout(() => { void ciclo(); setInterval(ciclo, 15_000); }, 10_000);
}
