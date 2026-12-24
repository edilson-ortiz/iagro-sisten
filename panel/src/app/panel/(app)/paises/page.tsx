import type { Metadata } from 'next';
import Link from 'next/link';
import { GlobeIcon, PhoneIcon, SettingsIcon } from 'lucide-react';
import { requerirSesion } from '@/lib/auth';
import { listarNumerosPrueba, listarPaises } from '@/lib/datos-paises';
import { Encabezado } from '@/components/shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EditorPaises, NumerosPrueba } from '@/components/paises/editor-paises';

export const metadata: Metadata = { title: 'Países' };

export default async function PaisesPage() {
  await requerirSesion();
  const [paises, numeros] = await Promise.all([listarPaises(), listarNumerosPrueba()]);
  return (
    <>
      <Encabezado
        titulo="Países"
        descripcion="El bot reconoce el país por el código del número (591 Bolivia, 55 Brasil, 54 Argentina) y responde en su idioma, con sus planes, su moneda y su QR de pago. Un país apagado no se detecta: sus números se atienden como Bolivia."
      >
        <Button variant="outline" asChild><Link href="/panel/configuracion#planes"><SettingsIcon /> Planes por país</Link></Button>
      </Encabezado>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><GlobeIcon className="size-5 text-primary" /> Perfiles de país</CardTitle>
          <CardDescription>Idioma del bot, moneda de los planes y el texto que acompaña al QR de pago. Bolivia siempre queda activo.</CardDescription>
        </CardHeader>
        <CardContent><EditorPaises paises={paises} /></CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><PhoneIcon className="size-5 text-primary" /> Números de prueba</CardTitle>
          <CardDescription>
            Para probar otro país con un número de Bolivia: el bot atiende a estos números como si fueran del país elegido (aunque ese país esté apagado).
          </CardDescription>
        </CardHeader>
        <CardContent><NumerosPrueba numeros={numeros} paises={paises.map((p) => ({ codigo: p.codigo, nombre: p.nombre, bandera: p.bandera }))} /></CardContent>
      </Card>
    </>
  );
}
