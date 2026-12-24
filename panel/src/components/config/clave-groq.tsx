'use client';

import { useState, useTransition } from 'react';
import { KeyRoundIcon, Loader2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { guardarClaveGroq } from '@/app/panel/(app)/configuracion/actions';

/** Clave de Groq: se prueba con Groq antes de guardarla y nunca vuelve al navegador (solo sus 4 últimas letras) */
export function ClaveGroq({ fin }: { fin: string }) {
  const [clave, setClave] = useState('');
  const [pendiente, iniciar] = useTransition();
  const guardar = (valor: string) => iniciar(async () => {
    const r = await guardarClaveGroq(valor);
    if (r.ok) { toast.success(r.mensaje); setClave(''); } else toast.error(r.error);
  });
  return (
    <div className="mt-6 grid gap-2 rounded-xl border p-4">
      <Label htmlFor="groq-clave" className="flex items-center gap-2"><KeyRoundIcon className="size-4" /> Clave de Groq (API key)</Label>
      <p className="text-sm text-muted-foreground">
        {fin ? <>Configurada: termina en <strong className="font-mono">…{fin}</strong>.</> : <span className="text-estado-aviso">Sin clave: el bot responde solo con reglas.</span>}
        {' '}Créala gratis en console.groq.com → API Keys.
      </p>
      <div className="flex flex-wrap gap-2">
        <Input id="groq-clave" type="password" autoComplete="off" placeholder="gsk_…" className="max-w-md" value={clave} onChange={(e) => setClave(e.target.value)} />
        <Button disabled={!clave.trim() || pendiente} onClick={() => guardar(clave)}>{pendiente && <Loader2Icon className="animate-spin" />} Probar y guardar</Button>
      </div>
    </div>
  );
}
