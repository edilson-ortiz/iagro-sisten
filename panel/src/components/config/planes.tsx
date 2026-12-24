'use client';

import { useRef, useState, useTransition } from 'react';
import { Loader2Icon, PencilIcon, PlusIcon, QrCodeIcon, StarIcon, TrashIcon, UploadIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, NativeSelect } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { guardarPlan, quitarQrPlan } from '@/app/panel/(app)/configuracion/actions';
import type { PlanFila } from '@/lib/datos-config';
import { fmtMonto } from '@/lib/utils';

type Form = {
  id?: number; nombre: string; descripcion: string; dias: string; monto: string; moneda: string; activo: boolean; orden: string; tokens_mes: string;
  destacado: boolean; subtitulo: string; pais: string; tiene_qr?: boolean; version?: string;
};
export type PaisOpcion = { codigo: string; nombre: string; bandera: string; moneda: string };
const vacio: Form = { nombre: '', descripcion: '', dias: '30', monto: '0', moneda: 'BOB', activo: true, orden: '0', tokens_mes: '', destacado: false, subtitulo: '', pais: 'BO' };

/** Igual que bot_clima.fmt_precio: así se ve el precio en el botón de WhatsApp */
function precioBoton(monto: string, moneda: string) {
  const n = Number(monto) || 0;
  const txt = (Number.isInteger(n) ? String(n) : n.toFixed(2));
  switch (moneda) {
    case 'BOB': return `${txt} Bs`;
    case 'BRL': return `R$ ${txt.replace('.', ',')}`;
    case 'ARS': return `$ ${txt}`;
    case 'USD': return `US$ ${txt}`;
    default: return `${txt} ${moneda}`;
  }
}

const urlQr = (id: number, version?: string) => `/panel/api/whatsapp/qr/${id}?v=${version ?? ''}`;

/**
 * Achica la imagen en el navegador antes de subirla (las fotos del celular pesan varios MB):
 * máx. 1000 px de lado, JPG de buena calidad sobre fondo blanco. Un QR se sigue leyendo perfecto.
 */
async function achicar(archivo: File): Promise<Blob> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, mal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => mal(new Error('No se pudo leer la imagen'));
      i.src = url;
    });
    const escala = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(img.naturalWidth * escala);
    lienzo.height = Math.round(img.naturalHeight * escala);
    const ctx = lienzo.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    return await new Promise<Blob>((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo preparar la imagen'))), 'image/jpeg', 0.92));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function Planes({ planes, paises = [] }: { planes: PlanFila[]; paises?: PaisOpcion[] }) {
  const [form, setForm] = useState<Form | null>(null);
  const [pendiente, iniciar] = useTransition();
  const archivoQr = useRef<HTMLInputElement>(null);
  const varios = paises.length > 1;
  const grupos = varios
    ? paises.map((pais) => ({ pais, lista: planes.filter((p) => p.pais === pais.codigo) }))
        .filter((g) => g.lista.length > 0 || g.pais.codigo === 'BO' || paises.length <= 4)
    : [{ pais: paises[0], lista: planes }];

  function subirQr(archivo: File | undefined) {
    if (!form?.id || !archivo) return;
    iniciar(async () => {
      try {
        const datos = new FormData();
        datos.set('qr', await achicar(archivo), 'qr.jpg');
        const res = await fetch(`/panel/api/planes/${form.id}/qr`, { method: 'POST', body: datos });
        const r = (await res.json().catch(() => ({ ok: false, error: `El servidor respondió ${res.status}` }))) as { ok: boolean; mensaje?: string; error?: string };
        if (r.ok) { toast.success(r.mensaje ?? 'QR guardado.'); setForm({ ...form, tiene_qr: true, version: String(Date.now()) }); } else toast.error(r.error ?? 'No se pudo subir el QR.');
      } catch (e) {
        toast.error(`No se pudo subir el QR: ${(e as Error).message}`);
      }
      if (archivoQr.current) archivoQr.current.value = '';
    });
  }

  function quitarQr() {
    if (!form?.id) return;
    iniciar(async () => {
      try {
        const r = await quitarQrPlan(form.id!);
        if (r.ok) { toast.success(r.mensaje); setForm({ ...form, tiene_qr: false }); } else toast.error(r.error);
      } catch (e) {
        toast.error(`No se pudo quitar el QR: ${(e as Error).message}`);
      }
    });
  }

  function guardar() {
    if (!form) return;
    iniciar(async () => {
      try {
        const r = await guardarPlan({ ...form, dias: form.dias, monto: form.monto, orden: form.orden });
        if (r.ok) { toast.success(r.mensaje); setForm(null); } else toast.error(r.error);
      } catch (e) {
        toast.error(`No se pudo guardar el plan: ${(e as Error).message}. Recarga la página (Ctrl + Shift + R) e intenta de nuevo.`);
      }
    });
  }

  return (
    <div className="grid gap-3">
      {grupos.map(({ pais, lista }) => (
      <div key={pais?.codigo ?? 'x'} className="grid gap-2">
      {varios && pais && (
        <p className="mt-2 flex items-center gap-2 text-sm font-semibold">
          <span aria-hidden>{pais.bandera}</span> {pais.nombre} <span className="font-normal text-muted-foreground">· {pais.moneda}</span>
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map((p) => (
          <div key={p.id} className="flex flex-col gap-2 rounded-xl border p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium">{p.nombre}</p>
                {p.subtitulo && <p className="text-xs font-medium text-primary">{p.subtitulo}</p>}
                {p.descripcion && <p className="text-xs text-muted-foreground">{p.descripcion}</p>}
              </div>
              <div className="flex flex-col items-end gap-1">
                {p.destacado && <Badge variant="pagado"><StarIcon className="size-3" /> Recomendado</Badge>}
                {!p.activo && <Badge variant="neutro">Inactivo</Badge>}
              </div>
            </div>
            <p className="text-2xl font-semibold tabular-nums">{fmtMonto(p.monto, p.moneda)}</p>
            <p className="text-sm text-muted-foreground">{p.tokens_mes != null ? `${p.tokens_mes} tokens/mes` : 'Tokens: límite general'}</p>
            <p className="text-sm text-muted-foreground">{p.dias} días · {p.pagos} pago{p.pagos === 1 ? '' : 's'} registrado{p.pagos === 1 ? '' : 's'}</p>
            {p.activo && p.monto > 0 && (
              p.tiene_qr
                // eslint-disable-next-line @next/next/no-img-element
                ? <div className="flex items-center gap-2 text-sm text-estado-pagado"><img src={urlQr(p.id, p.version)} alt="" className="size-10 rounded border bg-white" /> QR de pago cargado</div>
                : <p className="flex items-center gap-1.5 text-sm text-estado-aviso"><QrCodeIcon className="size-4" /> Falta el QR de pago</p>
            )}
            <Button variant="outline" size="sm" className="mt-auto self-start" onClick={() => setForm({
              id: p.id, nombre: p.nombre, descripcion: p.descripcion ?? '', dias: String(p.dias), monto: String(p.monto),
              moneda: p.moneda, activo: p.activo, orden: String(p.orden), tokens_mes: p.tokens_mes != null ? String(p.tokens_mes) : '',
              destacado: p.destacado, subtitulo: p.subtitulo ?? '', pais: p.pais, tiene_qr: p.tiene_qr, version: p.version,
            })}>
              <PencilIcon /> Editar
            </Button>
          </div>
        ))}
        <button
          onClick={() => setForm({ ...vacio, pais: pais?.codigo ?? 'BO', moneda: pais?.moneda ?? 'BOB', orden: String(lista.length + 1) })}
          className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <PlusIcon className="size-5" /> Nuevo plan{varios && pais ? ` (${pais.nombre})` : ''}
        </button>
      </div>
      </div>
      ))}
      {planes.some((p) => p.monto === 0 && p.activo) && (
        <p className="text-sm text-estado-aviso">⚠️ Hay planes con monto 0. Edítalos para poner el precio real.</p>
      )}

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form?.id ? 'Editar plan' : 'Nuevo plan'}</DialogTitle></DialogHeader>
          {form && (
            <div className="grid gap-4">
              {paises.length > 1 && (
                <div className="grid gap-2">
                  <Label htmlFor="p-pais">País</Label>
                  <NativeSelect id="p-pais" value={form.pais} onChange={(e) => {
                    const ps = paises.find((x) => x.codigo === e.target.value);
                    setForm({ ...form, pais: e.target.value, moneda: ps?.moneda ?? form.moneda });
                  }}>
                    {paises.map((ps) => <option key={ps.codigo} value={ps.codigo}>{ps.bandera} {ps.nombre}</option>)}
                  </NativeSelect>
                  <p className="text-xs text-muted-foreground">El bot solo ofrece este plan (y su QR) a los clientes de ese país.</p>
                </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="p-nombre">Nombre</Label>
                <Input id="p-nombre" value={form.nombre} placeholder="Ej: Mensual, Trimestral" onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="p-sub">Subtítulo en la imagen de planes (opcional)</Label>
                <Input id="p-sub" maxLength={60} value={form.subtitulo} placeholder="Ej: Toda tu campaña" onChange={(e) => setForm({ ...form, subtitulo: e.target.value })} />
                <p className="text-xs text-muted-foreground">Botón en WhatsApp: «{`${form.nombre || 'Nombre'} · ${precioBoton(form.monto, form.moneda)}`.slice(0, 20)}» (máx. 20 caracteres: usa un nombre corto).</p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="p-desc">Descripción (opcional)</Label>
                <Input id="p-desc" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="p-dias">Días</Label>
                  <Input id="p-dias" type="number" min={1} value={form.dias} onChange={(e) => setForm({ ...form, dias: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="p-monto">Monto</Label>
                  <Input id="p-monto" type="number" min={0} step="0.5" value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="p-moneda">Moneda</Label>
                  <Input id="p-moneda" maxLength={3} value={form.moneda} onChange={(e) => setForm({ ...form, moneda: e.target.value.toUpperCase() })} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="p-tokens">Tokens por mes (mensajes salientes)</Label>
                <Input id="p-tokens" type="number" min={0} className="max-w-40" placeholder="General" value={form.tokens_mes} onChange={(e) => setForm({ ...form, tokens_mes: e.target.value })} />
                <p className="text-xs text-muted-foreground">Vacío = usa el límite general de Configuración → Suscripción. No se acumulan entre meses.</p>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">Plan activo</p>
                  <p className="text-xs text-muted-foreground">Los inactivos no aparecen al marcar un pago.</p>
                </div>
                <Switch checked={form.activo} onChange={(v) => setForm({ ...form, activo: v })} label="Plan activo" />
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">Recomendado</p>
                  <p className="text-xs text-muted-foreground">Se resalta en la imagen de planes del bot. Solo uno.</p>
                </div>
                <Switch checked={form.destacado} onChange={(v) => setForm({ ...form, destacado: v })} label="Recomendado" />
              </div>
              <div className="grid gap-2 rounded-lg border p-3">
                <p className="text-sm font-medium">QR de pago</p>
                {form.id ? (
                  <div className="flex items-center gap-3">
                    {form.tiene_qr
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={urlQr(form.id, form.version)} alt="QR del plan" className="size-24 rounded border bg-white object-contain" />
                      : <div className="flex size-24 items-center justify-center rounded border border-dashed text-muted-foreground"><QrCodeIcon className="size-8" /></div>}
                    <div className="grid gap-2">
                      <input ref={archivoQr} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => subirQr(e.target.files?.[0])} />
                      <Button variant="outline" size="sm" disabled={pendiente} onClick={() => archivoQr.current?.click()}>
                        <UploadIcon /> {form.tiene_qr ? 'Cambiar QR' : 'Subir QR'}
                      </Button>
                      {form.tiene_qr && <Button variant="ghost" size="sm" disabled={pendiente} onClick={quitarQr}><TrashIcon /> Quitar</Button>}
                      <p className="text-xs text-muted-foreground">El bot lo envía cuando el cliente elige este plan.</p>
                    </div>
                  </div>
                ) : <p className="text-xs text-muted-foreground">Guarda el plan primero y después sube su QR.</p>}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)} disabled={pendiente}>Cancelar</Button>
            <Button onClick={guardar} disabled={pendiente}>{pendiente && <Loader2Icon className="animate-spin" />} Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
