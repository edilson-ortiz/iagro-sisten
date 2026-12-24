import { CardTitle } from '@/components/ui/card';

/** Título de un paso numerado dentro de un formulario largo (Plantillas, Difusiones) */
export function Paso({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <CardTitle className="flex items-center gap-2.5">
      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/12 text-sm font-bold text-primary">{n}</span>
      <span><span className="sr-only">Paso {n}: </span>{children}</span>
    </CardTitle>
  );
}
