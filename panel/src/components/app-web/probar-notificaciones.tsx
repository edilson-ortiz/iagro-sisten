'use client';

import { useEffect, useState, useTransition } from 'react';
import { BellRingIcon, CopyIcon, ExternalLinkIcon, Loader2Icon, MessageCircleIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { enlaceActivacion, probarAlertaPush, probarInvitacionWa } from '@/app/panel/(app)/app-web/actions';

const GUARDADO = 'iagro-numero-prueba';

/**
 * Probar todo el recorrido con un número (el tuyo): 1) la invitación por WhatsApp, 2) la página de activación
 * y 3) una alerta con el pronóstico real de mañana. El número queda guardado en este navegador.
 */
export function ProbarNotificaciones() {
  const [numero, setNumero] = useState('');
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [, iniciar] = useTransition();

  useEffect(() => { setNumero(localStorage.getItem(GUARDADO) ?? ''); }, []);
  const cambiar = (v: string) => { setNumero(v); localStorage.setItem(GUARDADO, v); };

  const correr = (quien: string, fn: () => Promise<void>) => {
    setOcupado(quien);
    iniciar(async () => {
      try { await fn(); } catch (err) { toast.error(`No se pudo: ${(err as Error).message}`); } finally { setOcupado(null); }
    });
  };

  const invitacion = () => correr('invitacion', async () => {
    const r = await probarInvitacionWa(numero);
    if (r.ok) toast.success(r.mensaje); else toast.error(r.error);
  });

  const alerta = (modo: 'directo' | 'pantalla' | 'pagina') => correr(`alerta-${modo}`, async () => {
    const r = await probarAlertaPush(numero, modo);
    if (r.ok) toast.success(r.mensaje); else toast.error(r.error);
  });

  const pagina = (copiar: boolean) => correr(copiar ? 'copiar' : 'pagina', async () => {
    const r = await enlaceActivacion(numero);
    if (!r.ok) { toast.error(r.error); return; }
    if (copiar) {
      await navigator.clipboard.writeText(r.url);
      toast.success('Enlace copiado. Ábrelo en el celular de ese número.');
    } else {
      window.open(r.url, '_blank', 'noopener');
    }
  });

  const sin = !numero.trim() || ocupado !== null;
  const Icono = ({ q, I }: { q: string; I: typeof BellRingIcon }) => (ocupado === q ? <Loader2Icon className="animate-spin" /> : <I />);

  return (
    <div className="grid gap-5">
      <div className="grid max-w-xs gap-1.5">
        <Label htmlFor="np-numero">Tu número de WhatsApp</Label>
        <Input id="np-numero" inputMode="tel" placeholder="67816051" value={numero} onChange={(e) => cambiar(e.target.value)} />
      </div>

      <ol className="grid gap-3 md:grid-cols-3">
        <li className="grid content-between gap-3 rounded-xl border p-4">
          <div>
            <p className="font-medium">1. Invitación por WhatsApp</p>
            <p className="mt-1 text-sm text-muted-foreground">La imagen con el botón “Activar alertas”. Escríbele antes algo al bot desde ese número (WhatsApp solo deja enviar dentro de las 24 h).</p>
          </div>
          <Button variant="outline" disabled={sin} onClick={invitacion}><Icono q="invitacion" I={MessageCircleIcon} /> Enviar invitación</Button>
        </li>
        <li className="grid content-between gap-3 rounded-xl border p-4">
          <div>
            <p className="font-medium">2. Página de activación</p>
            <p className="mt-1 text-sm text-muted-foreground">La que abre el botón. Ábrela en el celular de ese número y toca “Activar”: te llega la bienvenida.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={sin} onClick={() => pagina(false)}><Icono q="pagina" I={ExternalLinkIcon} /> Abrir</Button>
            <Button variant="ghost" disabled={sin} onClick={() => pagina(true)}><Icono q="copiar" I={CopyIcon} /> Copiar enlace</Button>
          </div>
        </li>
        <li className="grid content-between gap-3 rounded-xl border p-4">
          <div>
            <p className="font-medium">3. Alerta de prueba</p>
            <p className="mt-1 text-sm text-muted-foreground">Con el pronóstico real de mañana de su lote, aunque no llueva. Envía una de cada modo y compara al tocarla. Solo cambia esta prueba, no lo que reciben los clientes.</p>
          </div>
          <div className="grid gap-2">
            <Button disabled={sin} onClick={() => alerta('pagina')}><Icono q="alerta-pagina" I={BellRingIcon} /> Alerta · Página del pronóstico</Button>
            <Button variant="outline" disabled={sin} onClick={() => alerta('directo')}><Icono q="alerta-directo" I={BellRingIcon} /> Alerta · Directo (1 toque)</Button>
            <Button variant="outline" disabled={sin} onClick={() => alerta('pantalla')}><Icono q="alerta-pantalla" I={BellRingIcon} /> Alerta · Pantalla verde</Button>
          </div>
        </li>
      </ol>
    </div>
  );
}
