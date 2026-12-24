'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BracesIcon, CheckIcon, CornerUpLeftIcon, CopyPlusIcon, ExternalLinkIcon, ImageIcon, Loader2Icon, PhoneIcon, PlusIcon, SendIcon, Trash2Icon, TypeIcon, XIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, NativeSelect, Textarea } from '@/components/ui/input';
import { VistaPrevia } from '@/components/campanas/vista-previa';
import { Paso } from '@/components/paso';
import { IDIOMAS, LIMITES, esquemaPlantilla, variablesDe, type BotonForm, type PlantillaForm } from '@/lib/plantillas-form';
import { MODELOS, type Modelo } from '@/lib/plantillas-modelos';
import { cn } from '@/lib/utils';

type Boton = BotonForm & { clave: number };
type Estado = Omit<Required<PlantillaForm>, 'botones'> & { botones: Boton[] };

export type InicialPlantilla = Partial<Omit<Estado, 'botones'>> & { botones?: BotonForm[] };

const MAX_IMAGEN = 5 * 1024 * 1024;

/** Achica la foto si pesa más de lo que acepta Meta (JPG, máx. 1600 px) */
async function prepararImagen(archivo: File): Promise<File> {
  if (archivo.size <= MAX_IMAGEN && (archivo.type === 'image/jpeg' || archivo.type === 'image/png')) return archivo;
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, mal) => {
      const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo leer la imagen')); i.src = url;
    });
    const escala = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(img.naturalWidth * escala);
    lienzo.height = Math.round(img.naturalHeight * escala);
    const ctx = lienzo.getContext('2d')!;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    const blob = await new Promise<Blob>((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo preparar la imagen'))), 'image/jpeg', 0.9));
    return new File([blob], 'encabezado.jpg', { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Contador({ n, max }: { n: number; max: number }) {
  return <span className={cn('text-xs tabular-nums', n > max ? 'text-estado-vencido' : 'text-muted-foreground')}>{n}/{max}</span>;
}

function Opcion({ activo, onClick, icon: Icon, children }: { activo: boolean; onClick: () => void; icon: typeof TypeIcon; children: React.ReactNode }) {
  return (
    <button
      type="button" onClick={onClick} aria-pressed={activo}
      className={cn('flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm transition-colors', activo ? 'bg-card font-semibold text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
    >
      <Icon className="size-4" /> {children}
    </button>
  );
}

let claves = 0;

export function FormPlantilla({ inicial, modelo: modeloInicial }: { inicial?: InicialPlantilla; modelo?: string }) {
  const router = useRouter();
  const [p, setP] = useState<Estado>(() => {
    const ini: InicialPlantilla | undefined = inicial ?? MODELOS.find((m) => m.id === modeloInicial)?.plantilla;
    return {
      nombre: ini?.nombre ?? '', categoria: ini?.categoria ?? 'MARKETING', idioma: ini?.idioma ?? 'es',
      encabezado: ini?.encabezado ?? 'ninguno', encabezado_texto: ini?.encabezado_texto ?? '',
      cuerpo: ini?.cuerpo ?? '', ejemplos: ini?.ejemplos ?? [], pie: ini?.pie ?? '',
      botones: (ini?.botones ?? []).map((b) => ({ ...b, clave: ++claves })),
    };
  });
  const [modelo, setModelo] = useState<string | undefined>(modeloInicial);
  const [imagen, setImagen] = useState<File | null>(null);
  const [verImagen, setVerImagen] = useState<string>('');
  const [enviando, setEnviando] = useState(false);
  const cuerpoRef = useRef<HTMLTextAreaElement>(null);
  const archivoRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (verImagen) URL.revokeObjectURL(verImagen); }, [verImagen]);

  function usarModelo(m: Modelo) {
    if (p.cuerpo.trim() && modelo !== m.id && !window.confirm('Se reemplaza lo que escribiste por el modelo. ¿Seguir?')) return;
    setModelo(m.id);
    setP({ ...m.plantilla, botones: m.plantilla.botones.map((b) => ({ ...b, clave: ++claves })) });
    requestAnimationFrame(() => document.getElementById('pl-nombre')?.focus());
  }

  const cambio = <K extends keyof Estado>(k: K, v: Estado[K]) => setP((x) => ({ ...x, [k]: v }));
  const vars = useMemo(() => variablesDe(p.cuerpo), [p.cuerpo]);
  const valores = Object.fromEntries(vars.map((v) => [String(v), p.ejemplos[v - 1] ?? '']));

  function agregarVariable() {
    const n = (vars.at(-1) ?? 0) + 1;
    const ta = cuerpoRef.current;
    const pos = ta?.selectionStart ?? p.cuerpo.length;
    const texto = `${p.cuerpo.slice(0, pos)}{{${n}}}${p.cuerpo.slice(ta?.selectionEnd ?? pos)}`;
    cambio('cuerpo', texto);
    requestAnimationFrame(() => { ta?.focus(); const c = pos + `{{${n}}}`.length; ta?.setSelectionRange(c, c); });
  }

  function formato(marca: string) {
    const ta = cuerpoRef.current;
    if (!ta) return;
    const { selectionStart: a, selectionEnd: b } = ta;
    const sel = p.cuerpo.slice(a, b) || 'texto';
    cambio('cuerpo', `${p.cuerpo.slice(0, a)}${marca}${sel}${marca}${p.cuerpo.slice(b)}`);
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(a + 1, a + 1 + sel.length); });
  }

  const nuevoBoton = (tipo: BotonForm['tipo']): Boton =>
    tipo === 'respuesta' ? { tipo, texto: '', clave: ++claves }
      : tipo === 'enlace' ? { tipo, texto: 'Ver más', url: 'https://iagro-360.com', ejemplo: '', clave: ++claves }
        : { tipo, texto: 'Llamar', telefono: '+591', clave: ++claves };

  const setBoton = (clave: number, cambios: Partial<Boton>) =>
    cambio('botones', p.botones.map((b) => (b.clave === clave ? ({ ...b, ...cambios } as Boton) : b)));

  async function elegirImagen(f: File | undefined) {
    if (!f) return;
    try {
      const lista = await prepararImagen(f);
      setImagen(lista);
      setVerImagen(URL.createObjectURL(lista));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function enviar() {
    const datos = { ...p, ejemplos: p.ejemplos.slice(0, vars.length), botones: p.botones.map(({ clave: _c, ...b }) => b) };
    const v = esquemaPlantilla.safeParse(datos);
    if (!v.success) { toast.error(v.error.issues[0]?.message ?? 'Revisa los datos'); return; }
    if (p.encabezado === 'imagen' && !imagen) { toast.error('Elige la imagen del encabezado.'); return; }
    setEnviando(true);
    try {
      const fd = new FormData();
      fd.set('datos', JSON.stringify(datos));
      if (p.encabezado === 'imagen' && imagen) fd.set('imagen', imagen, imagen.name);
      const res = await fetch('/panel/api/plantillas', { method: 'POST', body: fd });
      const r = (await res.json().catch(() => ({ ok: false, error: `El servidor respondió ${res.status}` }))) as { ok: boolean; mensaje?: string; error?: string };
      if (r.ok) {
        toast.success(r.mensaje ?? 'Plantilla enviada a Meta.');
        router.push('/panel/plantillas');
        router.refresh();
      } else toast.error(r.error ?? 'No se pudo crear la plantilla.');
    } catch (e) {
      toast.error(`No se pudo crear la plantilla: ${(e as Error).message}`);
    } finally {
      setEnviando(false);
    }
  }

  const respuestas = p.botones.filter((b) => b.tipo === 'respuesta').length;
  const enlaces = p.botones.filter((b) => b.tipo === 'enlace').length;
  const llamadas = p.botones.filter((b) => b.tipo === 'llamada').length;
  const lleno = p.botones.length >= LIMITES.botones;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="grid gap-4">
        {!inicial && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><CopyPlusIcon className="size-4 text-muted-foreground" /> Empezar con un modelo</CardTitle>
              <CardDescription>Opcional. Elige uno y cambia lo que quieras, o escribe la tuya desde cero.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Modelos de plantilla">
                {MODELOS.map((m) => (
                  <button
                    key={m.id} type="button" onClick={() => usarModelo(m)} aria-pressed={modelo === m.id}
                    className={cn(
                      'flex min-h-10 items-start gap-3 rounded-xl p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      modelo === m.id ? 'bg-primary/10 ring-1 ring-primary' : 'bg-muted/50 hover:bg-muted',
                    )}
                  >
                    <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full', modelo === m.id ? 'bg-primary text-primary-foreground' : 'ring-1 ring-border')}>
                      {modelo === m.id && <CheckIcon className="size-3.5" />}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">{m.titulo}</span>
                      <span className="block text-sm text-muted-foreground">{m.descripcion}</span>
                    </span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader><Paso n={1}>Datos</Paso></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="pl-nombre">Nombre (solo lo ves tú)</Label>
              <Input
                id="pl-nombre" value={p.nombre} placeholder="promo_campana_soya" maxLength={512}
                onChange={(e) => cambio('nombre', e.target.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9_]+/g, '_'))}
              />
              <p className="text-xs text-muted-foreground">Minúsculas y guion bajo, sin espacios. No se puede cambiar después.</p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pl-cat">Categoría</Label>
              <NativeSelect id="pl-cat" value={p.categoria} onChange={(e) => cambio('categoria', e.target.value as Estado['categoria'])}>
                <option value="MARKETING">Marketing (promociones, novedades, invitaciones)</option>
                <option value="UTILITY">Utilidad (avisos de su cuenta, alertas, pagos)</option>
              </NativeSelect>
              <p className="text-xs text-muted-foreground">
                {p.categoria === 'MARKETING'
                  ? 'Se cobra como Marketing. El cliente puede pedir no recibir más.'
                  : 'Más barata, pero solo para avisos que el cliente espera. Si Meta ve publicidad, la cambia a Marketing.'}
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pl-idioma">Idioma</Label>
              <NativeSelect id="pl-idioma" value={p.idioma} onChange={(e) => cambio('idioma', e.target.value)}>
                {Object.entries(IDIOMAS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </NativeSelect>
              <p className="text-xs text-muted-foreground">Para Brasil, crea la misma plantilla en Portugués (Brasil).</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Paso n={2}>Encabezado</Paso>
            <CardDescription>Opcional. Una imagen llama más la atención (ideal 1200 × 628 px, JPG o PNG).</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="flex w-fit flex-wrap gap-1 rounded-xl bg-muted p-1" role="group" aria-label="Tipo de encabezado">
              <Opcion activo={p.encabezado === 'ninguno'} onClick={() => cambio('encabezado', 'ninguno')} icon={XIcon}>Sin encabezado</Opcion>
              <Opcion activo={p.encabezado === 'imagen'} onClick={() => cambio('encabezado', 'imagen')} icon={ImageIcon}>Imagen</Opcion>
              <Opcion activo={p.encabezado === 'texto'} onClick={() => cambio('encabezado', 'texto')} icon={TypeIcon}>Texto</Opcion>
            </div>
            {p.encabezado === 'texto' && (
              <div className="grid gap-1.5">
                <div className="flex justify-between"><Label htmlFor="pl-cab">Texto del encabezado</Label><Contador n={p.encabezado_texto.length} max={LIMITES.encabezado} /></div>
                <Input id="pl-cab" value={p.encabezado_texto} maxLength={LIMITES.encabezado} placeholder="🌧️ Aviso de IAGRO" onChange={(e) => cambio('encabezado_texto', e.target.value)} />
              </div>
            )}
            {p.encabezado === 'imagen' && (
              <div className="flex flex-wrap items-center gap-3">
                <input ref={archivoRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" id="pl-img"
                  onChange={(e) => elegirImagen(e.target.files?.[0])} />
                <Button variant="outline" onClick={() => archivoRef.current?.click()}><ImageIcon /> {imagen ? 'Cambiar imagen' : 'Elegir imagen'}</Button>
                {imagen && <span className="text-sm text-muted-foreground">{(imagen.size / 1024).toFixed(0)} KB</span>}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Paso n={3}>Mensaje</Paso>
            <CardDescription>
              Usa variables para lo que cambia en cada cliente (nombre, zona…). En Difusiones eliges qué va en cada una.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="flex flex-wrap items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => formato('*')} aria-label="Negrita"><strong>N</strong></Button>
              <Button variant="outline" size="sm" onClick={() => formato('_')} aria-label="Cursiva"><em>K</em></Button>
              <Button variant="outline" size="sm" onClick={() => formato('~')} aria-label="Tachado"><s>S</s></Button>
              <Button variant="outline" size="sm" onClick={agregarVariable}><BracesIcon /> Agregar variable</Button>
              <span className="ml-auto"><Contador n={p.cuerpo.length} max={LIMITES.cuerpo} /></span>
            </div>
            <Textarea
              ref={cuerpoRef} id="pl-cuerpo" rows={7} value={p.cuerpo} aria-label="Texto del mensaje"
              placeholder={'Hola {{1}} 👋\nEsta semana llegan lluvias a *{{2}}*. Revisa tu pronóstico y planifica tus labores con IAGRO.'}
              onChange={(e) => cambio('cuerpo', e.target.value)}
            />
            {vars.length > 0 && (
              <div className="grid gap-2 rounded-xl bg-muted/40 p-3">
                <p className="text-sm font-medium">Ejemplos para Meta (los ven solo los revisores)</p>
                {vars.map((v) => (
                  <div key={v} className="grid grid-cols-[3.5rem_1fr] items-center gap-2">
                    <Label htmlFor={`pl-ej-${v}`} className="font-mono text-xs">{`{{${v}}}`}</Label>
                    <Input
                      id={`pl-ej-${v}`} value={p.ejemplos[v - 1] ?? ''} maxLength={200}
                      placeholder={v === 1 ? 'Juan' : v === 2 ? 'Montero' : 'ejemplo'}
                      onChange={(e) => { const ej = [...p.ejemplos]; ej[v - 1] = e.target.value; cambio('ejemplos', ej); }}
                    />
                  </div>
                ))}
              </div>
            )}
            <div className="grid gap-1.5">
              <div className="flex justify-between"><Label htmlFor="pl-pie">Pie (opcional)</Label><Contador n={p.pie.length} max={LIMITES.pie} /></div>
              <Input id="pl-pie" value={p.pie} maxLength={LIMITES.pie} placeholder="IAGRO · Clima para tu lote" onChange={(e) => cambio('pie', e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Paso n={4}>Botones</Paso>
            <CardDescription>Hasta 10: respuesta rápida (el cliente toca y te responde), enlace (hasta 2) y llamada (1).</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {p.botones.map((b, i) => (
              <div key={b.clave} className="grid gap-2 rounded-xl bg-muted/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    {b.tipo === 'respuesta' ? <CornerUpLeftIcon className="size-4" /> : b.tipo === 'enlace' ? <ExternalLinkIcon className="size-4" /> : <PhoneIcon className="size-4" />}
                    {b.tipo === 'respuesta' ? 'Respuesta rápida' : b.tipo === 'enlace' ? 'Enlace' : 'Llamada'}
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => cambio('botones', p.botones.filter((x) => x.clave !== b.clave))} aria-label={`Quitar botón ${i + 1}`}>
                    <Trash2Icon />
                  </Button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="grid gap-1">
                    <div className="flex justify-between"><Label htmlFor={`pl-b-${b.clave}`}>Texto del botón</Label><Contador n={b.texto.length} max={LIMITES.boton} /></div>
                    <Input id={`pl-b-${b.clave}`} value={b.texto} maxLength={LIMITES.boton}
                      placeholder={b.tipo === 'respuesta' ? 'Ver pronóstico' : ''} onChange={(e) => setBoton(b.clave, { texto: e.target.value })} />
                  </div>
                  {b.tipo === 'enlace' && (
                    <div className="grid gap-1">
                      <Label htmlFor={`pl-u-${b.clave}`}>Enlace</Label>
                      <Input id={`pl-u-${b.clave}`} value={b.url} inputMode="url" onChange={(e) => setBoton(b.clave, { url: e.target.value })} />
                    </div>
                  )}
                  {b.tipo === 'llamada' && (
                    <div className="grid gap-1">
                      <Label htmlFor={`pl-t-${b.clave}`}>Teléfono</Label>
                      <Input id={`pl-t-${b.clave}`} value={b.telefono} inputMode="tel" onChange={(e) => setBoton(b.clave, { telefono: e.target.value.replace(/[^\d+]/g, '') })} />
                    </div>
                  )}
                </div>
                {b.tipo === 'enlace' && /\{\{1\}\}$/.test(b.url) && (
                  <div className="grid gap-1">
                    <Label htmlFor={`pl-e-${b.clave}`}>Ejemplo del enlace completo</Label>
                    <Input id={`pl-e-${b.clave}`} value={b.ejemplo} placeholder={b.url.replace('{{1}}', 'abc123')} onChange={(e) => setBoton(b.clave, { ejemplo: e.target.value })} />
                  </div>
                )}
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" disabled={lleno} onClick={() => cambio('botones', [...p.botones, nuevoBoton('respuesta')])}>
                <PlusIcon /> Respuesta rápida {respuestas > 0 && `(${respuestas})`}
              </Button>
              <Button variant="outline" size="sm" disabled={lleno || enlaces >= LIMITES.enlaces} onClick={() => cambio('botones', [...p.botones, nuevoBoton('enlace')])}>
                <PlusIcon /> Enlace {enlaces > 0 && `(${enlaces}/${LIMITES.enlaces})`}
              </Button>
              <Button variant="outline" size="sm" disabled={lleno || llamadas >= LIMITES.llamadas} onClick={() => cambio('botones', [...p.botones, nuevoBoton('llamada')])}>
                <PlusIcon /> Llamada
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:sticky lg:top-20 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle>Así se verá en WhatsApp</CardTitle>
            <CardDescription>Con los ejemplos en lugar de las variables.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <VistaPrevia
              imagen={p.encabezado === 'imagen' ? verImagen : null}
              cabecera={p.encabezado === 'texto' ? p.encabezado_texto : null}
              cuerpo={p.cuerpo || 'Escribe el mensaje…'}
              pie={p.pie}
              botones={p.botones.map((b) => b.texto || '…')}
              tipos={p.botones.map((b) => b.tipo)}
              valores={valores}
            />
            <Button size="lg" onClick={enviar} disabled={enviando}>
              {enviando ? <Loader2Icon className="animate-spin" /> : <SendIcon />} {enviando ? 'Enviando a Meta…' : 'Enviar a revisión de Meta'}
            </Button>
            <p className="text-xs text-muted-foreground">
              Meta la revisa en minutos (a veces hasta 24 h). Cuando esté aprobada, úsala en Difusiones.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
