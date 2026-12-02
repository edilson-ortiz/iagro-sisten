'use client';

import { RefreshCwIcon, RotateCcwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Error en una pantalla del panel: muestra el motivo (en lugar del "Application error" genérico de Next.js),
 * para poder reportarlo, y permite reintentar o recargar (lo habitual tras actualizar el panel con la página abierta).
 */
export default function ErrorPanel({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center gap-3 px-4 py-16 text-center">
      <p className="text-lg font-semibold">Algo falló en esta pantalla</p>
      <p className="text-sm text-muted-foreground">
        Si acabas de actualizar el panel, recarga la página. Si sigue pasando, copia este mensaje:
      </p>
      <pre className="w-full overflow-x-auto rounded-lg border bg-muted p-3 text-left text-xs whitespace-pre-wrap">
        {error.message || 'Error sin mensaje'}{error.digest ? `\nCódigo: ${error.digest}` : ''}
      </pre>
      <div className="flex gap-2">
        <Button variant="outline" onClick={reset}><RotateCcwIcon /> Reintentar</Button>
        <Button onClick={() => window.location.reload()}><RefreshCwIcon /> Recargar</Button>
      </div>
    </main>
  );
}
