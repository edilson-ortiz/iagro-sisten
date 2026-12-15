'use client';

import { useState, useTransition } from 'react';
import { CloudSunIcon, Loader2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label, NativeSelect } from '@/components/ui/input';
import { enviarPronosticoATodos } from '@/app/panel/(app)/app-web/actions';

type Para = 'todos' | 'vigentes' | 'pagados';

/** A cada suscrito, su propio pronóstico (de su lote; sin ubicación, el de Santa Cruz), llueva o no */
export function EnviarPronostico({ cantidades }: { cantidades: Record<Para, number> }) {
  const [dia, setDia] = useState<'hoy' | 'manana'>('manana');
  const [para, setPara] = useState<Para>('todos');
  const [pendiente, iniciar] = useTransition();
  const n = cantidades[para];

  const enviar = () => {
    if (!window.confirm(`¿Enviar el pronóstico de ${dia === 'hoy' ? 'hoy' : 'mañana'} a ${n} persona(s)? A cada una le llega el de su lote.`)) return;
    iniciar(async () => {
      const r = await enviarPronosticoATodos(dia, para);
      if (r.ok) toast.success(r.mensaje); else toast.error(r.error);
    });
  };

  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="ep-dia">Pronóstico de</Label>
        <NativeSelect id="ep-dia" value={dia} onChange={(e) => setDia(e.target.value as 'hoy' | 'manana')}>
          <option value="manana">Mañana</option>
          <option value="hoy">Hoy</option>
        </NativeSelect>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="ep-para">A quién</Label>
        <NativeSelect id="ep-para" value={para} onChange={(e) => setPara(e.target.value as Para)}>
          <option value="todos">Todos los suscritos ({cantidades.todos})</option>
          <option value="vigentes">Con plan vigente ({cantidades.vigentes})</option>
          <option value="pagados">Con plan pagado o cortesía ({cantidades.pagados})</option>
        </NativeSelect>
      </div>
      <Button disabled={pendiente || n === 0} onClick={enviar}>
        {pendiente ? <Loader2Icon className="animate-spin" /> : <CloudSunIcon />} Enviar pronóstico ahora
      </Button>
    </div>
  );
}
