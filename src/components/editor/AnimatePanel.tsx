'use client'

import { useState } from 'react'
import { Sparkles, X, Zap, Play, RotateCcw, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Volume2 } from 'lucide-react'
import { useEditorStore } from '@/store/editor-store'
import { ANIMATION_KINDS, TRANSITION_KINDS } from '@/lib/animations'
import { SFX_PACK, isSfxId } from '@/lib/assets/sfx-pack'
import { playSfx } from '@/lib/sfx'
import type { AnimationDirection, AnimationEasing, AnimationKind, AnimationSpeed, ElementAnimation, PageTransition } from '@/lib/types'
import { SPEED_PRESETS } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import { t as tx } from "@/lib/i18n";
import { t } from "@/lib/i18n";

const EASINGS: { id: AnimationEasing; label: string }[] = [
  { id: 'linear', label: tx("animate-panel.linear") },
  { id: 'easeIn', label: tx("animate-panel.ease_in") },
  { id: 'easeOut', label: tx("animate-panel.ease_out") },
  { id: 'easeInOut', label: t("animate-panel.ease_in_out") },
  { id: 'spring', label: tx("animate-panel.spring") },
]

const DIRECTIONS: { id: AnimationDirection; label: string; icon: typeof ArrowLeft }[] = [
  { id: 'left', label: tx("animate-panel.from_left"), icon: ArrowLeft },
  { id: 'right', label: tx("animate-panel.from_right"), icon: ArrowRight },
  { id: 'up', label: tx("animate-panel.from_bottom"), icon: ArrowUp },
  { id: 'down', label: tx("animate-panel.from_top"), icon: ArrowDown },
]

/**
 * Animate panel (canva-style side panel) — tabs: Page / Element.
 * Element tab animates the current selection; Page tab sets the page
 * transition + Magic Animate for the whole page.
 */
export function AnimatePanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'page' | 'element'>('page')
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const setElementAnimation = useEditorStore((s) => s.setElementAnimation)
  const setPageTransition = useEditorStore((s) => s.setPageTransition)
  const magicAnimateCurrentPage = useEditorStore((s) => s.magicAnimateCurrentPage)
  const clearPageAnimations = useEditorStore((s) => s.clearPageAnimations)
  const setPreviewOpen = useEditorStore((s) => s.setPreviewOpen)
  const pages = useEditorStore((s) => s.pages)
  const currentPage = useEditorStore((s) => s.currentPage)
  const [speed, setSpeed] = useState<AnimationSpeed>('medium')
  const [showSpeed, setShowSpeed] = useState(false)

  const page = pages[currentPage]
  const selection = selectedIds.length > 0
  const selectedAnim = selection
    ? page.elements.find((e) => e.id === selectedIds[0])?.animation
    : undefined
  const pageTransition = page?.transition

  const applyKind = (kind: AnimationKind) => {
    if (!selection) return
    if (kind === 'none') {
      setElementAnimation(selectedIds, null)
      return
    }
    const base: ElementAnimation = {
      kind,
      duration: SPEED_PRESETS[speed],
      delay: 0,
      easing: kind === 'pop' ? 'spring' : 'easeOut',
      direction: kind === 'rise' ? 'up' : kind === 'pan' || kind === 'wipe' ? 'left' : undefined,
    }
    setElementAnimation(selectedIds, base)
  }

  const patchAnim = (patch: Partial<ElementAnimation>) => {
    if (!selection || !selectedAnim) return
    setElementAnimation(selectedIds, { ...selectedAnim, ...patch })
  }

  const applyTransition = (kind: PageTransition['kind']) => {
    if (kind === 'none') {
      setPageTransition(null)
      return
    }
    setPageTransition({
      kind,
      duration: pageTransition?.kind === kind ? pageTransition.duration : 0.7,
      direction: pageTransition?.direction ?? 'left',
      ...(isSfxId(pageTransition?.sfxId) ? { sfxId: pageTransition.sfxId } : {}),
    })
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
        <h2 className="font-bold text-sm text-white flex items-center gap-2">
          <Zap size={15} className="text-[#02C0CC]" /> {tx("top-bar.animate")}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full text-white/70 hover:bg-white/10 hover:text-white h-7 w-7"
          onClick={onClose}
          aria-label={tx("animate-panel.close_animate_panel")}
        >
          <X size={14} />
        </Button>
      </div>

      {/* tabs — canva: Page / Element / Text (we fold text into element) */}
      <div className="px-4 pb-3 shrink-0">
        <div className="flex gap-1 rounded-lg bg-white/[0.05] p-0.5">
          {(['page', 'element'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'flex-1 rounded-md px-2 py-1.5 text-[11px] font-semibold capitalize transition-colors cursor-pointer',
                tab === t ? 'bg-white/[0.12] text-white' : 'text-white/50 hover:text-white/80'
              )}
            >
              {t === 'page' ? tx("animate-panel.page") : tx("animate-panel.element")}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-4">
        {/* ── Page tab ─────────────────────────────── */}
        {tab === 'page' && (
          <div className="space-y-4">
            {/* Magic Animate */}
            <button
              className="w-full rounded-xl bg-gradient-to-r from-[#00C4CC] to-[#7630D7] p-[1px] cursor-pointer group"
              onClick={() => {
                magicAnimateCurrentPage(speed)
                toast({ title: tx("animate-panel.magic_animate_applied"), description: tx("animate-panel.every_element_got_a_fitting") })
              }}
            >
              <div className="rounded-[11px] bg-[#16181D] px-3 py-3 flex items-center gap-2.5 group-hover:bg-transparent transition-colors">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#00C4CC] to-[#7630D7] flex items-center justify-center shrink-0">
                  <Sparkles size={16} className="text-white" />
                </div>
                <div className=" text-start">
                  <div className="text-[13px] font-bold text-white">{tx("animate-panel.magic_animate")}</div>
                  <div className="text-[11px] text-white/55">{tx("animate-panel.one_click_animate_everything_on")}</div>
                </div>
              </div>
            </button>

            {/* speed */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-white/60">{tx("animate-panel.animation_speed")}</span>
                <button
                  className="text-[10px] text-[#02C0CC] font-semibold cursor-pointer"
                  onClick={() => setShowSpeed((v) => !v)}
                >
                  {showSpeed ? t("animate-panel.hide_presets") : t("animate-panel.show_presets")}
                </button>
              </div>
              {showSpeed && (
                <div className="grid grid-cols-3 gap-1.5 mb-2">
                  {(Object.keys(SPEED_PRESETS) as AnimationSpeed[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSpeed(s)}
                      className={cn(
                        'rounded-lg border px-2 py-1.5 text-[11px] font-semibold capitalize cursor-pointer transition-colors',
                        speed === s ? 'border-[#02C0CC] bg-[#02C0CC]/10 text-white' : 'border-white/10 text-white/60 hover:border-white/25'
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* page transition */}
            <div>
              <span className="text-[11px] font-semibold text-white/60 block mb-1.5">{tx("animate-panel.page_transition")}</span>
              <p className="text-[10px] text-white/35 mb-2">{tx("animate-panel.plays_when_this_page_appears")}</p>
              <div className="grid grid-cols-2 gap-1.5">
                {TRANSITION_KINDS.map((t) => (
                  <button
                    key={t.kind}
                    onClick={() => applyTransition(t.kind)}
                    className={cn(
                      'rounded-lg border px-2.5 py-2  text-start cursor-pointer transition-colors',
                      pageTransition?.kind === t.kind
                        ? 'border-[#02C0CC] bg-[#02C0CC]/10'
                        : 'border-white/10 hover:border-white/25'
                    )}
                  >
                    <div className="text-[12px] font-semibold text-white/90">{t.label}</div>
                    <div className="text-[10px] text-white/40">{t.hint}</div>
                  </button>
                ))}
              </div>

              {pageTransition && pageTransition.kind !== 'none' && (
                <div className="mt-2.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-semibold text-white/50">{tx("animate-panel.duration")}</span>
                    <span className="text-[10px] text-white/60">{pageTransition.duration.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={2.5}
                    step={0.1}
                    value={pageTransition.duration}
                    onChange={(e) =>
                      setPageTransition({ ...pageTransition, duration: Number(e.target.value) })
                    }
                    className="w-full accent-[#02C0CC]"
                    aria-label={tx("animate-panel.transition_duration")}
                  />
                  {(pageTransition.kind === 'slide') && (
                    <div className="flex gap-1 mt-2">
                      {DIRECTIONS.map((d) => (
                        <button
                          key={d.id}
                          title={d.label}
                          onClick={() => setPageTransition({ ...pageTransition, direction: d.id })}
                          className={cn(
                            'flex-1 rounded-md border py-1.5 flex items-center justify-center cursor-pointer',
                            (pageTransition.direction ?? 'left') === d.id
                              ? 'border-[#02C0CC] bg-[#02C0CC]/10 text-white'
                              : 'border-white/10 text-white/50 hover:border-white/25'
                          )}
                        >
                          <d.icon size={12} />
                        </button>
                      ))}
                    </div>
                  )}
                  {/* Sound wave: transition SFX — the 16 offline pack sounds,
                      auditioned inline, stored on the transition config */}
                  <SfxPicker
                    label={t("animate-panel.transition_sound")}
                    value={pageTransition.sfxId}
                    onChange={(sfxId) => setPageTransition({ ...pageTransition, ...(sfxId ? { sfxId } : { sfxId: undefined }) })}
                  />
                </div>
              )}
            </div>

            {/* actions */}
            <div className="flex gap-2">
              <Button
                size="sm"
                className="flex-1 btn-brand-gradient gap-1.5"
                onClick={() => setPreviewOpen(true)}
              >
                <Play size={12} /> {tx("animate-panel.preview_animations")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-white/70 hover:bg-white/10 hover:text-white gap-1.5"
                onClick={() => clearPageAnimations()}
                title={tx("animate-panel.remove_all_animations_from_this")}
              >
                <RotateCcw size={12} /> {tx("image-ai.clear")}
              </Button>
            </div>
          </div>
        )}

        {/* ── Element tab ──────────────────────────── */}
        {tab === 'element' && (
          <div className="space-y-4">
            {!selection ? (
              <div className="text-center py-10 px-2">
                <Zap size={26} className="mx-auto text-white/20 mb-2" />
                <div className="text-[13px] font-semibold text-white/60">{tx("animate-panel.select_an_element")}</div>
                <p className="text-[11px] text-white/40 mt-1">
                  {tx("animate-panel.pick_one_or_more_elements")}
                </p>
              </div>
            ) : (
              <>
                <p className="text-[11px] text-white/50">
                  {t("animate-panel.animating_count", { count: selectedIds.length, noun: selectedIds.length > 1 ? t("animate-panel.elements_many") : t("animate-panel.element_one") })}
                </p>

                <div className="grid grid-cols-3 gap-1.5">
                  {ANIMATION_KINDS.map((k) => (
                    <button
                      key={k.kind}
                      onClick={() => applyKind(k.kind)}
                      title={k.hint}
                      className={cn(
                        'rounded-lg border px-2 py-2 text-center cursor-pointer transition-colors',
                        (selectedAnim?.kind ?? 'none') === k.kind
                          ? 'border-[#02C0CC] bg-[#02C0CC]/10'
                          : 'border-white/10 hover:border-white/25'
                      )}
                    >
                      <AnimationGlyph kind={k.kind} />
                      <div className="text-[11px] font-semibold text-white/85 mt-1">{k.label}</div>
                    </button>
                  ))}
                </div>

                {/* timing controls */}
                {selectedAnim && selectedAnim.kind !== 'none' && (
                  <div className="space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-semibold text-white/50">{tx("animate-panel.duration")}</span>
                        <span className="text-[10px] text-white/60">{selectedAnim.duration.toFixed(1)}s</span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={4}
                        step={0.1}
                        value={selectedAnim.duration}
                        onChange={(e) => patchAnim({ duration: Number(e.target.value) })}
                        className="w-full accent-[#02C0CC]"
                        aria-label={tx("animate-panel.animation_duration")}
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-semibold text-white/50">{tx("animate-panel.delay")}</span>
                        <span className="text-[10px] text-white/60">{selectedAnim.delay.toFixed(1)}s</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={5}
                        step={0.1}
                        value={selectedAnim.delay}
                        onChange={(e) => patchAnim({ delay: Number(e.target.value) })}
                        className="w-full accent-[#02C0CC]"
                        aria-label={tx("animate-panel.animation_delay")}
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-white/50 block mb-1.5">{tx("animate-panel.easing")}</span>
                      <div className="grid grid-cols-3 gap-1">
                        {EASINGS.map((e) => (
                          <button
                            key={e.id}
                            onClick={() => patchAnim({ easing: e.id })}
                            className={cn(
                              'rounded-md border py-1 text-[10px] font-semibold cursor-pointer',
                              (selectedAnim.easing ?? 'easeOut') === e.id
                                ? 'border-[#02C0CC] bg-[#02C0CC]/10 text-white'
                                : 'border-white/10 text-white/50 hover:border-white/25'
                            )}
                          >
                            {e.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {['pan', 'rise', 'wipe', 'rotate'].includes(selectedAnim.kind) && (
                      <div>
                        <span className="text-[10px] font-semibold text-white/50 block mb-1.5">{tx("animate-panel.direction")}</span>
                        <div className="flex gap-1">
                          {DIRECTIONS.map((d) => (
                            <button
                              key={d.id}
                              title={d.label}
                              onClick={() => patchAnim({ direction: d.id })}
                              className={cn(
                                'flex-1 rounded-md border py-1.5 flex items-center justify-center cursor-pointer',
                                (selectedAnim.direction ?? 'up') === d.id
                                  ? 'border-[#02C0CC] bg-[#02C0CC]/10 text-white'
                                  : 'border-white/10 text-white/50 hover:border-white/25'
                              )}
                            >
                              <d.icon size={12} />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Sound wave: element animation SFX — fires when the
                        animation triggers (at its delay) in preview/present */}
                    <SfxPicker
                      label={t("animate-panel.entrance_sound")}
                      value={selectedAnim.sfxId}
                      onChange={(sfxId) => patchAnim({ ...(sfxId ? { sfxId } : { sfxId: undefined }) })}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function AnimationGlyph({ kind }: { kind: AnimationKind }) {
  const cls = 'mx-auto w-7 h-7 rounded-md bg-white/[0.06] flex items-center justify-center text-[#02C0CC]'
  switch (kind) {
    case 'none':
      return <div className={cls}><RotateCcw size={12} /></div>
    case 'fade':
      return <div className={cls}><span className="text-[10px] font-bold">{tx("animate-panel.fa")}</span></div>
    case 'rise':
      return <div className={cls}><ArrowUp size={12} /></div>
    case 'pan':
      return <div className={cls}><ArrowRight size={12} className="rtl:-scale-x-100" /></div>
    case 'pop':
      return <div className={cls}><span className="text-[10px] font-bold">{tx("animate-panel.po")}</span></div>
    case 'wipe':
      return <div className={cls}><span className="text-[10px] font-bold">{tx("animate-panel.wi")}</span></div>
    case 'zoom':
      return <div className={cls}><span className="text-[10px] font-bold">{tx("animate-panel.zo")}</span></div>
    case 'rotate':
      return <div className={cls}><RotateCcw size={12} className="rotate-[135deg]" /></div>
    case 'breathe':
      return <div className={cls}><span className="text-[10px] font-bold">{tx("animate-panel.br")}</span></div>
    default:
      return <div className={cls}>?</div>
  }
}

/**
 * Sound wave: the SFX picker — a compact select over the 16 offline
 * pack sounds with an inline audition button. `value` undefined =
 * "None". Changing the pick previews nothing (Preview plays it in
 * context); the speaker button auditions immediately.
 */
function SfxPicker({ label, value, onChange }: { label: string; value: string | undefined; onChange: (sfxId: string | undefined) => void }) {
  return (
    <div className="mt-2.5" data-testid="sfx-picker">
      <span className="text-[10px] font-semibold text-white/50 block mb-1.5">{label}</span>
      <div className="flex items-center gap-1.5">
        <select
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value || undefined)}
          className="min-w-0 flex-1 rounded-md border border-white/10 bg-[#16181D] px-2 py-1.5 text-[11px] text-white/85 outline-none focus:border-[#02C0CC]"
          aria-label={label}
        >
          <option value="">{tx("animate-panel.none")}</option>
          {SFX_PACK.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label} · {s.seconds}s
            </option>
          ))}
        </select>
        <button
          onClick={() => value && playSfx(value, 0.8)}
          disabled={!value}
          title={value ? tx("animate-panel.audition_this_sound") : tx("animate-panel.pick_a_sound_first")}
          aria-label={tx("animate-panel.audition", { v1: label })}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 text-white/60 transition-colors hover:text-white hover:border-white/25 disabled:opacity-40"
        >
          <Volume2 size={13} />
        </button>
      </div>
      <p className="mt-1 text-[9px] leading-snug text-white/30">
        {t("animate-panel.plays_in_preview_and_present_for_video_e")}
      </p>
    </div>
  )
}
