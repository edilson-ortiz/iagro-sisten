'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { CopyIcon, RefreshCwIcon, SendIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eliminarPlantilla, sincronizarConChatwoot } from '@/app/panel/(app)/plantillas/actions';

export function AccionesPlantilla({ nombre, idioma, id, aprobada }: { nombre: string; idioma: string; id: string; aprobada: boolean }) {
  const [confirmar, setConfirmar] = useState(false);
  const [pend, iniciar] = useTransition();
  const borrar = () => iniciar(async () => {
    const r = await eliminarPlantilla(nombre, idioma, id);
    if (r.ok) { toast.success(r.mensaje); setConfirmar(false); } else toast.error(r.error);
  });
  return (
    <div className="flex flex-wrap gap-1">
      {aprobada && (
        <Button variant="outline" size="sm" asChild>
          <Link href="/panel/campanas/nueva"><SendIcon /> Difundir</Link>
        </Button>
      )}
      <Button variant="ghost" size="sm" asChild>
        <Link href={`/panel/plantillas/nueva?copiar=${encodeURIComponent(nombre)}&idioma=${encodeURIComponent(idioma)}`} aria-label={`Duplicar ${nombre}`}>
          <CopyIcon /> Duplicar
        </Link>
      </Button>
      <Button variant="ghost" size="sm" onClick={() => setConfirmar(true)} aria-label={`Eliminar ${nombre}`}>
        <Trash2Icon />
      </Button>
      <Dialog open={confirmar} onOpenChange={setConfirmar}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar «{nombre}»?</DialogTitle>
            <DialogDescription>
              Se borra de Meta y ya no se podrá enviar. Meta no deja crear otra con el mismo nombre durante 30 días.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmar(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={borrar} disabled={pend}><Trash2Icon /> {pend ? 'Eliminando…' : 'Eliminar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function SincronizarChatwoot() {
  const [pend, iniciar] = useTransition();
  return (
    <Button variant="outline" disabled={pend} onClick={() => iniciar(async () => {
      const r = await sincronizarConChatwoot();
      if (r.ok) toast.success(r.mensaje); else toast.error(r.error);
    })}>
      <RefreshCwIcon className={pend ? 'animate-spin' : ''} /> Copiar a Chatwoot
    </Button>
  );
}
