'use client'

import { useState } from 'react'
import { Loader2, NotebookPen, Sparkles } from 'lucide-react'
import { useEditorStore } from '@/store/editor-store'
import { extractOutlines } from '@/lib/notes-outline'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { toast } from '@/hooks/use-toast'
import { t } from "@/lib/i18n";

/**
 * v0.19 (Wave 4) — AI speaker-notes generation with a review gate.
 *
 * The page OUTLINE (titles + bullets, extracted by lib/notes-outline —
 * the model sees content, not geometry) goes to /api/ai/notes; the
 * reply renders as one EDITABLE textarea per page; Apply writes each
 * page's notes via setPageNotes. Nothing lands unreviewed.
 */
export function NotesAIGenerator() {
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<{ page: number; text: string }[]>([])

  const generate = async () => {
    if (busy) return
    const s = useEditorStore.getState()
    const outline = extractOutlines(s.pages)
    if (!outline.length) {
      toast({ title: t("notes-aigenerator.no_pages_to_write_notes") })
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/ai/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outline, tone: 'confident' }),
      })
      const data = (await res.json()) as { notes?: { page: number; text: string }[]; error?: string }
      if (!res.ok || !data.notes?.length) throw new Error(data.error ?? t("image-ai.generation_failed"))
      setDraft(data.notes)
      setOpen(true)
    } catch (e) {
      toast({
        title: t("notes-aigenerator.notes_generation"),
        description: e instanceof Error ? e.message : t("notes-aigenerator.failed_try_again"),
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  const apply = () => {
    const s = useEditorStore.getState()
    let written = 0
    for (const n of draft) {
      const page = s.pages[n.page - 1]
      if (page?.id) {
        s.setPageNotes(page.id, n.text)
        written++
      }
    }
    toast({ title: `Notes written for ${written} page${written === 1 ? '' : 's'}`, description: t("notes-aigenerator.edit_them_any_time_they") })
    setOpen(false)
  }

  const pages = useEditorStore((s) => s.pages)

  return (
    <>
      <button
        className="flex items-center gap-1 text-[11px] text-[#EB1B3C] hover:text-[#4de0e8] px-1.5 h-7 rounded-md hover:bg-[#EB1B3C]/10 font-semibold"
        onClick={() => void generate()}
        disabled={busy}
        title={t("notes-aigenerator.generate_speaker_notes_for_every_page_wi")}
        aria-label={t("notes-aigenerator.generate_speaker_notes_with_ai")}
        data-testid="notes-ai-generate"
      >
        {busy ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
        {t("notes-ai.generate_with_ai")}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[560px] max-h-[80vh] overflow-y-auto rounded-2xl bg-[#14161B] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-1.5 text-[15px]">
              <NotebookPen size={15} className="text-[#EB1B3C]" /> {t("notes-aigenerator.speaker_notes_review_edit")}
            </DialogTitle>
          </DialogHeader>
          <p className="text-[12px] text-white/55 -mt-1 mb-2 leading-snug">
            {t("notes-ai.drafts_for", { count: draft.length, noun: draft.length === 1 ? t("export-dialog.page_one") : t("export-dialog.page_many") })}
            {t("notes-ai.drafts_for_2")}
          </p>
          <div className="space-y-2.5">
            {draft.map((n, i) => (
              <div key={n.page}>
                <div className="text-[11px] font-semibold text-white/60 mb-1 flex items-baseline gap-2">
                  {t("notes-ai.page_n", { n: n.page })}
                  <span className="text-white/35 font-normal truncate">
                    {pages[n.page - 1]
                      ? (pages[n.page - 1].elements ?? [])
                          .filter((e) => e.type === 'text')
                          .sort((a, b) => b.fontSize - a.fontSize)[0]?.text?.slice(0, 46) ?? '—'
                      : '—'}
                  </span>
                </div>
                <textarea
                  value={n.text}
                  onChange={(e) =>
                    setDraft((d) => d.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))
                  }
                  className="w-full h-20 resize-none rounded-lg bg-black/30 border border-white/10 px-2.5 py-2 text-[12.5px] text-white/85 focus:outline-none focus:border-[#EB1B3C]"
                  aria-label={t("notes-aigenerator.notes_for_page", { v1: n.page })}
                  maxLength={600}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 mt-1">
            <Button variant="ghost" className="h-9 text-[12px] text-white/70 hover:text-white" onClick={() => setOpen(false)}>
              {t("profile-panel.cancel")}
            </Button>
            <Button className="btn-cv h-9 px-4 text-[12px]" onClick={apply}>
              {t("notes-aigenerator.apply_to_pages")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
