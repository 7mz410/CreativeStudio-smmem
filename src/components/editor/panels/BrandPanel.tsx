'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { BookMarked, Wand2, Check, Plus, Palette, ImagePlus, Trash2, Layers, Type, CloudOff, Cloud } from 'lucide-react'
import { useEditorStore, selectedElements } from '@/store/editor-store'
import { PanelShell } from './panel-shell'
import { DEFAULT_BRAND, type BrandKit, type AnyElement } from '@/lib/types'
import { createImageElement } from '@/lib/types'
import { FONTS } from '@/lib/editor-utils'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { t as tx } from "@/lib/i18n";
import { t } from "@/lib/i18n";

const BRAND_KEY = 'canvix:brandkit'

/** v0.17 (Wave 2): a server-side kit row (GET /api/brand-kits) */
interface ServerBrandKit extends BrandKit {
  id: string
  name: string
  updatedAt?: string
}

/** colour distance for "apply brand to page" nearest-colour mapping */
function colorDistance(a: string, b: string): number {
  const hex = (c: string) => {
    const h = c.replace('#', '')
    const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h
    return [parseInt(f.slice(0, 2), 16) || 0, parseInt(f.slice(2, 4), 16) || 0, parseInt(f.slice(4, 6), 16) || 0]
  }
  const [r1, g1, b1] = hex(a)
  const [r2, g2, b2] = hex(b)
  return (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2
}

/** Canva Brand panel — colors, palettes, fonts, logos + apply-brand-style.
 *  v0.17 (Wave 2): kits live SERVER-SIDE (account or anon attribution,
 *  following the browser across devices); localStorage stays as the
 *  offline fallback and write-behind cache. */
export function BrandPanel() {
  const state = useEditorStore()
  const brand = state.brand
  const setBrand = state.setBrand
  const updateElements = state.updateElements
  const selected = selectedElements(state)
  const logoInputRef = useRef<HTMLInputElement>(null)

  const [local, setLocal] = useState<BrandKit>(() => {
    if (typeof window === 'undefined') return brand ?? DEFAULT_BRAND
    try {
      const saved = localStorage.getItem(BRAND_KEY)
      if (saved) return { ...DEFAULT_BRAND, ...JSON.parse(saved) }
    } catch { /* ignore */ }
    return brand ?? DEFAULT_BRAND
  })

  // ── v0.17 (Wave 2): server-side kit state ──
  const [kits, setKits] = useState<ServerBrandKit[]>([])
  const [activeKitId, setActiveKitId] = useState<string | null>(null)
  const [synced, setSynced] = useState(true)
  const [loaded, setLoaded] = useState(false)

  // load kits on mount — server wins when it has any
  useEffect(() => {
    fetch('/api/brand-kits', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { kits: [] }))
      .then((b: { kits?: ServerBrandKit[] }) => {
        const serverKits = b.kits ?? []
        setKits(serverKits)
        if (serverKits.length) {
          const newest = serverKits[0]
          setActiveKitId(newest.id)
          const merged = { ...DEFAULT_BRAND, ...newest }
          setLocal(merged)
          useEditorStore.getState().setBrand(merged)
        }
      })
      .catch(() => { /* offline — localStorage kit stays active */ })
      .finally(() => setLoaded(true))
  }, [])

  // debounced server sync for the active kit
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pushToServer = useCallback((kit: BrandKit, id: string | null, name: string) => {
    if (syncTimer.current) clearTimeout(syncTimer.current)
    setSynced(false)
    syncTimer.current = setTimeout(async () => {
      try {
        const payload = JSON.stringify({
          name,
          colors: kit.colors,
          palettes: kit.palettes ?? [],
          headingFont: kit.headingFont,
          bodyFont: kit.bodyFont,
          logos: kit.logos ?? [],
        })
        if (id) {
          const res = await fetch(`/api/brand-kits?id=${encodeURIComponent(id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
          })
          if (res.status === 404) {
            // kit vanished (another device deleted it) — recreate
            const made = await fetch('/api/brand-kits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload })
            if (made.ok) {
              const created = (await made.json()) as { id: string }
              setActiveKitId(created.id)
            }
          }
        } else {
          const res = await fetch('/api/brand-kits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload })
          if (res.ok) {
            const created = (await res.json()) as { id: string; name: string }
            setActiveKitId(created.id)
            setKits((ks) => [{ ...kit, id: created.id, name: created.name }, ...ks])
          }
        }
        setSynced(true)
      } catch {
        setSynced(false) // offline — cache stays in localStorage
      }
    }, 800)
  }, [])

  const activeKitName = kits.find((k) => k.id === activeKitId)?.name ?? tx("brand-panel.my_brand")
  const persist = (b: BrandKit) => {
    setLocal(b)
    setBrand(b)
    try { localStorage.setItem(BRAND_KEY, JSON.stringify(b)) } catch { /* ignore */ }
    if (loaded) pushToServer(b, activeKitId, activeKitName)
  }

  const setColor = (i: number, c: string) => {
    const colors = [...local.colors]
    colors[i] = c
    persist({ ...local, colors })
  }

  const applyColor = (c: string) => {
    if (!selected.length) {
      toast({ title: tx("brand-panel.select_an_element_first") })
      return
    }
    for (const el of selected) {
      if (el.type === 'text' || ['rect', 'ellipse', 'triangle', 'star', 'path'].includes(el.type)) {
        updateElements([el.id], { fill: c })
      } else if (el.type === 'line' || el.type === 'stroke') {
        updateElements([el.id], { stroke: c })
      } else if (el.type === 'sticker') {
        toast({ title: tx("brand-panel.stickers_keep_their_own_colours") })
      }
    }
    toast({ title: tx("brand-panel.brand_colour_applied") })
  }

  const applyFont = (family: string, heading: boolean) => {
    const texts = selected.filter((e) => e.type === 'text')
    if (!texts.length) {
      toast({ title: tx("brand-panel.select_a_text_element_first") })
      return
    }
    updateElements(texts.map((t) => t.id), { fontFamily: family, bold: heading })
    toast({ title: `Brand ${heading ? 'heading' : 'body'} font applied` })
  }

  /** canva "apply brand style": recolour every element to its nearest brand colour + swap fonts */
  const applyBrandToPage = () => {
    const s = useEditorStore.getState()
    const page = s.pages[s.currentPage]
    const colors = local.colors
    let recoloured = 0
    let refonted = 0
    for (const el of page.elements) {
      const patch: Partial<Record<string, unknown>> = {}
      const current = fillColorOf(el)
      if (current && colors.length) {
        const nearest = colors.reduce((best, c) => (colorDistance(current, c) < colorDistance(current, best) ? c : best), colors[0])
        if (nearest !== current) {
          if (el.type === 'text' || ['rect', 'ellipse', 'triangle', 'star', 'path'].includes(el.type)) patch.fill = nearest
          else patch.stroke = nearest
          recoloured += 1
        }
      }
      if (el.type === 'text') {
        const big = (el as { fontSize: number }).fontSize >= 48
        const family = big ? local.headingFont : local.bodyFont
        if (family !== (el as { fontFamily: string }).fontFamily) {
          patch.fontFamily = family
          refonted += 1
        }
      }
      if (Object.keys(patch).length) updateElements([el.id], patch)
    }
    toast({ title: `Brand style applied — ${recoloured} recoloured, ${refonted} refonted` })
  }

  const savePalette = () => {
    const palettes = [local.colors, ...(local.palettes ?? [])].slice(0, 8)
    persist({ ...local, palettes })
    toast({ title: tx("brand-panel.palette_saved_to_brand_kit") })
  }

  const addLogo = async (file: File) => {
    try {
      const src = await new Promise<string>((resolve, reject) => {
        const r = new FileReader()
        r.onload = () => resolve(String(r.result))
        r.onerror = () => reject(new Error('read failed'))
        r.readAsDataURL(file)
      })
      const dims = await new Promise<{ w: number; h: number }>((resolve) => {
        const img = new window.Image()
        img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
        img.onerror = () => resolve({ w: 240, h: 240 })
        img.src = src
      })
      persist({ ...local, logos: [src, ...(local.logos ?? [])].slice(0, 8) })
      // also place it on canvas
      const s = useEditorStore.getState()
      const scale = Math.min((s.width * 0.25) / dims.w, 1)
      s.addElement(
        createImageElement(src, dims.w, dims.h, {
          x: 40, y: 40,
          width: Math.round(dims.w * scale),
          height: Math.round(dims.h * scale),
        })
      )
      toast({ title: tx("brand-panel.logo_saved_added_to_canvas") })
    } catch {
      toast({ title: tx("brand-panel.could_not_read_logo_file"), variant: 'destructive' })
    }
  }

  const addLogoToCanvas = (src: string) => {
    const img = new window.Image()
    img.onload = () => {
      const s = useEditorStore.getState()
      const scale = Math.min((s.width * 0.25) / img.naturalWidth, 1)
      s.addElement(
        createImageElement(src, img.naturalWidth, img.naturalHeight, {
          x: 40, y: 40,
          width: Math.round(img.naturalWidth * scale),
          height: Math.round(img.naturalHeight * scale),
        })
      )
    }
    img.src = src
  }

  return (
    <PanelShell title={tx("dashboard.brand")} subtitle={t("brand-panel.your_colours_fonts_palettes_logos")}>
      {/* v0.17 (Wave 2): server-side kit selector + sync state */}
      <div className="mt-2 flex items-center gap-2">
        <select
          value={activeKitId ?? ''}
          onChange={(e) => {
            const kit = kits.find((k) => k.id === e.target.value)
            if (!kit) return
            setActiveKitId(kit.id)
            const merged = { ...DEFAULT_BRAND, ...kit }
            setLocal(merged)
            useEditorStore.getState().setBrand(merged)
            try { localStorage.setItem(BRAND_KEY, JSON.stringify(merged)) } catch { /* ignore */ }
          }}
          className="flex-1 min-w-0 h-9 rounded-xl bg-white/[0.05] border border-white/10 text-white text-[12px] px-2 outline-none focus:border-[#0D2D3F] [color-scheme:dark]"
          aria-label={tx("brand-panel.active_brand_kit")}
        >
          <option value="">{activeKitId ? tx("brand-panel.choose_a_kit") : t("brand-panel.my_brand_unsaved")}</option>
          {kits.map((k) => (
            <option key={k.id} value={k.id}>{k.name}</option>
          ))}
        </select>
        <button
          onClick={() => {
            const name = prompt('Name the new brand kit', 'New brand kit')
            if (!name) return
            void (async () => {
              const res = await fetch('/api/brand-kits', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name.slice(0, 60), colors: local.colors, palettes: local.palettes ?? [], headingFont: local.headingFont, bodyFont: local.bodyFont, logos: local.logos ?? [] }),
              })
              if (res.ok) {
                const created = (await res.json()) as { id: string; name: string }
                setKits((ks) => [{ ...local, id: created.id, name: created.name }, ...ks])
                setActiveKitId(created.id)
                toast({ title: `Brand kit “${created.name}” created` })
              } else {
                toast({ title: tx("brand-panel.could_not_create_the_kit"), variant: 'destructive' })
              }
            })()
          }}
          className="h-9 px-2.5 rounded-xl border border-white/12 bg-white/[0.05] hover:bg-[#0D2D3F] hover:border-transparent text-white/80 text-[11px] font-semibold shrink-0"
          aria-label={tx("brand-panel.create_a_new_brand_kit")}
          title={tx("brand-panel.new_brand_kit")}
        >
          <Plus size={13} />
        </button>
        {activeKitId && (
          <button
            onClick={() => {
              void (async () => {
                const res = await fetch(`/api/brand-kits?id=${encodeURIComponent(activeKitId)}`, { method: 'DELETE' })
                if (res.ok) {
                  const remaining = kits.filter((k) => k.id !== activeKitId)
                  setKits(remaining)
                  if (remaining.length) {
                    setActiveKitId(remaining[0].id)
                    setLocal({ ...DEFAULT_BRAND, ...remaining[0] })
                  } else {
                    setActiveKitId(null)
                    setLocal(DEFAULT_BRAND)
                    useEditorStore.getState().setBrand(DEFAULT_BRAND)
                  }
                  toast({ title: tx("brand-panel.brand_kit_deleted") })
                }
              })()
            }}
            className="h-9 px-2.5 rounded-xl border border-white/12 bg-white/[0.05] hover:bg-red-500/20 hover:border-red-400/40 text-white/80 shrink-0"
            aria-label={tx("brand-panel.delete_this_brand_kit")}
            title={tx("brand-panel.delete_kit")}
          >
            <Trash2 size={13} />
          </button>
        )}
        <span
          className={cn('shrink-0 flex items-center gap-1 text-[10px] font-semibold', synced ? 'text-white/35' : 'text-[#FFD166]')}
          title={synced ? tx("brand-panel.synced_to_your_account") : 'Saving…'}
        >
          {synced ? <Cloud size={12} /> : <CloudOff size={12} className="animate-pulse" />}
        </span>
      </div>
      <h4 className="mt-4 mb-2 text-xs font-semibold text-white/50 uppercase tracking-wide flex items-center gap-1.5">
        <BookMarked size={13} /> {tx("brand-panel.brand_colours")}
      </h4>
      <div className="grid grid-cols-5 gap-2">
        {local.colors.map((c, i) => (
          <div key={i} className="relative group">
            <label
              className="block w-full aspect-square rounded-full border-2 border-white/15 cursor-pointer overflow-hidden hover:scale-105 transition-transform"
              style={{ background: c }}
              title={tx("brand-panel.brand_colour", { v1: i + 1, v2: c })}
            >
              <input
                type="color"
                value={c}
                onChange={(e) => setColor(i, e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                aria-label={tx("brand-panel.edit_brand_colour", { v1: i + 1 })}
              />
            </label>
            <button
              onClick={() => applyColor(c)}
              className="absolute -top-1.5 -end-1.5 w-6 h-6 rounded-full bg-[#0D2D3F] text-white items-center justify-center hidden group-hover:flex hover:bg-[#8B5CF6] shadow-lg"
              aria-label={tx("brand-panel.apply_to_selection_2", { v1: c })}
              title={tx("brand-panel.apply_to_selection")}
            >
              <Check size={13} />
            </button>
          </div>
        ))}
      </div>
      <button onClick={savePalette} className="mt-2 text-[11px] text-white/50 hover:text-white inline-flex items-center gap-1">
        <Palette size={11} /> {tx("brand-panel.save_current_colours_as_palette")}
      </button>

      {(local.palettes?.length ?? 0) > 0 && (
        <>
          <h4 className="mt-5 mb-2 text-xs font-semibold text-white/50 uppercase tracking-wide flex items-center gap-1.5">
            <Layers size={13} /> {tx("brand-panel.palettes")}
          </h4>
          <div className="space-y-1.5">
            {local.palettes!.map((pal, pi) => (
              <div key={pi} className="group flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-1.5 hover:border-[#0D2D3F]/50 transition-colors">
                <div className="flex gap-1.5 flex-1">
                  {pal.map((c) => (
                    <button
                      key={c}
                      className="h-6 w-6 rounded-full border border-white/20 hover:scale-110 transition-transform"
                      style={{ background: c }}
                      onClick={() => applyColor(c)}
                      title={tx("brand-panel.apply", { v1: c })}
                      aria-label={tx("brand-panel.apply", { v1: c })}
                    />
                  ))}
                </div>
                <button
                  className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-red-400"
                  onClick={() => persist({ ...local, palettes: local.palettes!.filter((_, i) => i !== pi) })}
                  aria-label={tx("brand-panel.delete_palette")}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <h4 className="mt-6 mb-2 text-xs font-semibold text-white/50 uppercase tracking-wide flex items-center gap-1.5">
        <Type size={13} /> {tx("brand-panel.brand_fonts")}
      </h4>
      <div className="space-y-2">
        <FontRow
          label={t("lorem-app.heading")}
          font={local.headingFont}
          onChange={(f) => persist({ ...local, headingFont: f })}
          onApply={() => applyFont(local.headingFont, true)}
        />
        <FontRow
          label={t("brand-panel.body")}
          font={local.bodyFont}
          onChange={(f) => persist({ ...local, bodyFont: f })}
          onApply={() => applyFont(local.bodyFont, false)}
        />
      </div>

      <h4 className="mt-6 mb-2 text-xs font-semibold text-white/50 uppercase tracking-wide flex items-center gap-1.5">
        <ImagePlus size={13} /> {tx("brand-panel.logos")}
      </h4>
      <div className="grid grid-cols-4 gap-2">
        {(local.logos ?? []).map((src, i) => (
          <div key={i} className="group relative rounded-lg border border-white/10 bg-[#081D29] aspect-square overflow-hidden">
            <button onClick={() => addLogoToCanvas(src)} className="w-full h-full flex items-center justify-center" aria-label={tx("brand-panel.add_logo_to_canvas")} title={tx("brand-panel.add_to_canvas")}>
              <img src={src} alt={tx("brand-panel.brand_logo")} className="max-w-full max-h-full object-contain p-1" />
            </button>
            <button
              className="absolute top-0.5 end-0.5 opacity-0 group-hover:opacity-100 text-white/60 hover:text-red-400 bg-black/50 rounded p-0.5"
              onClick={() => persist({ ...local, logos: local.logos!.filter((_, j) => j !== i) })}
              aria-label={tx("brand-panel.remove_logo")}
            >
              <Trash2 size={11} />
            </button>
          </div>
        ))}
        <button
          onClick={() => logoInputRef.current?.click()}
          className="rounded-lg border-2 border-dashed border-white/15 hover:border-[#0D2D3F] aspect-square flex flex-col items-center justify-center text-white/40 hover:text-white transition-colors"
          aria-label={tx("brand-panel.upload_logo")}
        >
          <Plus size={16} />
          <span className="text-[9px] mt-1">{tx("landing.logo")}</span>
        </button>
        <input
          ref={logoInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void addLogo(f)
            e.target.value = ''
          }}
          aria-label={t("brand-panel.logo_file")}
        />
      </div>

      <div className="mt-6 rounded-xl border border-dashed border-white/15 p-4 text-center">
        <div className="text-white/70 text-sm font-semibold">{t("brand-panel.brand_kit_preview")}</div>
        <div className="mt-2 rounded-lg p-3" style={{ background: local.colors[0], color: '#fff' }}>
          <div style={{ fontFamily: local.headingFont, fontWeight: 800, fontSize: 20, lineHeight: 1.1 }}>{t("brand-panel.aa_your_brand_heading")}</div>
          <div style={{ fontFamily: local.bodyFont, fontSize: 12, marginTop: 6, opacity: 0.85 }}>{t("brand-panel.body_text_in_your_brand_voice_consistent")}</div>
        </div>
      </div>

      <button
        className="w-full h-10 rounded-xl bg-gradient-to-r from-[#EB1B3C] to-[#0D2D3F] hover:brightness-110 text-white text-[13px] font-semibold mt-3 flex items-center justify-center gap-1.5 transition-all"
        onClick={applyBrandToPage}
      >
        <Wand2 size={14} /> {t("brand-panel.apply_brand_to_page")}
      </button>

      <button
        className="w-full h-9 rounded-xl border border-white/12 hover:bg-white/[0.06] text-white/70 text-[12px] font-semibold mt-2 transition-colors"
        onClick={() => persist(DEFAULT_BRAND)}
      >
        {t("brand-panel.reset_to_defaults")}
      </button>
    </PanelShell>
  )
}

function fillColorOf(el: AnyElement): string | null {
  if (el.type === 'text') return (el as { fill: string }).fill
  if (el.type === 'line' || el.type === 'stroke') return (el as { stroke: string }).stroke
  if (['rect', 'ellipse', 'triangle', 'star', 'path'].includes(el.type)) return (el as { fill: string }).fill
  return null
}

function FontRow({ label, font, onChange, onApply }: { label: string; font: string; onChange: (f: string) => void; onApply: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] text-white/50 w-14 shrink-0">{label}</span>
      <select
        value={font}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 min-w-0 h-10 rounded-xl bg-white/[0.05] border border-white/10 text-white text-[13px] px-2 outline-none focus:border-[#0D2D3F] [color-scheme:dark]"
        aria-label={`Brand ${label} font`}
      >
        {FONTS.map((f) => (
          <option key={f.family} value={f.family}>
            {f.label}
          </option>
        ))}
      </select>
      <button
        className={cn('h-10 px-3 rounded-xl border border-white/12 bg-white/[0.05] hover:bg-[#0D2D3F] hover:border-transparent text-white text-[12px] font-semibold flex items-center gap-1 shrink-0 transition-colors')}
        onClick={onApply}
        title={t("brand-panel.apply_as_font", { label: label.toLowerCase() })}
      >
        <Plus size={13} /> {t("brand-panel.apply_btn")}
      </button>
    </div>
  )
}
