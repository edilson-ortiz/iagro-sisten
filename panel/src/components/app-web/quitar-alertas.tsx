'use client';

import { useTransition } from 'react';
import { BellOffIcon, Loader2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { quitarAlertas } from '@/app/panel/(app)/app-web/actions';

export function QuitarAlertas({ telefono }: { telefono: string }) {
  const [pendiente, iniciar] = useTransition();
  return (
    <Button variant="ghost" size="sm" disabled={pendiente} title="Quitar sus alertas"
      onClick={() => {
        if (!window.confirm('¿Quitar las alertas de este número? Dejará de recibirlas hasta que las active de nuevo.')) return;
        iniciar(async () => { const r = await quitarAlertas(telefono); if (r.ok) toast.success(r.mensaje); else toast.error(r.error); });
      }}>
      {pendiente ? <Loader2Icon className="animate-spin" /> : <BellOffIcon />} Quitar
    </Button>
  );
}
