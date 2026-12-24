'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { NativeSelect } from '@/components/ui/input';
import { cambiarPaisUsuario } from '@/app/panel/(app)/paises/actions';

/** País con el que el bot atiende al cliente: vacío = según su número */
export function CambiarPais({ usuarioId, actual, detectado, paises }: {
  usuarioId: number; actual: string | null; detectado: string;
  paises: { codigo: string; nombre: string; bandera: string }[];
}) {
  const [pend, iniciar] = useTransition();
  const nombre = (c: string) => { const p = paises.find((x) => x.codigo === c); return p ? `${p.bandera} ${p.nombre}` : c; };
  return (
    <NativeSelect
      aria-label="País del bot para este cliente"
      className="h-10 w-auto min-w-44 text-sm"
      defaultValue={actual ?? ''}
      disabled={pend}
      onChange={(e) => {
        const v = e.target.value;
        iniciar(async () => {
          const r = await cambiarPaisUsuario(usuarioId, v);
          if (r.ok) toast.success(r.mensaje); else toast.error(r.error);
        });
      }}
    >
      <option value="">{detectado ? `Según su número (${nombre(detectado)})` : "Según su número"}</option>
      {paises.map((p) => <option key={p.codigo} value={p.codigo}>{p.bandera} {p.nombre}</option>)}
    </NativeSelect>
  );
}
