'use client';

import { useState, useTransition } from 'react';
import { BellRingIcon, Loader2Icon, SendIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label, NativeSelect, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { enviarDifusionPush } from '@/app/panel/(app)/app-web/actions';

type Segmento = 'avisos' | 'alertas' | 'instalada' | 'numero';

/** Formulario de difusión por notificación push, con vista previa de cómo se ve en el celular */
export function FormDifusionPush({ destinatarios, botones }: {
  destinatarios: { avisos: number; instalada: number; alertas: number };
  botones: string[];   // títulos de los botones configurados (Botones y textos)
}) {
  const [titulo, setTitulo] = useState('IAGRO Clima');
  const [texto, setTexto] = useState('');
  const [segmento, setSegmento] = useState<Segmento>('avisos');
  const [numero, setNumero] = useState('');
  const [whatsapp, setWhatsapp] = useState(true);
  const [imagen, setImagen] = useState('');
  const [enviando, iniciar] = useTransition();

  const cantidad = segmento === 'numero' ? 1 : destinatarios[segmento];
  const imagenValida = /^https:\/\/\S+$/.test(imagen.trim());

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const quien = segmento === 'numero' ? `al número ${numero}` : `a ${cantidad} persona(s)`;
    if (!window.confirm(`¿Enviar esta notificación ${quien}?`)) return;
    iniciar(async () => {
      const r = await enviarDifusionPush({ titulo, texto, segmento, numero, whatsapp, imagen: imagen.trim() });
      if (r.ok) { toast.success(r.mensaje); setTexto(''); }
      else toast.error(r.error);
    });
  };

  return (
    <form onSubmit={enviar} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="dp-segmento">Enviar a</Label>
          <NativeSelect id="dp-segmento" value={segmento} onChange={(e) => setSegmento(e.target.value as Segmento)}>
            <option value="avisos">Todos con notificaciones activas ({destinatarios.avisos})</option>
            <option value="alertas">Solo los que activaron las alertas ({destinatarios.alertas})</option>
            <option value="instalada">Solo los que instalaron la app del chat ({destinatarios.instalada})</option>
            <option value="numero">Un número (para probar)</option>
          </NativeSelect>
        </div>
        {segmento === 'numero' && (
          <div className="grid gap-1.5">
            <Label htmlFor="dp-numero">Número</Label>
            <Input id="dp-numero" inputMode="tel" placeholder="76098116" value={numero} onChange={(e) => setNumero(e.target.value)} />
          </div>
        )}
        <div className="grid gap-1.5">
          <Label htmlFor="dp-titulo">Título <span className="font-normal text-muted-foreground">(sale en negrita)</span></Label>
          <Input id="dp-titulo" maxLength={60} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="dp-texto">Mensaje</Label>
            <span className="text-xs tabular-nums text-muted-foreground">{texto.length}/240</span>
          </div>
          <Textarea id="dp-texto" rows={4} maxLength={240} value={texto} onChange={(e) => setTexto(e.target.value)}
                    placeholder="🌧️ Se esperan lluvias fuertes este fin de semana en Santa Cruz. Toca para ver tu pronóstico." />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="dp-imagen">Imagen <span className="font-normal text-muted-foreground">(opcional, dirección https)</span></Label>
          <Input id="dp-imagen" placeholder="https://…/imagen.jpg" value={imagen} onChange={(e) => setImagen(e.target.value)} />
        </div>
        <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
          <div>
            <Label htmlFor="dp-wa">Al tocar, abrir WhatsApp</Label>
            <p className="mt-1 text-xs text-muted-foreground">
              {whatsapp
                ? `Se abre el chat de IAGRO con el texto listo${botones.length ? `, con los botones ${botones.join(' y ')}` : ''}.`
                : 'Al tocar la notificación se abre el chat web de cada persona.'}
            </p>
          </div>
          <Switch id="dp-wa" checked={whatsapp} onChange={setWhatsapp} label="Al tocar, abrir WhatsApp" />
        </div>
        <div>
          <Button type="submit" disabled={enviando || !texto.trim() || !titulo.trim() || cantidad === 0 || (!!imagen.trim() && !imagenValida)}>
            {enviando ? <Loader2Icon className="animate-spin" /> : <SendIcon />} Enviar notificación
          </Button>
        </div>
      </div>

      {/* Vista previa */}
      <div className="self-start rounded-2xl bg-gradient-to-b from-slate-700 to-slate-900 p-4">
        <p className="mb-3 text-center text-xs font-medium text-white/70">Así se verá en el celular (Android)</p>
        <div className="overflow-hidden rounded-xl bg-white/95 text-slate-900 shadow-lg">
          <div className="p-3">
            <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-500">
              <BellRingIcon className="size-3" /> IAGRO Clima · ahora
            </div>
            <div className="flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/app-96.png" alt="" className="size-9 shrink-0 rounded-full" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{titulo || 'Título'}</p>
                <p className="line-clamp-4 text-sm text-slate-700">{texto || 'Escribe tu mensaje…'}</p>
              </div>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {imagenValida && <img src={imagen.trim()} alt="" className="aspect-[2/1] w-full object-cover" />}
          {whatsapp && botones.length > 0 && (
            <div className="flex gap-5 border-t border-slate-200 px-3 py-2 text-sm font-semibold text-emerald-700">
              {botones.map((b) => <span key={b}>{b}</span>)}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
