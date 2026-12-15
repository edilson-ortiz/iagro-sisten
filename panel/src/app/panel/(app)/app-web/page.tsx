import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BellRingIcon, CloudRainIcon, CloudSunIcon, HandIcon, ExternalLinkIcon, FlaskConicalIcon, HistoryIcon, MegaphoneIcon, MessageCircleIcon,
  MessagesSquareIcon, MonitorIcon, MousePointerClickIcon, SlidersHorizontalIcon, SmartphoneIcon, UsersIcon,
} from 'lucide-react';
import { requerirSesion } from '@/lib/auth';
import {
  contarDestinatarios, historialDifusionesPush, listarAppWeb, resumenAppWeb, type FiltroAppWeb,
} from '@/lib/datos-app-web';
import { listarConfig, type ConfigFila } from '@/lib/datos-config';
import {
  contarParaPronostico, corridasNotif, historialNotif, listarToques, resumenNotif, resumenToques, suscritosAlertas, tokenWhatsappGuardado,
} from '@/lib/notificaciones';
import { EnviarPronostico } from '@/components/app-web/enviar-pronostico';
import { FormGrupo } from '@/components/config/form-grupo';
import { ProbarNotificaciones } from '@/components/app-web/probar-notificaciones';
import { TokenWhatsapp } from '@/components/app-web/token-whatsapp';
import { QuitarAlertas } from '@/components/app-web/quitar-alertas';
import { rutaChat } from '@/lib/chat-web';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Encabezado } from '@/components/shell';
import { StatCard } from '@/components/stat-card';
import { FiltrosUrl } from '@/components/filtros-url';
import { FormDifusionPush } from '@/components/app-web/form-difusion-push';
import { fmtFecha, fmtFechaHora, fmtRelativo, fmtTelefono } from '@/lib/utils';

export const metadata: Metadata = { title: 'App y notificaciones' };

const PLATAFORMA: Record<string, string> = { android: 'Android', ios: 'iPhone', pc: 'Computadora' };
const SEGMENTO: Record<string, string> = { avisos: 'Con notificaciones', alertas: 'Con alertas', instalada: 'App instalada', numero: 'Un número' };
const TIPO_ENVIO: Record<string, string> = {
  invitacion: 'Invitación WhatsApp', alerta: 'Alerta', bienvenida: 'Bienvenida', prueba: 'Prueba', seguimiento: 'Seguimiento', pronostico: 'Pronóstico',
};
const ACCION: Record<string, string> = { cuerpo: 'La notificación', b1: 'Botón 1', b2: 'Botón 2' };
const ESTADO_PLAN: Record<string, string> = { prueba: 'Prueba', pagado: 'Pagado', vencido: 'Vencido', cortesia: 'Cortesía' };

export default async function AppWebPage({ searchParams }: { searchParams: Promise<{ ver?: string; q?: string; toques?: string }> }) {
  await requerirSesion();
  const { ver, q, toques: verToques } = await searchParams;
  const soloSinEnviar = verToques !== 'todos';
  const filtro: FiltroAppWeb = ver === 'instalada' || ver === 'avisos' ? ver : 'todos';
  const [resumen, filas, destinatarios, historial, notif, envios, corridas, suscritos, token, config, paraPronostico, toques, listaToques] = await Promise.all([
    resumenAppWeb(), listarAppWeb(filtro, q ?? ''), contarDestinatarios(), historialDifusionesPush(),
    resumenNotif(), historialNotif(), corridasNotif(), suscritosAlertas(), tokenWhatsappGuardado(), listarConfig(),
    contarParaPronostico(), resumenToques(), listarToques(soloSinEnviar),
  ]);
  const grupo = (g: string) => config.filter((f: ConfigFila) => f.grupo === g);
  const botones = config.filter((f) => /^notif_boton\d_titulo$/.test(f.clave)).map((f) => String(f.valor ?? '').trim()).filter(Boolean);

  return (
    <>
      <Encabezado
        titulo="App y notificaciones"
        descripcion="Alertas en el celular ligadas al número de cada cliente, el chat web y difusiones por notificación."
      />

      <nav className="-mx-1 mb-6 flex gap-1 overflow-x-auto px-1 pb-1">
        {[['probar', 'Probar con mi número'], ['pronostico', 'Enviar pronóstico'], ['toques', 'Tocaron sin enviar'], ['alertas', 'Clientes con alertas'], ['difusion', 'Enviar notificación'],
          ['invitacion', 'Invitación'], ['reglas', 'Alertas automáticas'], ['textos', 'Botones y textos'], ['historial', 'Historial'], ['chat', 'Chat web']]
          .map(([id, t]) => <a key={id} href={`#${id}`} className="shrink-0 rounded-full border bg-card px-3 py-1.5 text-sm hover:bg-accent">{t}</a>)}
      </nav>

      {/* Embudo de las alertas: consultó → invitado → abrió la página → activó */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard titulo="Consultaron por WhatsApp" valor={notif.consultaron} icon={MessageCircleIcon} />
        <StatCard titulo="Invitados" valor={notif.invitados} detalle={`${notif.invitaciones_7d} en 7 días`} icon={MegaphoneIcon} tono="aviso" />
        <StatCard titulo="Abrieron la página" valor={notif.vieron} detalle={notif.invitados ? `${Math.round((notif.vieron / notif.invitados) * 100)} % de los invitados` : undefined} icon={MousePointerClickIcon} />
        <StatCard titulo="Activaron las alertas" valor={notif.activaron} detalle={notif.vieron ? `${Math.round((notif.activaron / notif.vieron) * 100)} % de los que la abrieron` : `${notif.dispositivos} dispositivo(s)`} icon={BellRingIcon} tono="pagado" href="#alertas" />
        <StatCard titulo="Alertas enviadas" valor={notif.alertas_7d} detalle={notif.fallos_7d ? `últimos 7 días · ${notif.fallos_7d} con error` : 'últimos 7 días'} icon={CloudRainIcon} tono="prueba" href="#historial" />
      </div>

      <Card id="probar" className="mb-6 scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FlaskConicalIcon className="size-4" /> Probar con mi número</CardTitle>
          <CardDescription>Recorre todo lo que vive el cliente, paso a paso, con tu propio celular. Las pruebas no cuentan para los límites.</CardDescription>
        </CardHeader>
        <CardContent><ProbarNotificaciones /></CardContent>
      </Card>

      <Card id="pronostico" className="mb-6 scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CloudSunIcon className="size-4" /> Enviar pronóstico ahora</CardTitle>
          <CardDescription>
            A cada persona con notificaciones activas le llega <strong>su propio pronóstico</strong> (el de su lote; sin ubicación, el de Santa Cruz),
            con la imagen y los botones a WhatsApp, llueva o no. Solo llega a quien activó las notificaciones; a los demás solo se les puede escribir por WhatsApp.
          </CardDescription>
        </CardHeader>
        <CardContent><EnviarPronostico cantidades={paraPronostico} /></CardContent>
      </Card>

      <Card id="toques" className="mb-6 scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><HandIcon className="size-4" /> Tocaron la notificación pero no enviaron</CardTitle>
          <CardDescription>
            Al tocar una notificación se abre WhatsApp con el texto listo; si en unos minutos no llega su mensaje, queda aquí.
            Con el seguimiento encendido, le llega otra notificación para que lo envíe. Últimos 7 días.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard titulo="Tocaron" valor={toques.toques} icon={HandIcon} />
            <StatCard titulo="Enviaron el mensaje" valor={toques.enviaron} detalle={toques.toques ? `${Math.round((toques.enviaron / toques.toques) * 100)} %` : undefined} icon={MessageCircleIcon} tono="pagado" />
            <StatCard titulo="No enviaron" valor={toques.no_enviaron} icon={MousePointerClickIcon} tono="vencido" />
            <StatCard titulo="Seguimientos" valor={toques.seguimientos} icon={BellRingIcon} tono="aviso" />
            <StatCard titulo="Recuperados" valor={toques.recuperados} detalle="enviaron después del seguimiento" icon={CloudRainIcon} tono="prueba" />
          </div>

          <div className="flex flex-wrap gap-2 text-sm">
            <Link href="/panel/app-web#toques" className={`rounded-full border px-3 py-1 ${soloSinEnviar ? 'bg-accent font-medium' : ''}`}>Solo los que no enviaron</Link>
            <Link href="/panel/app-web?toques=todos#toques" className={`rounded-full border px-3 py-1 ${!soloSinEnviar ? 'bg-accent font-medium' : ''}`}>Todos los toques</Link>
          </div>

          {listaToques.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">{soloSinEnviar ? 'Nadie quedó sin enviar. 👍' : 'Todavía nadie tocó una notificación.'}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Tocó</TableHead>
                    <TableHead>En</TableHead>
                    <TableHead>Envió el mensaje</TableHead>
                    <TableHead>Seguimiento</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {listaToques.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="whitespace-nowrap">
                        {t.usuario_id ? <Link href={`/panel/usuarios/${t.usuario_id}`} className="font-medium hover:underline">{t.nombre ?? 'Sin nombre'}</Link> : <span className="text-muted-foreground">No registrado</span>}
                        <span className="block text-xs tabular-nums text-muted-foreground">{fmtTelefono(t.telefono)}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap" title={fmtFechaHora(t.creado_el)}>
                        {fmtRelativo(t.creado_el)}
                        <span className="block text-xs text-muted-foreground">{TIPO_ENVIO[t.tipo_envio ?? ''] ?? t.tipo_envio ?? ''}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{ACCION[t.accion] ?? t.accion}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {t.respondio_el ? <span className="text-estado-pagado">Sí · {fmtRelativo(t.respondio_el)}</span> : <span className="text-estado-vencido">No</span>}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{t.seguimiento_el ? `Enviado ${fmtRelativo(t.seguimiento_el)}` : '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <div className="border-t pt-5">
            <FormGrupo grupo="push_seguimiento" filas={grupo('push_seguimiento')} />
          </div>
        </CardContent>
      </Card>

      <Card id="alertas" className="mb-6 scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><BellRingIcon className="size-4" /> Clientes con alertas activas</CardTitle>
          <CardDescription>Activaron las alertas desde la página de la invitación. Sin ubicación registrada no reciben alertas de pronóstico.</CardDescription>
        </CardHeader>
        <CardContent>
          {suscritos.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Todavía nadie activó las alertas. Prueba el recorrido con tu número (arriba).</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Zona</TableHead>
                    <TableHead>Activó</TableHead>
                    <TableHead>Última alerta</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suscritos.map((f) => (
                    <TableRow key={f.telefono}>
                      <TableCell>
                        {f.usuario_id
                          ? <Link href={`/panel/usuarios/${f.usuario_id}`} className="font-medium hover:underline">{f.nombre ?? 'Sin nombre'}</Link>
                          : <span className="text-muted-foreground">No registrado</span>}
                        <span className="block text-xs tabular-nums text-muted-foreground">{fmtTelefono(f.telefono)}{f.dispositivos > 1 ? ` · ${f.dispositivos} equipos` : ''}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{f.estado ? ESTADO_PLAN[f.estado] ?? f.estado : '—'}</TableCell>
                      <TableCell>{f.con_ubicacion ? (f.zona ?? 'Con ubicación') : <span className="text-estado-aviso">Sin ubicación</span>}</TableCell>
                      <TableCell className="whitespace-nowrap" title={fmtFechaHora(f.desde)}>{fmtRelativo(f.desde)}</TableCell>
                      <TableCell className="whitespace-nowrap">{f.ultimo_envio_el ? fmtRelativo(f.ultimo_envio_el) : '—'}</TableCell>
                      <TableCell className="text-right"><QuitarAlertas telefono={f.telefono} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>


      <Card id="difusion" className="mb-6 scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MegaphoneIcon className="size-4" /> Enviar notificación</CardTitle>
          <CardDescription>
            Llega como notificación del celular o la computadora a quienes la activaron, aunque tengan el chat cerrado. Es gratis: no pasa por WhatsApp.
          </CardDescription>
        </CardHeader>
        <CardContent><FormDifusionPush destinatarios={destinatarios} botones={botones} /></CardContent>
      </Card>

      <Card id="invitacion" className="mb-6 scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MessageCircleIcon className="size-4" /> Invitación por WhatsApp</CardTitle>
          <CardDescription>
            Un rato después de consultar el pronóstico, al cliente sin alertas le llega una imagen con el botón para activarlas.
            Va dentro de las 24 h de su último mensaje: es gratis.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <TokenWhatsapp guardado={token} />
          <FormGrupo grupo="push_invitacion" filas={grupo('push_invitacion')} />
        </CardContent>
      </Card>

      <Card id="reglas" className="mb-6 scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><SlidersHorizontalIcon className="size-4" /> Alertas automáticas</CardTitle>
          <CardDescription>Cuándo se revisa el pronóstico, qué se avisa y a quién.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <FormGrupo grupo="push_alertas" filas={grupo('push_alertas')} />
          {corridas.length > 0 && (
            <div className="grid gap-2">
              <p className="text-sm font-medium">Últimas revisiones</p>
              <ul className="grid gap-1 text-sm text-muted-foreground">
                {corridas.map((c) => {
                  const r = (c.resultado ?? {}) as { revisados?: number; enviadas?: number; fallos?: number; errores?: string[]; manual?: boolean; de?: string };
                  const nombre = r.manual || c.turno.startsWith('m')
                    ? `envío manual del pronóstico${r.de ? ` de ${r.de === 'tarde' ? 'mañana' : 'hoy'}` : ''}`
                    : `aviso de la ${c.turno === 'tarde' ? 'tarde' : 'mañana'}`;
                  return (
                    <li key={`${c.dia}-${c.turno}`}>
                      <span className="text-foreground">{fmtFechaHora(c.creado_el)}</span> · {nombre} ·{' '}
                      {c.terminado_el ? <>{r.enviadas ?? 0} enviada(s) de {r.revisados ?? 0} revisado(s){r.fallos ? ` · ${r.fallos} con error` : ''}</> : 'en curso…'}
                      {r.errores?.length ? <span className="block text-xs text-estado-vencido">{r.errores[0]}</span> : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <Card id="textos" className="mb-6 scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MessagesSquareIcon className="size-4" /> Botones y textos</CardTitle>
          <CardDescription>
            Los botones de la notificación abren WhatsApp con un texto ya escrito: el cliente solo toca enviar y el bot responde
            (y se abren de nuevo las 24 h gratis). Usa textos que el bot entiende, como “Ver pronóstico”, “Ver radar” o “Mañana”.
          </CardDescription>
        </CardHeader>
        <CardContent><FormGrupo grupo="push_textos" filas={grupo('push_textos')} /></CardContent>
      </Card>

      <Card id="historial" className="mb-6 scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><HistoryIcon className="size-4" /> Historial de alertas e invitaciones</CardTitle>
        </CardHeader>
        <CardContent>
          {envios.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Todavía no se envió nada.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Mensaje</TableHead>
                    <TableHead>Resultado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {envios.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="whitespace-nowrap">{fmtFechaHora(e.creado_el)}</TableCell>
                      <TableCell className="whitespace-nowrap">{TIPO_ENVIO[e.tipo] ?? e.tipo}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {e.usuario_id ? <Link href={`/panel/usuarios/${e.usuario_id}`} className="hover:underline">{e.nombre ?? 'Sin nombre'}</Link> : null}
                        <span className="block text-xs tabular-nums text-muted-foreground">{fmtTelefono(e.telefono)}</span>
                      </TableCell>
                      <TableCell className="max-w-md">
                        <span className="font-medium">{e.titulo}</span>
                        <span className="block truncate text-sm text-muted-foreground">{e.texto}</span>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        {e.ok ? <span className="text-estado-pagado">Enviado</span> : <span className="text-estado-vencido" title={e.error ?? ''}>{e.error ?? 'Error'}</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard titulo="Abrieron el chat" valor={resumen.personas} detalle={`${resumen.activos_7d} en los últimos 7 días`} icon={UsersIcon} />
        <StatCard titulo="Instalaron la app" valor={resumen.instaladas} icon={SmartphoneIcon} tono="pagado" href="/panel/app-web?ver=instalada#chat" />
        <StatCard titulo="Con notificaciones" valor={resumen.con_avisos} detalle={`${resumen.dispositivos} dispositivo(s)`} icon={BellRingIcon} tono="prueba" href="/panel/app-web?ver=avisos#chat" />
        <StatCard titulo="Difusiones enviadas" valor={resumen.difusiones} icon={MegaphoneIcon} tono="aviso" />
      </div>

      <Card id="chat" className="mb-6 scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><UsersIcon className="size-4" /> Personas del chat web</CardTitle>
          <CardDescription>Se registra cada vez que alguien abre su enlace del chat web.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <FiltrosUrl
            param="ver"
            pestanas={[
              { v: '', label: 'Todos', n: resumen.personas },
              { v: 'instalada', label: 'Instalaron la app', n: resumen.instaladas },
              { v: 'avisos', label: 'Con notificaciones', n: resumen.con_avisos },
            ]}
            busqueda="Buscar por nombre o teléfono…"
          />
          {filas.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {resumen.personas === 0 ? 'Todavía nadie abrió el chat web. Copia el enlace de un cliente desde su ficha → Chat web.' : 'No hay personas en esta vista.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Persona</TableHead>
                    <TableHead>Equipo</TableHead>
                    <TableHead>App</TableHead>
                    <TableHead>Notificaciones</TableHead>
                    <TableHead>Última visita</TableHead>
                    <TableHead className="text-right">Visitas</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filas.map((f) => (
                    <TableRow key={f.telefono}>
                      <TableCell>
                        {f.usuario_id ? (
                          <Link href={`/panel/usuarios/${f.usuario_id}`} className="font-medium hover:underline">{f.nombre ?? 'Sin nombre'}</Link>
                        ) : (
                          <span className="text-muted-foreground">No registrado</span>
                        )}
                        <span className="block text-xs tabular-nums text-muted-foreground">{fmtTelefono(f.telefono)}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {f.plataforma === 'pc' ? <MonitorIcon className="size-3.5" /> : <SmartphoneIcon className="size-3.5" />}
                          {f.plataforma ? PLATAFORMA[f.plataforma] : '—'}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {f.instalada_el
                          ? <span className="text-estado-pagado">Instalada <span className="block text-xs text-muted-foreground">{fmtFecha(f.instalada_el)}</span></span>
                          : <span className="text-muted-foreground">No</span>}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {f.dispositivos > 0
                          ? <span className="text-estado-prueba">Activas{f.dispositivos > 1 ? ` (${f.dispositivos})` : ''} <span className="block text-xs text-muted-foreground">desde {fmtFecha(f.avisos_desde)}</span></span>
                          : <span className="text-muted-foreground">No</span>}
                      </TableCell>
                      <TableCell className="whitespace-nowrap" title={fmtFechaHora(f.ultima_visita_el)}>{fmtRelativo(f.ultima_visita_el)}</TableCell>
                      <TableCell className="text-right tabular-nums">{f.visitas}</TableCell>
                      <TableCell className="text-right">
                        <a href={rutaChat(f.telefono)} target="_blank" rel="noopener noreferrer"
                           className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-primary hover:bg-accent" title="Abrir su chat web">
                          <MessagesSquareIcon className="size-3.5" /> Chat <ExternalLinkIcon className="size-3" />
                        </a>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><HistoryIcon className="size-4" /> Notificaciones enviadas</CardTitle>
        </CardHeader>
        <CardContent>
          {historial.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Aún no enviaste ninguna.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Mensaje</TableHead>
                    <TableHead>A</TableHead>
                    <TableHead className="text-right">Llegó a</TableHead>
                    <TableHead>Por</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historial.map((h) => (
                    <TableRow key={h.id}>
                      <TableCell className="whitespace-nowrap">{fmtFechaHora(h.creado_el)}</TableCell>
                      <TableCell className="max-w-md">
                        <span className="font-medium">{h.titulo}</span>
                        <span className="block truncate text-sm text-muted-foreground">{h.texto}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{SEGMENTO[h.segmento] ?? h.segmento}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {h.enviados} / {h.destinatarios}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{h.admin ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
