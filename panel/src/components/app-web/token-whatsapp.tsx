'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2Icon, KeyRoundIcon, Loader2Icon, SaveIcon, TriangleAlertIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { guardarTokenWhatsapp } from '@/app/panel/(app)/app-web/actions';

/** Token de la API de WhatsApp: con él, la invitación sale con imagen y botón. Nunca se muestra el guardado. */
export function TokenWhatsapp({ guardado }: { guardado: boolean }) {
  const [token, setToken] = useState('');
  const [editar, setEditar] = useState(!guardado);
  const [pendiente, iniciar] = useTransition();

  const guardar = () => iniciar(async () => {
    const r = await guardarTokenWhatsapp(token);
    if (r.ok) { toast.success(r.mensaje); setToken(''); setEditar(false); } else toast.error(r.error);
  });

  return (
    <div className="grid gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <KeyRoundIcon className="size-4" />
        <span className="font-medium">Token de WhatsApp</span>
        {guardado ? (
          <span className="inline-flex items-center gap-1 text-sm text-estado-pagado"><CheckCircle2Icon className="size-4" /> Guardado</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-sm text-estado-aviso"><TriangleAlertIcon className="size-4" /> Falta: sin él, la invitación sale como texto con enlace (por Chatwoot)</span>
        )}
        {guardado && !editar && <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setEditar(true)}>Cambiar</Button>}
      </div>
      {editar && (
        <div className="grid gap-1.5">
          <Label htmlFor="tw-token">Pega el token (el mismo de la credencial “WhatsApp API” de n8n, sin la palabra Bearer)</Label>
          <div className="flex flex-wrap gap-2">
            <Input id="tw-token" type="password" autoComplete="off" className="min-w-0 flex-1" placeholder="EAA…" value={token} onChange={(e) => setToken(e.target.value)} />
            <Button disabled={!token.trim() || pendiente} onClick={guardar}>{pendiente ? <Loader2Icon className="animate-spin" /> : <SaveIcon />} Guardar</Button>
            {guardado && <Button variant="ghost" onClick={() => setEditar(false)}>Cancelar</Button>}
          </div>
        </div>
      )}
    </div>
  );
}
