import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeftIcon } from 'lucide-react';
import { requerirSesion } from '@/lib/auth';
import { confMeta, faltaConf, listarPlantillasMeta } from '@/lib/meta-wa';
import type { BotonForm } from '@/lib/plantillas-form';
import { modeloPorId } from '@/lib/plantillas-modelos';
import { Encabezado } from '@/components/shell';
import { FormPlantilla, type InicialPlantilla } from '@/components/plantillas/form-plantilla';

export const metadata: Metadata = { title: 'Nueva plantilla' };

/** "Duplicar": la plantilla elegida como punto de partida (la imagen se vuelve a elegir) */
async function copiaDe(nombre: string, idioma: string): Promise<InicialPlantilla | undefined> {
  const c = await confMeta();
  if (faltaConf(c)) return undefined;
  const p = (await listarPlantillasMeta(c).catch(() => [])).find((x) => x.name === nombre && x.language === idioma);
  if (!p) return undefined;
  const comp = (t: string) => p.components.find((x) => x.type === t);
  const cab = comp('HEADER');
  const cuerpo = comp('BODY');
  const botones: BotonForm[] = (comp('BUTTONS')?.buttons ?? []).flatMap((b): BotonForm[] => {
    if (b.type === 'QUICK_REPLY') return [{ tipo: 'respuesta', texto: b.text }];
    if (b.type === 'URL') return [{ tipo: 'enlace', texto: b.text, url: b.url ?? '', ejemplo: '' }];
    if (b.type === 'PHONE_NUMBER') return [{ tipo: 'llamada', texto: b.text, telefono: b.phone_number ?? '' }];
    return [];
  });
  return {
    nombre: `${p.name}_2`.slice(0, 512),
    categoria: p.category === 'UTILITY' ? 'UTILITY' : 'MARKETING',
    idioma: p.language,
    encabezado: cab?.format === 'IMAGE' ? 'imagen' : cab?.format === 'TEXT' ? 'texto' : 'ninguno',
    encabezado_texto: cab?.format === 'TEXT' ? cab.text ?? '' : '',
    cuerpo: cuerpo?.text ?? '',
    ejemplos: cuerpo?.example?.body_text?.[0] ?? [],
    pie: comp('FOOTER')?.text ?? '',
    botones,
  };
}

export default async function NuevaPlantillaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requerirSesion();
  const sp = await searchParams;
  const copia = sp.copiar && sp.idioma ? await copiaDe(sp.copiar, sp.idioma) : undefined;
  const modelo = copia ? undefined : modeloPorId(sp.modelo);
  return (
    <>
      <Link href="/panel/plantillas" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" /> Plantillas
      </Link>
      <Encabezado
        titulo={copia ? `Nueva plantilla (copia de ${sp.copiar})` : 'Nueva plantilla'}
        descripcion="Elige un modelo o escribe el mensaje, agrega imagen y botones, y envíalo a Meta para que lo apruebe."
      />
      <FormPlantilla key={modelo?.id ?? sp.copiar ?? 'nueva'} inicial={copia} modelo={modelo?.id} />
    </>
  );
}
