'use client';

import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3Icon, TableIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SERIES_META } from '@/lib/series-meta';

type Dia = { dia: string; SERVICE: number; MARKETING: number; UTILITY: number; AUTHENTICATION: number };


const etiquetaDia = (d: string) => String(Number(d.slice(8, 10)));
const fechaLarga = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('es-BO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

function TooltipDia({ active, payload, label }: { active?: boolean; payload?: { dataKey: string; value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + (p.value ?? 0), 0);
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-sm shadow-md">
      <p className="mb-1 font-medium capitalize">{label && fechaLarga(label)}</p>
      {[...SERIES_META].reverse().map((s) => {
        const v = payload.find((p) => p.dataKey === s.key)?.value ?? 0;
        return v ? (
          <p key={s.key} className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
            <span className="text-muted-foreground">{s.label}:</span>
            <span className="ml-auto font-medium tabular-nums">{v}</span>
          </p>
        ) : null;
      })}
      <p className="mt-1 flex justify-between border-t pt-1"><span className="text-muted-foreground">Total</span><span className="font-medium tabular-nums">{total}</span></p>
    </div>
  );
}

export function GraficoMeta({ dias }: { dias: Dia[] }) {
  const [tabla, setTabla] = useState(false);
  const usadas = SERIES_META.filter((s) => dias.some((d) => d[s.key] > 0));
  const series = usadas.length ? usadas : SERIES_META.slice(0, 1);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="size-3 rounded-sm" style={{ background: s.color }} />
            {s.label}
            <span className="font-medium text-foreground tabular-nums">{dias.reduce((a, d) => a + d[s.key], 0)}</span>
          </span>
        ))}
        <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setTabla((v) => !v)}>
          {tabla ? <BarChart3Icon /> : <TableIcon />} {tabla ? 'Ver gráfico' : 'Ver tabla'}
        </Button>
      </div>
      {tabla ? (
        <div className="max-h-80 overflow-y-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-left text-xs uppercase text-muted-foreground">
              <tr><th className="px-3 py-2">Día</th>{series.map((s) => <th key={s.key} className="px-3 py-2 text-right">{s.label}</th>)}<th className="px-3 py-2 text-right">Total</th></tr>
            </thead>
            <tbody>
              {[...dias].reverse().map((d) => (
                <tr key={d.dia} className="border-t">
                  <td className="px-3 py-2 capitalize">{fechaLarga(d.dia)}</td>
                  {series.map((s) => <td key={s.key} className="px-3 py-2 text-right tabular-nums">{d[s.key]}</td>)}
                  <td className="px-3 py-2 text-right font-medium tabular-nums">{series.reduce((a, s) => a + d[s.key], 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-72" role="img" aria-label="Mensajes de WhatsApp por día y categoría">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dias} barCategoryGap="18%" margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="dia" tickFormatter={etiquetaDia} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" interval="preserveStartEnd" />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
              <Tooltip content={<TooltipDia />} cursor={{ fill: 'var(--muted)', opacity: 0.6 }} />
              {series.map((s, i) => (
                <Bar key={s.key} dataKey={s.key} stackId="m" fill={s.color} stroke="var(--card)" strokeWidth={2}
                  radius={i === series.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={22} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
