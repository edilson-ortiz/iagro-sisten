'use client';

import { useState, useTransition } from 'react';
import { PlusIcon, SaveIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, NativeSelect, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { agregarNumeroPrueba, guardarPais, quitarNumeroPrueba } from '@/app/panel/(app)/paises/actions';
import type { NumeroPrueba, PaisFila } from '@/lib/datos-paises';
import { fmtFechaHora } from '@/lib/utils';

type Datos = Pick<PaisFila, 'codigo' | 'nombre' | 'bandera' | 'prefijo' | 'idioma' | 'moneda' | 'activo'> & { pago_texto: string };

const VACIO: Datos = { codigo: '', nombre: '', bandera: '', prefijo: '', idioma: 'es', moneda: 'USD', activo: false, pago_texto: '' };

function FormPais({ inicial, nuevo, alGuardar, extra }: { inicial: Datos; nuevo?: boolean; alGuardar?: () => void; extra?: React.ReactNode }) {
  const [d, setD] = useState<Datos>(inicial);
  const [pend, iniciar] = useTransition();
  const cambio = <K extends keyof Datos>(k: K, v: Datos[K]) => setD((x) => ({ ...x, [k]: v }));
  const id = (k: string) => `pais-${inicial.codigo || 'nuevo'}-${k}`;

  const guardar = () => iniciar(async () => {
    const r = await guardarPais(d, nuevo);
    if (r.ok) { toast.success(r.mensaje); alGuardar?.(); if (nuevo) setD(VACIO); } else toast.error(r.error);
  });

  return (
    <div className="grid gap-4 rounded-2xl bg-muted/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl leading-none" aria-hidden>{d.bandera || '🏳️'}</span>
          <div>
            <p className="font-semibold">{d.nombre || 'País nuevo'} {d.codigo && <span className="text-muted-foreground">· {d.codigo}</span>}</p>
            {extra}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={d.activo} onChange={(v) => cambio("activo", v)} disabled={d.codigo === "BO"} label="País activo" />
          {d.activo ? 'Activo: se detecta por el prefijo' : 'Apagado'}
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        {nuevo && (
          <div className="grid gap-1.5">
            <Label htmlFor={id('codigo')}>Código</Label>
            <Input id={id('codigo')} value={d.codigo} maxLength={2} placeholder="PY" onChange={(e) => cambio('codigo', e.target.value.toUpperCase())} />
          </div>
        )}
        <div className="col-span-2 grid gap-1.5">
          <Label htmlFor={id('nombre')}>Nombre</Label>
          <Input id={id('nombre')} value={d.nombre} onChange={(e) => cambio('nombre', e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={id('bandera')}>Bandera</Label>
          <Input id={id('bandera')} value={d.bandera} maxLength={8} onChange={(e) => cambio('bandera', e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={id('prefijo')}>Prefijo</Label>
          <Input id={id('prefijo')} value={d.prefijo} inputMode="numeric" placeholder="55" onChange={(e) => cambio('prefijo', e.target.value.replace(/\D/g, ''))} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={id('idioma')}>Idioma</Label>
          <NativeSelect id={id('idioma')} value={d.idioma} onChange={(e) => cambio('idioma', e.target.value as Datos['idioma'])}>
            <option value="es">Español</option>
            <option value="pt">Portugués</option>
          </NativeSelect>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={id('moneda')}>Moneda</Label>
          <NativeSelect id={id('moneda')} value={d.moneda} onChange={(e) => cambio('moneda', e.target.value)}>
            {['BOB', 'BRL', 'ARS', 'PYG', 'PEN', 'USD'].map((m) => <option key={m} value={m}>{m}</option>)}
          </NativeSelect>
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={id('pago')}>Texto que acompaña al QR de pago (opcional)</Label>
        <Textarea
          id={id('pago')} rows={2} value={d.pago_texto} maxLength={600}
          placeholder={d.idioma === 'pt' ? 'Ex.: Pague pelo Pix com o QR e envie o comprovante aqui.' : 'Ej.: Paga escaneando el QR y envía el comprobante por aquí.'}
          onChange={(e) => cambio('pago_texto', e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Vacío = el texto de siempre, en el idioma del país. El QR se sube en cada plan.</p>
      </div>
      <div className="flex justify-end">
        <Button onClick={guardar} disabled={pend}>{nuevo ? <PlusIcon /> : <SaveIcon />} {pend ? 'Guardando…' : nuevo ? 'Agregar país' : 'Guardar'}</Button>
      </div>
    </div>
  );
}

export function EditorPaises({ paises }: { paises: PaisFila[] }) {
  const [agregando, setAgregando] = useState(false);
  return (
    <div className="grid gap-4">
      {paises.map((p) => (
        <FormPais
          key={`${p.codigo}-${p.activo}-${p.nombre}`}
          inicial={{ ...p, pago_texto: p.pago_texto ?? '' }}
          extra={
            <p className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
              <Badge variant={p.planes ? 'pagado' : 'aviso'}>{p.planes} plan{p.planes === 1 ? '' : 'es'}</Badge>
              {p.clientes > 0 && <Badge variant="neutro">{p.clientes} cliente{p.clientes === 1 ? '' : 's'} fijado{p.clientes === 1 ? '' : 's'}</Badge>}
            </p>
          }
        />
      ))}
      {agregando
        ? <FormPais inicial={VACIO} nuevo alGuardar={() => setAgregando(false)} />
        : <Button variant="outline" className="w-fit" onClick={() => setAgregando(true)}><PlusIcon /> Agregar otro país</Button>}
    </div>
  );
}

export function NumerosPrueba({ numeros, paises }: { numeros: NumeroPrueba[]; paises: { codigo: string; nombre: string; bandera: string }[] }) {
  const [numero, setNumero] = useState('');
  const [pais, setPais] = useState(paises.find((p) => p.codigo !== 'BO')?.codigo ?? 'BO');
  const [nota, setNota] = useState('');
  const [pend, iniciar] = useTransition();
  const nombre = (c: string) => { const p = paises.find((x) => x.codigo === c); return p ? `${p.bandera} ${p.nombre}` : c; };

  const agregar = () => iniciar(async () => {
    const r = await agregarNumeroPrueba(numero, pais, nota);
    if (r.ok) { toast.success(r.mensaje); setNumero(''); setNota(''); } else toast.error(r.error);
  });
  const quitar = (n: string) => iniciar(async () => {
    const r = await quitarNumeroPrueba(n);
    if (r.ok) toast.success(r.mensaje); else toast.error(r.error);
  });

  return (
    <div className="grid gap-4">
      {numeros.length === 0
        ? <p className="text-sm text-muted-foreground">No hay números de prueba.</p>
        : (
          <ul className="grid gap-2">
            {numeros.map((n) => (
              <li key={n.numero} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/40 px-4 py-2.5">
                <div className="grid">
                  <span className="font-medium tabular-nums">+{n.numero} → {nombre(n.pais)}</span>
                  <span className="text-xs text-muted-foreground">{n.nota ? `${n.nota} · ` : ''}desde {fmtFechaHora(n.creado_el)}</span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => quitar(n.numero)} disabled={pend} aria-label={`Quitar ${n.numero}`}>
                  <Trash2Icon /> Quitar
                </Button>
              </li>
            ))}
          </ul>
        )}
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-end">
        <div className="grid gap-1.5">
          <Label htmlFor="np-numero">Número (con código de país, sin +)</Label>
          <Input id="np-numero" value={numero} inputMode="numeric" placeholder="59167816051" onChange={(e) => setNumero(e.target.value.replace(/\D/g, ''))} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="np-pais">Atender como</Label>
          <NativeSelect id="np-pais" value={pais} onChange={(e) => setPais(e.target.value)}>
            {paises.map((p) => <option key={p.codigo} value={p.codigo}>{p.bandera} {p.nombre}</option>)}
          </NativeSelect>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="np-nota">Nota</Label>
          <Input id="np-nota" value={nota} maxLength={80} placeholder="Mi celular, para probar" onChange={(e) => setNota(e.target.value)} />
        </div>
        <Button onClick={agregar} disabled={pend || numero.length < 8}><PlusIcon /> Agregar</Button>
      </div>
    </div>
  );
}
