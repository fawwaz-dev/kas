'use client'

import { Eye, ExternalLink, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

interface ProofViewerButtonProps {
  url: string | null | undefined
  label?: string
  title?: string
  compact?: boolean
}

export function ProofViewerButton({
  url,
  label = 'Lihat Bukti',
  title = 'Pratinjau Bukti / Nota',
  compact = false,
}: ProofViewerButtonProps) {
  if (!url) return null

  const isPdf = url.toLowerCase().split('?')[0].endsWith('.pdf')

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size={compact ? 'sm' : 'default'}
          className={compact ? 'h-7 px-2.5 text-xs' : 'h-8 text-xs'}
        >
          <Eye className="size-3.5" />
          {label}
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-2xl p-0 overflow-hidden gap-0">
        <DialogHeader className="border-b px-6 py-4 flex-row items-center justify-between space-y-0 pr-12">
          <div>
            <DialogTitle className="text-sm">{title}</DialogTitle>
            <DialogDescription className="text-xs mt-0.5">
              Dokumen asli tersimpan secara transparan di penyimpanan kas kelas
            </DialogDescription>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <a href={url} target="_blank" rel="noopener noreferrer">
              Tab Baru
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
        </DialogHeader>

        <div className="max-h-[75vh] overflow-auto bg-muted/50 p-5">
          {isPdf ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <div className="rounded-2xl bg-background p-4 shadow-xs border">
                <FileText className="size-10 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium">
                Lampiran ini menggunakan format PDF
              </p>
              <Button size="sm" asChild>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  Buka Dokumen PDF
                  <ExternalLink className="size-3.5" />
                </a>
              </Button>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={title}
              className="mx-auto max-h-[66vh] w-auto rounded-xl border bg-background object-contain shadow-sm"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
