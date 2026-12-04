'use client'

import { useActionState } from 'react'
import { Wallet, Loader2 } from 'lucide-react'
import {
  signInAction,
  signUpAction,
  type AuthActionState,
} from '@/app/actions/auth'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const initialState: AuthActionState = {}

export function LoginForm() {
  const [signInState, signInFormAction, signInPending] = useActionState(
    signInAction,
    initialState
  )
  const [signUpState, signUpFormAction, signUpPending] = useActionState(
    signUpAction,
    initialState
  )

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div className="flex items-center gap-2 self-center font-medium">
        <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
          <Wallet className="size-4" />
        </div>
        <span>KasFlow Kelas</span>
      </div>

      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Selamat Datang</CardTitle>
          <CardDescription>
            Masuk dengan akun anggota atau daftar baru untuk mengakses kas kelas
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="signin">Masuk</TabsTrigger>
              <TabsTrigger value="signup">Daftar</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form action={signInFormAction} className="grid gap-4">
                {signInState.error && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {signInState.error}
                  </div>
                )}

                <div className="grid gap-2">
                  <Label htmlFor="signin-email">Email</Label>
                  <Input
                    id="signin-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nama@kampus.ac.id"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="signin-password">Password</Label>
                  <Input
                    id="signin-password"
                    name="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={signInPending}
                >
                  {signInPending && <Loader2 className="animate-spin" />}
                  Masuk
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form action={signUpFormAction} className="grid gap-4">
                {signUpState.error && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {signUpState.error}
                  </div>
                )}

                {signUpState.success && (
                  <div className="rounded-md border bg-muted px-3 py-2 text-xs text-foreground">
                    {signUpState.success}
                  </div>
                )}

                <div className="grid gap-2">
                  <Label htmlFor="signup-name">Nama Lengkap</Label>
                  <Input
                    id="signup-name"
                    name="full_name"
                    type="text"
                    required
                    placeholder="Budi Santoso"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="signup-nim">
                    NIM / No. Absen{' '}
                    <span className="text-muted-foreground font-normal">
                      (Opsional)
                    </span>
                  </Label>
                  <Input
                    id="signup-nim"
                    name="nim"
                    type="text"
                    placeholder="240101012"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nama@kampus.ac.id"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <Input
                    id="signup-password"
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Minimal 6 karakter"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={signUpPending}
                >
                  {signUpPending && <Loader2 className="animate-spin" />}
                  Buat Akun Anggota
                </Button>

                <p className="text-muted-foreground text-center text-xs">
                  Pendaftar pertama otomatis ditetapkan sebagai Bendahara.
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <div className="text-muted-foreground text-center text-xs text-balance">
        Seluruh catatan mutasi, bukti transfer, dan nota belanja dapat diaudit
        secara transparan oleh anggota kelas.
      </div>
    </div>
  )
}
