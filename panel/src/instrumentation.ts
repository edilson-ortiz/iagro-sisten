/**
 * Al iniciar el servidor: arranca el trabajador de difusiones (envíos programados y estados).
 * Llama cada 15 s a /panel/api/trabajador dentro del mismo proceso, con un token aleatorio que
 * solo conoce este proceso (así ese endpoint no se puede disparar desde afuera).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { arrancarTrabajador } = await import('./instrumentation-node');
    arrancarTrabajador();
  }
}
