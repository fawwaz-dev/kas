'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  CheckSquare,
  Upload,
  FileSpreadsheet,
  ShieldAlert,
  LogOut,
  Wallet,
  PanelLeft,
  MoreVertical,
  PlusCircle,
} from 'lucide-react'
import { signOutAction } from '@/app/actions/auth'
import type { Profile } from '@/lib/types'
import { cn, getInitials } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from './theme-toggle'

export interface SidebarDataProps {
  profile: Profile
  classNameTitle: string
  pendingAdminCount: number
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Ringkasan & Buku Kas',
  '/iuran': 'Ceklis Kas Rutin',
  '/bayar': 'Upload Bukti Bayar',
  '/pengajuan': 'Pengajuan & Nota',
  '/admin': 'Panel Bendahara',
}

export function SidebarContentList({
  profile,
  classNameTitle,
  pendingAdminCount,
  onNavigate,
}: SidebarDataProps & { onNavigate?: () => void }) {
  const pathname = usePathname()

  const navItems = [
    {
      href: '/',
      label: 'Ringkasan & Buku Kas',
      icon: LayoutDashboard,
    },
    {
      href: '/iuran',
      label: 'Ceklis Kas Rutin',
      icon: CheckSquare,
    },
    {
      href: '/bayar',
      label: 'Upload Bukti Bayar',
      icon: Upload,
    },
    {
      href: '/pengajuan',
      label: 'Pengajuan & Nota',
      icon: FileSpreadsheet,
    },
    ...(profile.role === 'admin'
      ? [
          {
            href: '/admin',
            label: 'Panel Bendahara',
            icon: ShieldAlert,
            badge: pendingAdminCount > 0 ? pendingAdminCount : undefined,
          },
        ]
      : []),
  ]

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-12 items-center gap-2 px-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2 font-semibold text-sm tracking-tight"
        >
          <div className="bg-sidebar-primary text-sidebar-primary-foreground flex size-6 items-center justify-center rounded-md">
            <Wallet className="size-3.5" />
          </div>
          <span className="truncate">{classNameTitle}</span>
        </Link>
      </div>

      <div className="px-3 pt-2 pb-1">
        <Button
          asChild
          size="sm"
          className="w-full justify-start gap-2 shadow-none"
        >
          <Link href="/bayar" onClick={onNavigate}>
            <PlusCircle className="size-4" />
            <span>Bayar Kas Cepat</span>
          </Link>
        </Button>
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-3">
        <p className="text-muted-foreground px-2 pb-1.5 text-xs font-medium">
          Menu
        </p>
        {navItems.map((item) => {
          const Icon = item.icon
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                'flex items-center justify-between rounded-md px-2.5 py-2 text-sm transition-colors',
                active
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                  : 'text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground'
              )}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <Badge
                  variant="secondary"
                  className="h-5 px-1.5 text-[11px] tabular-nums"
                >
                  {item.badge}
                </Badge>
              )}
            </Link>
          )
        })}
      </nav>

      <div className="p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex w-full items-center gap-2.5 rounded-lg p-2 text-left text-sm transition-colors cursor-pointer"
            >
              <Avatar className="size-8 rounded-lg border">
                <AvatarFallback className="rounded-lg text-xs">
                  {getInitials(profile.full_name || profile.email)}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-xs leading-tight">
                <span className="truncate font-medium">
                  {profile.full_name || profile.email}
                </span>
                <span className="text-muted-foreground truncate text-[11px]">
                  {profile.role === 'admin' ? 'Bendahara' : 'Anggota'} &bull;{' '}
                  {profile.email}
                </span>
              </div>
              <MoreVertical className="text-muted-foreground ml-auto size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            side="top"
            className="w-56 rounded-lg"
          >
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-xs font-medium leading-none">
                  {profile.full_name || 'Anggota'}
                </p>
                <p className="text-muted-foreground text-xs leading-none">
                  {profile.nim ? `NIM: ${profile.nim}` : profile.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <form action={signOutAction}>
              <DropdownMenuItem asChild>
                <button type="submit" className="w-full cursor-pointer">
                  <LogOut className="size-3.5" />
                  Keluar dari akun
                </button>
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}

export function AppShellFrame({
  sidebarSlot,
  children,
}: {
  sidebarSlot: React.ReactNode
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [desktopCollapsed, setDesktopCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const currentPage =
    Object.entries(ROUTE_TITLES).find(([route]) =>
      route === '/' ? pathname === '/' : pathname.startsWith(route)
    )?.[1] ?? 'Dashboard'

  return (
    <div className="bg-sidebar flex min-h-svh w-full">
      {!desktopCollapsed && (
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-0 h-svh">{sidebarSlot}</div>
        </aside>
      )}

      <div className="bg-background relative flex min-w-0 flex-1 flex-col lg:m-2 lg:rounded-xl lg:border lg:shadow-xs">
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4 lg:px-6">
          <div className="flex items-center gap-1.5">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 lg:hidden -ml-1"
                >
                  <PanelLeft className="size-4" />
                  <span className="sr-only">Buka sidebar</span>
                </Button>
              </SheetTrigger>
              <SheetContent
                className="w-64 p-0"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('a')) {
                    setMobileOpen(false)
                  }
                }}
              >
                <SheetTitle className="sr-only">Menu Navigasi</SheetTitle>
                {sidebarSlot}
              </SheetContent>
            </Sheet>

            <Button
              variant="ghost"
              size="icon"
              className="hidden size-7 lg:inline-flex -ml-1"
              onClick={() => setDesktopCollapsed((v) => !v)}
              title="Toggle Sidebar"
            >
              <PanelLeft className="size-4" />
              <span className="sr-only">Toggle Sidebar</span>
            </Button>

            <Separator
              orientation="vertical"
              className="mx-1.5 data-[orientation=vertical]:h-4"
            />

            <h1 className="text-sm font-medium">{currentPage}</h1>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 flex-col gap-6 p-4 md:p-6">
          <div className="mx-auto w-full max-w-6xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  )
}
