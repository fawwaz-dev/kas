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
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react'
import { toast } from 'sonner'
import { changeOwnPasswordAction, signOutAction } from '@/app/actions/auth'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'
import {
  cn,
  getInitials,
  isBillableRole,
  isStaffRole,
  ROLE_LABELS,
} from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  '/admin': 'Panel Pengurus',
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

  const [passwordOpen, setPasswordOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  function resetPasswordForm() {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setShowPasswords(false)
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    if (newPassword.length < 6) {
      toast.error('Password baru minimal 6 karakter.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Konfirmasi password baru tidak cocok.')
      return
    }

    setSavingPassword(true)
    try {
      const res = await changeOwnPasswordAction({
        currentPassword,
        newPassword,
      })
      if (res.error) {
        toast.error(res.error)
      } else if (res.success) {
        toast.success(res.success)
        resetPasswordForm()
        setPasswordOpen(false)
      }
    } finally {
      setSavingPassword(false)
    }
  }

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

  const isBillable = isBillableRole(profile.role)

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
    ...(isBillable
      ? [
          {
            href: '/bayar',
            label: 'Bayar Kas',
            icon: Upload,
          },
        ]
      : []),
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

        {isStaffRole(profile.role) && (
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
                <span className="truncate">
                  {profile.role === 'admin'
                    ? 'Panel Admin & Kas'
                    : 'Panel Bendahara'}
                </span>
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
                  {ROLE_LABELS[profile.role] || 'Anggota'}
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
              onSelect={() => {
                resetPasswordForm()
                setPasswordOpen(true)
              }}
            >
              <KeyRound className="size-4" />
              <span>Ganti password</span>
            </DropdownMenuItem>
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

      {/* Dialog Ganti Password Pengguna */}
      <Dialog
        open={passwordOpen}
        onOpenChange={(open) => {
          setPasswordOpen(open)
          if (!open) resetPasswordForm()
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ganti Password Akun</DialogTitle>
            <DialogDescription>
              Masukkan password saat ini lalu buat password baru minimal 6
              karakter.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="curr-pass">Password Saat Ini</Label>
                <button
                  type="button"
                  onClick={() => setShowPasswords((v) => !v)}
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs cursor-pointer"
                >
                  {showPasswords ? (
                    <>
                      <EyeOff className="size-3.5" />
                      Sembunyikan
                    </>
                  ) : (
                    <>
                      <Eye className="size-3.5" />
                      Tampilkan
                    </>
                  )}
                </button>
              </div>
              <Input
                id="curr-pass"
                type={showPasswords ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Masukkan password lama"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-pass">Password Baru</Label>
              <Input
                id="new-pass"
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="conf-pass">Konfirmasi Password Baru</Label>
              <Input
                id="conf-pass"
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi password baru"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPasswordOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={savingPassword}>
                {savingPassword && <Loader2 className="animate-spin" />}
                Simpan Password
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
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
