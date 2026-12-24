'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTheme } from 'next-themes';
import {
  BellRingIcon, CloudRainIcon, CoinsIcon, SendIcon, HomeIcon, LogOutIcon, MenuIcon, MoonIcon, SettingsIcon, SunIcon,
  UsersIcon, MonitorIcon, MapIcon, BrainCircuitIcon, GlobeIcon, FileTextIcon, type LucideIcon,
} from 'lucide-react';
import { Dialog, DialogTitle, SheetContent } from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';
import { cn, iniciales } from '@/lib/utils';
import { salir } from '@/app/panel/login/actions';

type Item = { href: string; label: string; icon: LucideIcon };

/** Menú por secciones: lo del día a día arriba, los ajustes abajo */
const SECCIONES: { titulo?: string; items: Item[] }[] = [
  { items: [{ href: '/panel', label: 'Inicio', icon: HomeIcon }] },
  {
    titulo: 'Clientes',
    items: [
      { href: '/panel/usuarios', label: 'Usuarios', icon: UsersIcon },
      { href: '/panel/mapa', label: 'Mapa de clientes', icon: MapIcon },
      { href: '/panel/alertas', label: 'Alertas de lluvia', icon: CloudRainIcon },
    ],
  },
  {
    titulo: 'WhatsApp',
    items: [
      { href: '/panel/campanas', label: 'Difusiones', icon: SendIcon },
      { href: '/panel/plantillas', label: 'Plantillas', icon: FileTextIcon },
      { href: '/panel/ia', label: 'Conversaciones con IA', icon: BrainCircuitIcon },
      { href: '/panel/app-web', label: 'Notificaciones', icon: BellRingIcon },
    ],
  },
  { titulo: 'Análisis', items: [{ href: '/panel/consumo', label: 'Consumo de mensajes', icon: CoinsIcon }] },
  {
    titulo: 'Ajustes',
    items: [
      { href: '/panel/paises', label: 'Países', icon: GlobeIcon },
      { href: '/panel/configuracion', label: 'Configuración', icon: SettingsIcon },
    ],
  },
];

function Navegacion({ onNavegar }: { onNavegar?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="grid gap-5 overflow-y-auto px-3 pb-4" aria-label="Menú principal">
      {SECCIONES.map((s, i) => (
        <div key={s.titulo ?? i} className="grid gap-0.5">
          {s.titulo && <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-sidebar-muted">{s.titulo}</p>}
          {s.items.map(({ href, label, icon: Icon }) => {
            const activo = href === '/panel' ? pathname === '/panel' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavegar}
                aria-current={activo ? 'page' : undefined}
                className={cn(
                  'group relative flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-sidebar-foreground transition-colors hover:bg-white/5 hover:text-white',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-accent-foreground',
                  activo && 'bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                )}
              >
                {activo && <span className="absolute inset-y-2 -left-3 w-1 rounded-r-full bg-sidebar-accent-foreground" aria-hidden />}
                <Icon className="size-[18px] shrink-0" />
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function MenuTema() {
  const { theme, setTheme } = useTheme();
  const opciones = [
    { v: 'light', label: 'Claro', icon: SunIcon },
    { v: 'dark', label: 'Oscuro', icon: MoonIcon },
    { v: 'system', label: 'Sistema', icon: MonitorIcon },
  ];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Cambiar tema">
          <SunIcon className="dark:hidden" />
          <MoonIcon className="hidden dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-36">
        {opciones.map(({ v, label, icon: Icon }) => (
          <DropdownMenuItem key={v} onClick={() => setTheme(v)} className={cn(theme === v && 'font-semibold')}>
            <Icon /> {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Shell({ admin, children }: { admin: { nombre: string; usuario: string }; children: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const router = useRouter();

  return (
    <div className="flex min-h-dvh">
      {/* Barra lateral (escritorio) */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-sidebar lg:flex">
        <div className="flex h-16 shrink-0 items-center px-6">
          <Logo claro />
        </div>
        <Navegacion />
        <div className="mt-auto border-t border-sidebar-border px-6 py-4 text-xs text-sidebar-muted">
          IAGRO · Santa Cruz, Bolivia
        </div>
      </aside>

      {/* Menú lateral (celular) */}
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <SheetContent className="bg-sidebar text-sidebar-foreground">
          <DialogTitle className="sr-only">Menú</DialogTitle>
          <div className="flex h-16 items-center px-6">
            <Logo claro />
          </div>
          <Navegacion onNavegar={() => setAbierto(false)} />
        </SheetContent>
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border/60 bg-background/85 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setAbierto(true)} aria-label="Abrir menú">
            <MenuIcon />
          </Button>
          <Logo className="lg:hidden" conTexto={false} />
          <div className="ml-auto flex items-center gap-1">
            <MenuTema />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="ml-1 flex size-10 cursor-pointer items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                  aria-label="Cuenta"
                >
                  {iniciales(admin.nombre)}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  {admin.nombre}
                  <span className="block text-xs font-normal text-muted-foreground">@{admin.usuario}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={async () => { await salir(); router.replace('/panel/login'); router.refresh(); }} className="text-destructive">
                  <LogOutIcon /> Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

export function Encabezado({ titulo, descripcion, children }: { titulo: string; descripcion?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">{titulo}</h1>
        {descripcion && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted-foreground">{descripcion}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
