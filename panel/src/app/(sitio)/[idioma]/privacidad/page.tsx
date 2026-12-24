import type { Metadata } from 'next';
import { idiomaDe, metaPagina } from '@/lib/i18n/meta';
import { PRIVACIDAD } from '@/lib/i18n/sitio/legales';
import { DocumentoLegal } from '@/components/sitio/documento-legal';

type Props = { params: Promise<{ idioma: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const idioma = await idiomaDe(params);
  const d = PRIVACIDAD[idioma];
  return metaPagina(idioma, '/privacidad', `${d.titulo} — Iagro`, d.descripcion);
}

export default async function Pagina({ params }: Props) {
  const idioma = await idiomaDe(params);
  return <DocumentoLegal doc={PRIVACIDAD[idioma]} idioma={idioma} />;
}
