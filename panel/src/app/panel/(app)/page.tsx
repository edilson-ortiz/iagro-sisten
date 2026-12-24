import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangleIcon, BadgeCheckIcon, BotIcon, ChevronRightIcon, CircleCheckIcon, CloudRainIcon, FileTextIcon,
  FlaskConicalIcon, HourglassIcon, MapPinOffIcon, MessageCircleQuestionIcon, PlusIcon, ReceiptIcon, SendIcon,
  UsersIcon, WalletIcon,
} from 'lucide-react';
import { requerirSesion } from '@/lib/auth';
import { proximosVencimientos, resumenInicio, serieMensual, ultimasAlertas } from '@/lib/datos';
import { pagosPendientes, resumenOperativo, whatsappMes, type Pendiente } from '@/lib/datos-inicio';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Encabezado } from '@/components/shell';
import { StatCard } from '@/components/stat-card';
import { GraficoMensual } from '@/components/grafico-mensual';
import { DiasRestantes, EstadoBadge, EstadoMensajeBadge } from '@/components/estado';
import { cn, fmtMonto, fmtRelativo, fmtTelefono } from '@/lib/utils';

const num = (n: number) => n.toLocaleString('es-BO');

function saludo() {
  const h = Number(new Intl.DateTimeFormat('es-BO', { hour: 'numeric', hour12: false, timeZone: 'America/La_Paz' }).format(new Date()));
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export default async function InicioPage() {
  const sesion = await requerirSesion();
  const [r, serie, vencen, alertas, pagos, op, wa] = await Promise.all([
    resumenInicio(), serieMensual(), proximosVencimientos(), ultimasAlertas(), pagosPendientes(), resumenOperativo(), whatsappMes(),
  ]);
  const conversion = r.total ? Math.round((r.pagado / r.total) * 100) : 0;
  const hoy = new Intl.DateTimeFormat('es-BO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/La_Paz' }).format(new Date());

  // Lo que alguien del equipo tiene que mirar hoy, de lo más urgente a lo menos
  const pendientes: (Pendiente & { icon: LucideIcon })[] = [];
  const conComprobante = pagos.filter((p) => p.comprobante_el).length;
  if (pagos.length) pendientes.push({
    id: 'pagos', tono: 'aviso', icon: ReceiptIcon, href: '/panel/usuarios?estado=vencido', accion: 'Revisar',
    titulo: `${pagos.length} pago${pagos.length === 1 ? '' : 's'} por confirmar`,
    detalle: conComprobante ? `${conComprobante} ya mandó su comprobante por WhatsApp. Verifícalo en Chatwoot.` : 'Pidieron un plan y todavía no mandan el comprobante.',
  });
  if (wa?.plantillas && !wa.plantillas.alertaLluvia) pendientes.push({
    id: 'plantilla-lluvia', tono: 'vencido', icon: CloudRainIcon, href: '/panel/plantillas/nueva?modelo=alerta_lluvia', accion: 'Crear',
    titulo: 'Falta la plantilla de alerta de lluvia',
    detalle: `"${wa.plantillas.nombreAlerta}" no está aprobada en Meta. Sin ella, las alertas no llegan a quien no escribió en las últimas 24 h.`,
  });
  if (wa?.plantillas?.rechazadas) pendientes.push({
    id: 'rechazadas', tono: 'vencido', icon: FileTextIcon, href: '/panel/plantillas', accion: 'Ver',
    titulo: `${wa.plantillas.rechazadas} plantilla${wa.plantillas.rechazadas === 1 ? '' : 's'} rechazada${wa.plantillas.rechazadas === 1 ? '' : 's'} o pausada${wa.plantillas.rechazadas === 1 ? '' : 's'}`,
    detalle: 'Meta no las deja usar. Corrige el texto y créala de nuevo.',
  });
  if (wa?.plantillas?.revision) pendientes.push({
    id: 'revision', tono: 'prueba', icon: HourglassIcon, href: '/panel/plantillas', accion: 'Ver',
    titulo: `${wa.plantillas.revision} plantilla${wa.plantillas.revision === 1 ? '' : 's'} en revisión`,
    detalle: 'Meta suele aprobarlas en minutos; a veces tarda hasta 24 h.',
  });
  if (op.alertas_fallidas_7d) pendientes.push({
    id: 'fallidas', tono: 'vencido', icon: AlertTriangleIcon, href: '/panel/alertas', accion: 'Ver',
    titulo: `${op.alertas_fallidas_7d} alerta${op.alertas_fallidas_7d === 1 ? '' : 's'} de lluvia no se pudo entregar`,
    detalle: 'En los últimos 7 días. Puede ser un número sin WhatsApp o la plantilla.',
  });
  if (op.ia_errores_hoy) pendientes.push({
    id: 'ia', tono: 'vencido', icon: BotIcon, href: '/panel/ia', accion: 'Ver',
    titulo: `El agente con IA tuvo ${op.ia_errores_hoy} error${op.ia_errores_hoy === 1 ? '' : 'es'} hoy`,
    detalle: 'Revisa las conversaciones; puede faltar la clave de Groq o haber un límite de uso.',
  });
  if (op.sin_ubicacion) pendientes.push({
    id: 'ubicacion', tono: 'aviso', icon: MapPinOffIcon, href: '/panel/mapa', accion: 'Ver',
    titulo: `${op.sin_ubicacion} cliente${op.sin_ubicacion === 1 ? '' : 's'} activo${op.sin_ubicacion === 1 ? '' : 's'} sin ubicación`,
    detalle: 'No reciben alertas de lluvia hasta que manden su ubicación por WhatsApp.',
  });
  if (op.no_entendidos_7d) pendientes.push({
    id: 'no-entendidos', tono: 'prueba', icon: MessageCircleQuestionIcon, href: '/panel/ia', accion: 'Ver',
    titulo: `${op.no_entendidos_7d} mensaje${op.no_entendidos_7d === 1 ? '' : 's'} que el bot no entendió`,
    detalle: 'En los últimos 7 días. Sirven para mejorar las respuestas del agente.',
  });

  const consumo = wa?.consumo;
  const marketing = consumo?.porCategoria.MARKETING.mensajes ?? 0;
  const utilidad = consumo?.porCategoria.UTILITY.mensajes ?? 0;
  const servicio = consumo?.porCategoria.SERVICE.mensajes ?? 0;

  return (
    <>
      <Encabezado
        titulo={`${saludo()}, ${sesion.nombre.split(' ')[0] || sesion.usuario}`}
        descripcion={`Hoy es ${hoy}. Esto es lo que pasa con tus clientes, pagos y mensajes.`}
      >
        <Button asChild><Link href="/panel/campanas/nueva"><SendIcon /> Nueva difusión</Link></Button>
        <Button variant="outline" asChild><Link href="/panel/plantillas/nueva"><PlusIcon /> Nueva plantilla</Link></Button>
      </Encabezado>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard titulo="Clientes" valor={r.total} detalle={`${r.nuevos_mes} nuevos este mes`} icon={UsersIcon} href="/panel/usuarios" />
        <StatCard titulo="En prueba" valor={r.prueba} icon={FlaskConicalIcon} tono="prueba" href="/panel/usuarios?estado=prueba" />
        <StatCard titulo="Pagados" valor={r.pagado} detalle={`${conversion}% del total`} icon={BadgeCheckIcon} tono="pagado" href="/panel/usuarios?estado=pagado" />
        <StatCard titulo="Vencidos" valor={r.vencido} icon={AlertTriangleIcon} tono="vencido" href="/panel/usuarios?estado=vencido" />
        <StatCard titulo="Pruebas que vencen" valor={r.pruebas_vencen_semana} detalle="en los próximos 7 días" icon={HourglassIcon} tono="aviso" href="/panel/usuarios?estado=por_vencer" />
        <StatCard titulo="Alertas de lluvia" valor={r.alertas_semana} detalle={`esta semana · ${r.alertas_leidas_semana} leídas`} icon={CloudRainIcon} href="/panel/alertas" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3 lg:items-start">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Necesita tu atención</CardTitle>
            <CardDescription>Lo pendiente de hoy, de lo más urgente a lo menos.</CardDescription>
          </CardHeader>
          <CardContent>
            {pendientes.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl bg-estado-pagado/10 p-4">
                <CircleCheckIcon className="size-6 shrink-0 text-estado-pagado" />
                <div>
                  <p className="font-semibold">Todo al día</p>
                  <p className="text-sm text-muted-foreground">No hay pagos por confirmar, plantillas con problemas ni alertas fallidas.</p>
                </div>
              </div>
            ) : (
              <ul className="grid gap-2">
                {pendientes.map((p) => (
                  <li key={p.id}>
                    <Link href={p.href} className="group flex items-center gap-3 rounded-xl bg-muted/50 p-3 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', {
                        vencido: 'bg-estado-vencido/12 text-estado-vencido',
                        aviso: 'bg-estado-aviso/15 text-estado-aviso',
                        prueba: 'bg-estado-prueba/12 text-estado-prueba',
                      }[p.tono])}>
                        <p.icon className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{p.titulo}</span>
                        <span className="block text-sm text-muted-foreground">{p.detalle}</span>
                      </span>
                      <span className="hidden items-center gap-0.5 text-sm font-semibold text-primary sm:flex">
                        {p.accion} <ChevronRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {pagos.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pagos por confirmar</p>
                <ul className="divide-y">
                  {pagos.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                      {p.usuario_id ? (
                        <Link href={`/panel/usuarios/${p.usuario_id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">
                          {p.nombre ?? fmtTelefono(p.telefono)}
                        </Link>
                      ) : (
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{fmtTelefono(p.telefono)}</span>
                      )}
                      <span className="text-sm text-muted-foreground">{p.plan ?? 'Plan'} · <span className="tabular-nums">{fmtMonto(p.monto, p.moneda)}</span></span>
                      <span className={cn('text-sm', p.comprobante_el ? 'font-medium text-estado-pagado' : 'text-muted-foreground')}>
                        {p.comprobante_el ? `Comprobante ${fmtRelativo(p.comprobante_el)}` : `Pidió ${fmtRelativo(p.creado_el)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid content-start gap-4">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>WhatsApp este mes</CardTitle>
                <CardDescription className="mt-1">Según Meta, sin contar hoy si aún no se procesó.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild><Link href="/panel/consumo/meta">Detalle</Link></Button>
            </CardHeader>
            <CardContent>
              {!wa ? (
                <p className="text-sm text-muted-foreground">Conecta la cuenta de WhatsApp de Meta en <Link href="/panel/configuracion" className="font-medium text-primary hover:underline">Configuración</Link> para ver el consumo.</p>
              ) : !consumo ? (
                <p className="text-sm text-muted-foreground">Meta no respondió ahora. Prueba de nuevo en un rato.</p>
              ) : (
                <>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-3xl font-extrabold tabular-nums">{num(consumo.enviados)}</p>
                      <p className="text-sm text-muted-foreground">mensajes enviados</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold tabular-nums">US$ {consumo.costo.toFixed(2)}</p>
                      <p className="text-sm text-muted-foreground">costo</p>
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                    {[['Atención', servicio], ['Marketing', marketing], ['Utilidad', utilidad]].map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-muted/60 px-2 py-2.5">
                        <dt className="text-xs text-muted-foreground">{k}</dt>
                        <dd className="text-base font-bold tabular-nums">{num(v as number)}</dd>
                      </div>
                    ))}
                  </dl>
                  {wa.plantillas && (
                    <p className="mt-3 text-sm text-muted-foreground">
                      <Link href="/panel/plantillas" className="font-medium text-foreground hover:underline">{wa.plantillas.aprobadas} plantilla{wa.plantillas.aprobadas === 1 ? '' : 's'} aprobada{wa.plantillas.aprobadas === 1 ? '' : 's'}</Link> de {wa.plantillas.total}
                    </p>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>Agente con IA hoy</CardTitle>
                <CardDescription className="mt-1">Respuestas automáticas por WhatsApp.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild><Link href="/panel/ia">Ver</Link></Button>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[['Mensajes', op.ia_hoy], ['Clientes', op.ia_clientes_hoy], ['Errores', op.ia_errores_hoy]].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-muted/60 px-2 py-2.5">
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className={cn('text-xl font-bold tabular-nums', k === 'Errores' && (v as number) > 0 && 'text-estado-vencido')}>{num(v as number)}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{num(op.listos)}</span> clientes activos reciben alertas de lluvia.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Registros y pagos por mes</CardTitle>
            <CardDescription>Clientes nuevos y clientes que hicieron su primer pago (últimos 12 meses).</CardDescription>
          </CardHeader>
          <CardContent>
            <GraficoMensual datos={serie} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><WalletIcon className="size-4 text-muted-foreground" /> Cobrado este mes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-extrabold tabular-nums">{fmtMonto(r.ingresos_mes)}</p>
            <p className="mt-1 text-sm text-muted-foreground">{r.pagos_mes} pago{r.pagos_mes === 1 ? '' : 's'} registrado{r.pagos_mes === 1 ? '' : 's'}</p>
            <div className="mt-5 border-t pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Vencen en los próximos 7 días</p>
              {vencen.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nadie vence esta semana.</p>
              ) : (
                <ul className="grid gap-1">
                  {vencen.map((u) => (
                    <li key={u.id}>
                      <Link href={`/panel/usuarios/${u.id}`} className="-mx-2 flex min-h-10 items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{u.nombre ?? fmtTelefono(u.telefono)}</span>
                          <EstadoBadge estado={u.estado} />
                        </span>
                        <DiasRestantes dias={u.dias_restantes} estado={u.estado} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader className="flex-row items-start justify-between gap-2">
          <div>
            <CardTitle>Últimas alertas de lluvia</CardTitle>
            <CardDescription className="mt-1">Estado de entrega de las notificaciones automáticas.</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild><Link href="/panel/alertas">Ver todas</Link></Button>
        </CardHeader>
        <CardContent>
          {alertas.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Todavía no se envió ninguna alerta de lluvia.</p>
          ) : (
            <ul className="divide-y">
              {alertas.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                  <Link href={`/panel/usuarios/${a.usuario_id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">
                    {a.nombre ?? fmtTelefono(a.telefono!)}
                    {a.zona && <span className="font-normal text-muted-foreground"> · {a.zona}</span>}
                  </Link>
                  <span className="flex items-center gap-1 text-sm tabular-nums text-muted-foreground"><CloudRainIcon className="size-4" /> {a.probabilidad}%</span>
                  <span className="w-28 text-sm text-muted-foreground">{fmtRelativo(a.enviada_el)}</span>
                  <EstadoMensajeBadge estado={a.estado} respondio={!!a.respondio_el} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
