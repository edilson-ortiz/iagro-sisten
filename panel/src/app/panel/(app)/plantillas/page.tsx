import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2Icon, ClockIcon, FileTextIcon, MegaphoneIcon, PlusIcon, TriangleAlertIcon, XCircleIcon } from 'lucide-react';
import { requerirSesion } from '@/lib/auth';
import { confMeta, faltaConf, listarPlantillasMeta, type PlantillaMeta } from '@/lib/meta-wa';
import { query, sql } from '@/lib/db';
import { CATEGORIAS, IDIOMAS } from '@/lib/plantillas-form';
import { Encabezado } from '@/components/shell';
import { StatCard } from '@/components/stat-card';
import { FiltrosUrl } from '@/components/filtros-url';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { VistaPrevia } from '@/components/campanas/vista-previa';
import { AccionesPlantilla, SincronizarChatwoot } from '@/components/plantillas/acciones-plantilla';

export const metadata: Metadata = { title: 'Plantillas de WhatsApp' };

const ESTADO: Record<string, { label: string; badge: 'pagado' | 'aviso' | 'vencido' | 'neutro' }> = {
  APPROVED: { label: 'Aprobada', badge: 'pagado' },
  PENDING: { label: 'En revisión', badge: 'aviso' },
  IN_APPEAL: { label: 'En apelación', badge: 'aviso' },
  REJECTED: { label: 'Rechazada', badge: 'vencido' },
  PAUSED: { label: 'Pausada', badge: 'vencido' },
  DISABLED: { label: 'Desactivada', badge: 'vencido' },
  LIMIT_EXCEEDED: { label: 'Límite superado', badge: 'vencido' },
};
const CALIDAD: Record<string, string> = { GREEN: 'Calidad alta', YELLOW: 'Calidad media', RED: 'Calidad baja' };
const MOTIVO: Record<string, string> = {
  ABUSIVE_CONTENT: 'Contenido no permitido', INCORRECT_CATEGORY: 'Categoría incorrecta', INVALID_FORMAT: 'Formato inválido',
  SCAM: 'Parece engaño', PROMOTIONAL: 'Es publicidad: usa la categoría Marketing', TAG_CONTENT_MISMATCH: 'El texto no corresponde a la categoría',
};

function grupoEstado(s: string) {
  if (s === 'APPROVED') return 'aprobada';
  if (s === 'PENDING' || s === 'IN_APPEAL') return 'revision';
  return 'rechazada';
}

function Tarjeta({ p, imagenGuardada }: { p: PlantillaMeta; imagenGuardada: boolean }) {
  const comp = (t: string) => p.components.find((c) => c.type === t);
  const cab = comp('HEADER');
  const botones = comp('BUTTONS')?.buttons ?? [];
  const est = ESTADO[p.status] ?? { label: p.status, badge: 'neutro' as const };
  const imagen = cab?.format === 'IMAGE'
    ? (imagenGuardada ? `/panel/api/whatsapp/plantilla-imagen/${p.name}/${p.language}` : (cab.example?.header_handle?.[0] ?? ''))
    : null;
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-mono text-sm font-semibold">{p.name}</p>
          <p className="text-xs text-muted-foreground">{IDIOMAS[p.language] ?? p.language}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Badge variant={est.badge}>{est.label}</Badge>
          <Badge variant={p.category === 'MARKETING' ? 'prueba' : 'neutro'}>{CATEGORIAS[p.category] ?? p.category}</Badge>
        </div>
      </div>
      <VistaPrevia
        cabecera={cab?.format === 'TEXT' ? cab.text : null}
        imagen={imagen}
        cuerpo={comp('BODY')?.text ?? ''}
        pie={comp('FOOTER')?.text}
        botones={botones.map((b) => b.text)}
        tipos={botones.map((b) => b.type)}
        valores={{}}
      />
      {p.status === 'REJECTED' && p.rejected_reason && p.rejected_reason !== 'NONE' && (
        <p className="text-sm text-estado-vencido">Motivo: {MOTIVO[p.rejected_reason] ?? p.rejected_reason}</p>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          {p.quality_score?.score && p.quality_score.score !== 'UNKNOWN' ? CALIDAD[p.quality_score.score] ?? '' : ''}
        </span>
        <AccionesPlantilla nombre={p.name} idioma={p.language} id={p.id} aprobada={p.status === 'APPROVED'} />
      </div>
    </Card>
  );
}

export default async function PlantillasPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requerirSesion();
  const sp = await searchParams;
  const c = await confMeta();
  const falta = faltaConf(c);
  let plantillas: PlantillaMeta[] = [];
  let error: string | null = falta;
  if (!falta) {
    try { plantillas = await listarPlantillasMeta(c); } catch (e) { error = `Meta respondió: ${(e as Error).message}`; }
  }
  const imagenes = new Set((await query<{ k: string }>(sql`SELECT nombre || '/' || idioma AS k FROM bot_clima.wa_plantilla_imagenes`).catch(() => []))
    .map((f) => f.k));

  const n = (v: string) => plantillas.filter((p) => !v || grupoEstado(p.status) === v).length;
  const vista = ['aprobada', 'revision', 'rechazada'].includes(sp.estado ?? '') ? sp.estado! : '';
  const categoria = sp.categoria && CATEGORIAS[sp.categoria] ? sp.categoria : '';
  const q = sp.q?.trim().toLowerCase();
  const visibles = plantillas
    .filter((p) => !vista || grupoEstado(p.status) === vista)
    .filter((p) => !categoria || p.category === categoria)
    .filter((p) => !q || p.name.includes(q) || p.components.some((x) => x.text?.toLowerCase().includes(q)));
  const marketing = plantillas.filter((p) => p.category === 'MARKETING').length;

  return (
    <>
      <Encabezado
        titulo="Plantillas de WhatsApp"
        descripcion="Las plantillas son los mensajes que se pueden enviar a un cliente que no escribió en las últimas 24 horas (alertas, recordatorios, difusiones). Meta revisa cada una antes de aprobarla."
      >
        <SincronizarChatwoot />
        <Button asChild><Link href="/panel/plantillas/nueva"><PlusIcon /> Nueva plantilla</Link></Button>
      </Encabezado>

      {error && (
        <Card className="mb-4 flex items-start gap-3 bg-estado-aviso/10 p-5 shadow-none ring-1 ring-inset ring-estado-aviso/35 text-sm">
          <TriangleAlertIcon className="mt-0.5 size-5 shrink-0 text-estado-aviso" />
          <p>{error}</p>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard titulo="Aprobadas" valor={n('aprobada')} detalle="listas para enviar" icon={CheckCircle2Icon} tono="pagado" />
        <StatCard titulo="En revisión" valor={n('revision')} detalle="Meta tarda de minutos a 24 h" icon={ClockIcon} tono={n('revision') ? 'aviso' : 'neutro'} />
        <StatCard titulo="Rechazadas o pausadas" valor={n('rechazada')} icon={XCircleIcon} tono={n('rechazada') ? 'vencido' : 'neutro'} />
        <StatCard titulo="Marketing" valor={marketing} detalle={`${plantillas.length - marketing} de utilidad u otras`} icon={MegaphoneIcon} tono="prueba" />
      </div>

      <div className="mt-4 grid gap-4">
        <FiltrosUrl
          pestanas={[{ v: '', label: 'Todas' }, { v: 'aprobada', label: 'Aprobadas' }, { v: 'revision', label: 'En revisión' }, { v: 'rechazada', label: 'Rechazadas' }]
            .map((t) => ({ ...t, n: n(t.v) }))}
          busqueda="Buscar por nombre o texto…"
          selects={[{ param: 'categoria', label: 'Categoría', opciones: [{ v: '', label: 'Todas las categorías' }, ...Object.entries(CATEGORIAS).map(([v, label]) => ({ v, label }))] }]}
        />
        {visibles.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <FileTextIcon className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {plantillas.length ? 'No hay plantillas en esta vista.' : 'Tu cuenta de WhatsApp todavía no tiene plantillas.'}
              </p>
              {!plantillas.length && !error && <Button asChild><Link href="/panel/plantillas/nueva"><PlusIcon /> Crear la primera</Link></Button>}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibles.map((p) => <Tarjeta key={p.id} p={p} imagenGuardada={imagenes.has(`${p.name}/${p.language}`)} />)}
          </div>
        )}
      </div>
    </>
  );
}
