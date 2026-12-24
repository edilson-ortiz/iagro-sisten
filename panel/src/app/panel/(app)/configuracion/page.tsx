import type { Metadata } from 'next';
import { headers } from 'next/headers';
import {
  BrainCircuitIcon, CloudRainIcon, CreditCardIcon, GlobeIcon, MegaphoneIcon, MessageSquareTextIcon, PlugIcon, WalletIcon, WebhookIcon,
  type LucideIcon,
} from 'lucide-react';
import { requerirSesion } from '@/lib/auth';
import { opcionesPaises } from '@/lib/datos-paises';
import { leerConfig, listarConfig, listarPlanes, type ConfigFila } from '@/lib/datos-config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Encabezado } from '@/components/shell';
import { FormGrupo } from '@/components/config/form-grupo';
import { Planes } from '@/components/config/planes';
import { fmtFechaHora } from '@/lib/utils';
import { ClaveGroq } from '@/components/config/clave-groq';
import { query, sql } from '@/lib/db';

export const metadata: Metadata = { title: 'Configuración' };

const GRUPOS: { id: string; titulo: string; descripcion: string; icon: LucideIcon }[] = [
  { id: 'lluvia', titulo: 'Alerta de lluvia', descripcion: 'Cuándo se avisa y cuántas veces por semana como máximo.', icon: CloudRainIcon },
  { id: 'suscripcion', titulo: 'Suscripción', descripcion: 'Prueba gratis, días por pago, recordatorios de renovación y horario del asesor.', icon: WalletIcon },
  { id: 'ia', titulo: 'Agente con IA', descripcion: 'El bot de WhatsApp responde con inteligencia artificial (Groq) y entiende notas de voz.', icon: BrainCircuitIcon },
  { id: 'whatsapp', titulo: 'WhatsApp y Chatwoot', descripcion: 'Cuenta de WhatsApp, Chatwoot y nombres de las plantillas.', icon: MessageSquareTextIcon },
  { id: 'difusiones', titulo: 'Difusiones', descripcion: 'Ritmo de envío de las difusiones por plantilla.', icon: MegaphoneIcon },
  { id: 'integraciones', titulo: 'Conexión con n8n', descripcion: 'Clave con la que los flujos de n8n consultan al panel.', icon: PlugIcon },
  { id: 'general', titulo: 'General', descripcion: 'Zona horaria, sitio web y app.', icon: GlobeIcon },
];

export default async function ConfiguracionPage() {
  await requerirSesion();
  const [config, planes, token, h, [groq], paises] = await Promise.all([
    listarConfig(), listarPlanes(), leerConfig<string>('chatwoot_webhook_token'), headers(),
    query<{ fin: string }>(sql`SELECT right(bot_clima.cfg_texto('groq_api_key', ''), 4) AS fin`).catch(() => [] as { fin: string }[]),
    opcionesPaises(),
  ]);
  // La clave de Groq tiene su propio recuadro (se prueba antes de guardar)
  const finClave = groq?.fin || (process.env.GROQ_API_KEY ? `${process.env.GROQ_API_KEY.slice(-4)} (servidor)` : '');
  const webhook = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('x-forwarded-host') ?? h.get('host')}/panel/api/chatwoot/webhook?token=${token ?? ''}`;
  const porGrupo = new Map<string, ConfigFila[]>();
  for (const f of config) {
    if (f.clave === 'groq_api_key') continue;
    porGrupo.set(f.grupo, [...(porGrupo.get(f.grupo) ?? []), f]);
  }
  const ultima = config.reduce<ConfigFila | null>((a, f) => (!a || f.updated_at > a.updated_at ? f : a), null);

  return (
    <>
      <Encabezado
        titulo="Configuración"
        descripcion={ultima?.actualizado_por ? `Último cambio: ${fmtFechaHora(ultima.updated_at)} por ${ultima.actualizado_por}` : 'Reglas del bot, planes y mensajes.'}
      />

      <nav className="-mx-1 mb-6 flex gap-1 overflow-x-auto px-1 pb-1">
        {[{ id: 'planes', titulo: 'Planes' }, ...GRUPOS].filter((g) => g.id === 'planes' || porGrupo.has(g.id)).map((g) => (
          <a key={g.id} href={`#${g.id}`} className="shrink-0 rounded-full bg-card px-3.5 py-2 text-sm font-medium shadow-tarjeta transition-colors hover:text-primary">{g.titulo}</a>
        ))}
      </nav>

      <div className="grid gap-6">
        {GRUPOS.slice(0, 1).map((g) => porGrupo.has(g.id) && <Grupo key={g.id} g={g} filas={porGrupo.get(g.id)!} />)}

        <Card id="planes" className="scroll-mt-20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CreditCardIcon className="size-4" /> Planes</CardTitle>
            <CardDescription>Aparecen al marcar un pago. El cobro es manual; el panel solo registra.</CardDescription>
          </CardHeader>
          <CardContent><Planes planes={planes} paises={paises} /></CardContent>
        </Card>

        {GRUPOS.slice(1).map((g) => porGrupo.has(g.id) && (
          <Grupo key={g.id} g={g} filas={porGrupo.get(g.id)!}>
            {g.id === 'whatsapp' && <WebhookPanel url={webhook} />}
            {g.id === 'ia' && <ClaveGroq fin={finClave} />}
          </Grupo>
        ))}
      </div>
    </>
  );
}

/** URL que Chatwoot llama en cada mensaje: estados de las difusiones, comprobantes y pagos verificados */
function WebhookPanel({ url }: { url: string }) {
  return (
    <details className="mt-6 rounded-xl border p-4 text-sm">
      <summary className="flex cursor-pointer items-center gap-2 font-medium"><WebhookIcon className="size-4" /> Webhook del panel (estados, comprobantes y pagos)</summary>
      <div className="mt-3 grid gap-2 text-muted-foreground">
        <p>Con este webhook el panel ve al instante si cada difusión llegó o se leyó, recibe los comprobantes de pago y activa el plan cuando el asesor pone la etiqueta pago_verificado.</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>En Chatwoot: <strong>Configuración → Integraciones → Webhooks → Agregar</strong>.</li>
          <li>Pega esta URL (con la dirección pública del sitio, ej. https://iagro-360.com):
            <code className="mt-1 block break-all rounded bg-muted px-2 py-1 text-foreground">{url}</code>
          </li>
          <li>Marca los eventos <strong>Mensaje creado</strong>, <strong>Mensaje actualizado</strong> y <strong>Conversación actualizada</strong>.</li>
        </ol>
      </div>
    </details>
  );
}

function Grupo({ g, filas, children }: { g: (typeof GRUPOS)[number]; filas: ConfigFila[]; children?: React.ReactNode }) {
  return (
    <Card id={g.id} className="scroll-mt-20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><g.icon className="size-4" /> {g.titulo}</CardTitle>
        <CardDescription>{g.descripcion}</CardDescription>
      </CardHeader>
      <CardContent><FormGrupo grupo={g.id} filas={filas} />{children}</CardContent>
    </Card>
  );
}
