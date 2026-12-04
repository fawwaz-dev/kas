'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  CheckSquare,
  Upload,
  FileSpreadsheet,
  ShieldAlert,
  LogOut,
  Loader2,
  Wallet,
  PanelLeft,
  MoreVertical,
} from 'lucide-react'
import { signOutAction } from '@/app/actions/auth'
import { createClient } from '@/lib/supabase/client'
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
  '/bayar': 'Bayar Kas',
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
  const router = useRouter()
  const [signingOut, startSignOut] = useTransition()

  function handleSignOut() {
    startSignOut(async () => {
      try {
        const supabase = createClient()
        await supabase.auth.signOut()
      } catch {
        // ignore client signout error and let server action clear cookies
      }
      await signOutAction()
      router.replace('/login')
      router.refresh()
    })
  }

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
      label: 'Bayar Kas',
      icon: Upload,
    },
    {
      href: '/pengajuan',
      label: 'Pengajuan Dana',
      icon: FileSpreadsheet,
    },
  ]

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand Identity (Non-competing, calm header) */}
      <div className="flex h-14 items-center gap-2.5 px-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 text-sm font-semibold tracking-[-0.015em]"
        >
          <div className="bg-foreground text-background flex size-6 items-center justify-center rounded-md">
            <Wallet className="size-3.5" />
          </div>
          <span className="truncate">{classNameTitle}</span>
        </Link>
      </div>

      {/* Navigation Only — no competing primary CTA in sidebar */}
      <nav className="flex-1 space-y-6 px-3 py-3">
        <div className="space-y-1">
          <p className="text-muted-foreground px-2.5 pb-1 text-xs font-medium">
            Menu Anggota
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
                  'flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors',
                  active
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                    : 'text-muted-foreground font-normal hover:bg-sidebar-accent/70 hover:text-sidebar-foreground'
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            )
          })}
        </div>

        {profile.role === 'admin' && (
          <div className="space-y-1">
            <p className="text-muted-foreground px-2.5 pb-1 text-xs font-medium">
              Pengurus Kelas
            </p>
            <Link
              href="/admin"
              onClick={onNavigate}
              className={cn(
                'flex h-9 items-center justify-between rounded-md px-2.5 text-sm transition-colors',
                pathname.startsWith('/admin')
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                  : 'text-muted-foreground font-normal hover:bg-sidebar-accent/70 hover:text-sidebar-foreground'
              )}
            >
              <span className="flex items-center gap-2.5 truncate">
                <ShieldAlert className="size-4 shrink-0" />
                <span className="truncate">Panel Bendahara</span>
              </span>
              {pendingAdminCount > 0 && (
                <Badge
                  variant="secondary"
                  className="h-5 px-1.5 text-xs font-medium tabular-nums"
                >
                  {pendingAdminCount}
                </Badge>
              )}
            </Link>
          </div>
        )}
      </nav>

      {/* Account Footer (Secondary Info) */}
      <div className="border-t border-sidebar-border/60 p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex w-full items-center gap-2.5 rounded-lg p-2 text-left text-sm transition-colors cursor-pointer"
            >
              <Avatar className="size-8 rounded-lg border">
                <AvatarFallback className="rounded-lg text-xs font-medium">
                  {getInitials(profile.full_name || profile.email)}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left leading-snug">
                <span className="truncate text-sm font-medium">
                  {profile.full_name || profile.email}
                </span>
                <span className="text-muted-foreground truncate text-xs font-normal">
                  {profile.role === 'admin' ? 'Bendahara' : 'Anggota'}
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
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium leading-none">
                  {profile.full_name || 'Anggota'}
                </p>
                <p className="text-muted-foreground text-xs leading-none">
                  {profile.nim ? `NIM: ${profile.nim}` : profile.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={signingOut}
              onSelect={(e) => {
                e.preventDefault()
                handleSignOut()
              }}
              className="text-destructive focus:text-destructive"
            >
              {signingOut ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogOut className="size-4" />
              )}
              <span>{signingOut ? 'Mengeluarkan...' : 'Keluar dari akun'}</span>
            </DropdownMenuItem>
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
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-5 lg:px-8">
          <div className="flex items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 lg:hidden -ml-1.5"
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
              className="hidden size-8 lg:inline-flex -ml-1.5"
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

            <span className="text-muted-foreground text-sm font-normal">
              {currentPage}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 flex-col p-5 md:p-8">
          <div className="mx-auto w-full max-w-5xl space-y-8">{children}</div>
        </main>
      </div>
    </div>
  )
}
