import type { Metadata } from 'next';
import Link from 'next/link';
import { BotIcon, BrainCircuitIcon, MicIcon, SettingsIcon, TriangleAlertIcon, UsersIcon, ZapIcon } from 'lucide-react';
import { requerirSesion } from '@/lib/auth';
import { chatsIa, mensajesIa, opcionesPaises, resumenIa } from '@/lib/datos-paises';
import { query, sql } from '@/lib/db';
import { Encabezado } from '@/components/shell';
import { StatCard } from '@/components/stat-card';
import { FiltrosUrl } from '@/components/filtros-url';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, fmtFechaHora, fmtRelativo, fmtTelefono } from '@/lib/utils';

export const metadata: Metadata = { title: 'Conversaciones con IA' };

export default async function IaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requerirSesion();
  const sp = await searchParams;
  const tel = sp.tel?.replace(/\D/g, '') || '';
  const [r, chats, paises, [cfg], mensajes] = await Promise.all([
    resumenIa(), chatsIa(sp.q), opcionesPaises(),
    query<{ activa: boolean; limite: number; modelo: string; clave: boolean }>(sql`
      SELECT bot_clima.cfg_texto('ia_activa', 'true') = 'true' AS activa, bot_clima.cfg_num('ia_limite_diario', 30)::int AS limite,
             bot_clima.cfg_texto('ia_modelo', 'openai/gpt-oss-120b') AS modelo, bot_clima.cfg_texto('groq_api_key', '') <> '' AS clave`),
    tel ? mensajesIa(tel) : Promise.resolve([]),
  ]);
  const bandera = (c: string) => paises.find((p) => p.codigo === c)?.bandera ?? c;
  const sinClave = !cfg?.clave && !process.env.GROQ_API_KEY;
  const elegido = chats.find((c) => c.telefono === tel);

  return (
    <>
      <Encabezado
        titulo="Conversaciones con IA"
        descripcion="Lo que los clientes preguntaron al agente de WhatsApp y lo que respondió. El agente usa el pronóstico real de la ubicación del cliente; nunca inventa datos."
      >
        <Button variant="outline" asChild><Link href="/panel/configuracion#ia"><SettingsIcon /> Ajustes del agente</Link></Button>
      </Encabezado>

      {(sinClave || cfg?.activa === false) && (
        <Card className="mb-4 flex items-start gap-3 bg-estado-aviso/10 p-5 shadow-none ring-1 ring-inset ring-estado-aviso/35 text-sm">
          <TriangleAlertIcon className="mt-0.5 size-5 shrink-0 text-estado-aviso" />
          <p>
            {cfg?.activa === false
              ? 'El agente con IA está apagado: el bot responde solo con sus botones y respuestas fijas.'
              : 'Falta la clave de Groq: pégala en Configuración → Agente con IA.'}
          </p>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard titulo="Preguntas hoy" valor={r.hoy} detalle={`${r.clientes_hoy} cliente${r.clientes_hoy === 1 ? '' : 's'} · límite ${cfg?.limite ?? 30} por cliente al día`} icon={BrainCircuitIcon} />
        <StatCard titulo="Últimos 7 días" valor={r.semana} detalle={`${r.tokens_semana.toLocaleString('es-BO')} tokens de IA`} icon={UsersIcon} tono="prueba" />
        <StatCard titulo="Notas de voz" valor={r.voz_semana} detalle="transcritas en 7 días" icon={MicIcon} />
        <StatCard titulo="Errores" valor={r.errores_semana} detalle={r.ms_prom ? `responde en ${(r.ms_prom / 1000).toFixed(1)} s en promedio` : 'en 7 días'} icon={ZapIcon} tono={r.errores_semana ? 'aviso' : 'neutro'} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Clientes</CardTitle>
            <CardDescription>Modelo: {cfg?.modelo}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <FiltrosUrl busqueda="Buscar por nombre o teléfono…" />
            {chats.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">Todavía nadie conversó con el agente.</p>
            ) : (
              <ul className="grid gap-1">
                {chats.map((c) => (
                  <li key={c.telefono}>
                    <Link
                      href={`/panel/ia?tel=${c.telefono}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ''}`}
                      aria-current={c.telefono === tel ? 'page' : undefined}
                      className={cn('grid gap-0.5 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent', c.telefono === tel && 'bg-primary/10')}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium"><span aria-hidden>{bandera(c.pais)}</span> {c.nombre ?? fmtTelefono(c.telefono)}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{fmtRelativo(c.ultimo)}</span>
                      </span>
                      <span className="truncate text-sm text-muted-foreground">{c.ultimo_texto}</span>
                      <span className="flex flex-wrap gap-1.5">
                        <Badge variant="neutro">{c.mensajes} msj</Badge>
                        {c.hoy > 0 && <Badge variant="pagado">{c.hoy} hoy</Badge>}
                        {c.cultivo && <Badge variant="prueba">{c.cultivo}</Badge>}
                        {c.errores > 0 && <Badge variant="aviso">{c.errores} error{c.errores === 1 ? '' : 'es'}</Badge>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:sticky lg:top-20 lg:self-start">
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              <BotIcon className="size-5 text-primary" />
              {tel ? (elegido?.nombre ?? fmtTelefono(tel)) : 'Conversación'}
              {elegido?.usuario_id && <Link href={`/panel/usuarios/${elegido.usuario_id}`} className="text-sm font-normal text-primary hover:underline">Ver ficha</Link>}
            </CardTitle>
            {tel && <CardDescription>{fmtTelefono(tel)} · últimos {mensajes.length} mensajes</CardDescription>}
          </CardHeader>
          <CardContent>
            {!tel ? (
              <p className="py-10 text-center text-sm text-muted-foreground">Elige un cliente para ver su conversación.</p>
            ) : mensajes.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">Este número no tiene mensajes con el agente.</p>
            ) : (
              <ol className="grid max-h-[70vh] gap-2 overflow-y-auto pr-1">
                {mensajes.map((m) => (
                  <li key={m.id} className={cn('max-w-[85%] rounded-2xl px-3.5 py-2 text-sm', m.rol === 'usuario' ? 'justify-self-start bg-muted' : 'justify-self-end bg-primary/10')}>
                    <p className="whitespace-pre-wrap break-words">{m.voz && <MicIcon className="mr-1 inline size-3.5 text-muted-foreground" aria-label="Nota de voz" />}{m.texto}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {fmtFechaHora(m.creado_el)}
                      {m.rol === 'asistente' && m.ms != null && ` · ${(m.ms / 1000).toFixed(1)} s`}
                      {m.tokens != null && ` · ${m.tokens} tokens`}
                    </p>
                    {m.error && <p className="mt-1 text-xs text-estado-aviso">⚠️ {m.error}</p>}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
