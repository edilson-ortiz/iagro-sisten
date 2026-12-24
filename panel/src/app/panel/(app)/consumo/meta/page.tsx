import type { Metadata } from 'next';
import Link from 'next/link';
import {
  CalendarClockIcon, CheckCheckIcon, CoinsIcon, KeyRoundIcon, MegaphoneIcon, MessageSquareReplyIcon, SendIcon, TriangleAlertIcon, WrenchIcon,
} from 'lucide-react';
import { requerirSesion } from '@/lib/auth';
import { mesesMeta, resumenMeta, type CategoriaMeta } from '@/lib/datos-consumo-meta';
import { Encabezado } from '@/components/shell';
import { StatCard } from '@/components/stat-card';
import { FiltrosUrl } from '@/components/filtros-url';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GraficoMeta } from '@/components/consumo/grafico-meta';
import { SERIES_META } from '@/lib/series-meta';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Consumo de Meta (WhatsApp)' };

const nombreMes = (mes: string) => new Date(`${mes}-15T12:00:00`).toLocaleDateString('es-BO', { month: 'long', year: 'numeric' });
const TIPO: Record<string, string> = {
  REGULAR: 'Cobrado',
  FREE_CUSTOMER_SERVICE: 'Gratis: respuesta dentro de las 24 h',
  FREE_ENTRY_POINT: 'Gratis: llegó por un anuncio o botón (72 h)',
  FREE_TIER: 'Gratis: incluido por Meta',
};
const CALIDAD: Record<string, { label: string; badge: 'pagado' | 'aviso' | 'vencido' | 'neutro' }> = {
  GREEN: { label: 'Calidad alta', badge: 'pagado' }, YELLOW: { label: 'Calidad media', badge: 'aviso' }, RED: { label: 'Calidad baja', badge: 'vencido' },
};
const LIMITE: Record<string, string> = {
  TIER_50: '50 clientes nuevos por día', TIER_250: '250 clientes nuevos por día', TIER_1K: '1.000 clientes nuevos por día',
  TIER_10K: '10.000 clientes nuevos por día', TIER_100K: '100.000 clientes nuevos por día', TIER_UNLIMITED: 'Sin límite',
};
const ICONO: Record<CategoriaMeta, typeof SendIcon> = { SERVICE: MessageSquareReplyIcon, MARKETING: MegaphoneIcon, UTILITY: WrenchIcon, AUTHENTICATION: KeyRoundIcon };
const DETALLE: Record<CategoriaMeta, string> = {
  SERVICE: 'respuestas del bot y del asesor (gratis)',
  MARKETING: 'plantillas de promociones y difusiones',
  UTILITY: 'plantillas de avisos (alertas, pagos)',
  AUTHENTICATION: 'códigos de verificación',
};

export default async function ConsumoMetaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requerirSesion();
  const sp = await searchParams;
  const meses = mesesMeta();
  const mes = sp.mes && meses.includes(sp.mes) ? sp.mes : meses[0]!;
  const r = await resumenMeta(mes);
  const dinero = (n: number, moneda = 'USD') => `${moneda === 'USD' ? 'US$' : moneda} ${n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <>
      <Encabezado
        titulo="Consumo de mensajes"
        descripcion="Lo que Meta cuenta y cobra por tu número de WhatsApp. Las respuestas dentro de las 24 h del último mensaje del cliente son gratis; las plantillas se cobran por mensaje según su categoría."
      />

      <nav className="mb-4 flex w-fit flex-wrap gap-1 rounded-xl bg-muted p-1 text-sm" aria-label="Vista">
        {[
          { href: '/panel/consumo', label: 'Ciclo de cada usuario', icon: CalendarClockIcon },
          { href: '/panel/consumo?vista=mes', label: 'Por mes (analítica)', icon: CoinsIcon },
          { href: '/panel/consumo/meta', label: 'Meta (WhatsApp)', icon: SendIcon, activo: true },
        ].map((t) => (
          <Link
            key={t.href} href={t.href} aria-current={t.activo ? 'page' : undefined}
            className={cn('flex items-center gap-1.5 min-h-10 rounded-lg px-3 transition-colors', t.activo ? 'bg-card font-semibold text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
          >
            <t.icon className="size-4" /> {t.label}
          </Link>
        ))}
      </nav>

      <div className="mb-4">
        <FiltrosUrl selects={[{ param: 'mes', label: 'Mes', defecto: meses[0], opciones: meses.map((m) => ({ v: m, label: nombreMes(m) })) }]} />
      </div>

      {'error' in r ? (
        <Card className="flex items-start gap-3 bg-estado-aviso/10 p-5 shadow-none ring-1 ring-inset ring-estado-aviso/35 text-sm">
          <TriangleAlertIcon className="mt-0.5 size-5 shrink-0 text-estado-aviso" />
          <p>{r.error}</p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard titulo="Mensajes enviados" valor={r.enviados.toLocaleString('es-BO')} detalle={`en ${nombreMes(mes)}`} icon={SendIcon} />
            <StatCard titulo="Entregados" valor={r.entregados.toLocaleString('es-BO')}
              detalle={r.enviados ? `${Math.round((r.entregados / r.enviados) * 100)}% de los enviados` : undefined} icon={CheckCheckIcon} tono="pagado" />
            <StatCard titulo="Marketing" valor={r.porCategoria.MARKETING.mensajes.toLocaleString('es-BO')}
              detalle={r.porCategoria.MARKETING.costo ? dinero(r.porCategoria.MARKETING.costo, r.cuenta.moneda) : 'plantillas de promociones'} icon={MegaphoneIcon} tono="prueba" />
            <StatCard titulo="Costo del mes" valor={dinero(r.costo, r.cuenta.moneda)} detalle="lo que cobra Meta (aprox.)" icon={CoinsIcon} tono={r.costo ? 'aviso' : 'neutro'} />
          </div>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Mensajes por día · <span className="capitalize">{nombreMes(mes)}</span></CardTitle>
              <CardDescription>Según la categoría con la que Meta los cuenta (hora de Bolivia). Se actualiza cada 10 minutos.</CardDescription>
            </CardHeader>
            <CardContent><GraficoMeta dias={r.dias} /></CardContent>
          </Card>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Por categoría</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow className="hover:bg-transparent">
                    <TableHead>Categoría</TableHead><TableHead className="text-right">Mensajes</TableHead>
                    <TableHead className="text-right">Gratis</TableHead><TableHead className="text-right">Costo</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {SERIES_META.map((s) => {
                      const v = r.porCategoria[s.key];
                      const I = ICONO[s.key];
                      return (
                        <TableRow key={s.key}>
                          <TableCell>
                            <span className="flex items-center gap-2 font-medium">
                              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: s.color }} aria-hidden />
                              <I className="size-4 text-muted-foreground" aria-hidden /> {s.label}
                            </span>
                            <span className="text-xs text-muted-foreground">{DETALLE[s.key]}</span>
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">{v.mensajes.toLocaleString('es-BO')}</TableCell>
                          <TableCell className="text-right tabular-nums text-muted-foreground">{v.gratis.toLocaleString('es-BO')}</TableCell>
                          <TableCell className="text-right tabular-nums">{v.costo ? dinero(v.costo, r.cuenta.moneda) : '—'}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <div className="grid gap-4">
              <Card>
                <CardHeader><CardTitle>Gratis y cobrados</CardTitle></CardHeader>
                <CardContent className="grid gap-2">
                  {r.porTipo.length === 0 && <p className="text-sm text-muted-foreground">Sin mensajes este mes.</p>}
                  {r.porTipo.map((t) => (
                    <div key={t.tipo} className="flex items-center justify-between gap-3 text-sm">
                      <span>{TIPO[t.tipo] ?? t.tipo}</span>
                      <span className="tabular-nums"><strong>{t.mensajes.toLocaleString('es-BO')}</strong>{t.costo ? <span className="text-muted-foreground"> · {dinero(t.costo, r.cuenta.moneda)}</span> : null}</span>
                    </div>
                  ))}
                  {r.porPais.length > 1 && (
                    <p className="mt-2 border-t pt-2 text-xs text-muted-foreground">
                      Por país: {r.porPais.map((p) => `${p.pais} ${p.mensajes.toLocaleString('es-BO')}`).join(' · ')}
                    </p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Tu número</CardTitle><CardDescription>{r.cuenta.nombre}</CardDescription></CardHeader>
                <CardContent className="grid gap-2">
                  {r.cuenta.numeros.map((n) => (
                    <div key={n.display_phone_number} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-medium tabular-nums">{n.display_phone_number}</span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        {n.quality_rating && CALIDAD[n.quality_rating] && <Badge variant={CALIDAD[n.quality_rating]!.badge}>{CALIDAD[n.quality_rating]!.label}</Badge>}
                        {n.messaging_limit_tier && <span className="text-xs text-muted-foreground">{LIMITE[n.messaging_limit_tier] ?? n.messaging_limit_tier}</span>}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  );
}
