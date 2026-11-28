'use client'

import { useRef, useState } from 'react'
import { X, Pipette, Plus, ChevronRight, Search } from 'lucide-react'
import { SOLID_SWATCHES, GRADIENT_PRESETS } from '@/lib/editor-utils'
import { useEditorStore } from '@/store/editor-store'
import type { GradientFill } from '@/lib/types'
import { cn } from '@/lib/utils'
import { t } from "@/lib/i18n";

interface ColorMenuProps {
  /** current colour value */
  value: string
  onChange: (color: string, committed: boolean) => void
  /** current gradient of the target element/page (null/undefined = solid fill context) */
  gradient?: GradientFill | null
  /** apply a gradient (null removes it and restores the solid fill) */
  onGradient?: (g: GradientFill | null, committed: boolean) => void
  /** menu title (canva: "Text colour" / "Background colour" / "Fill") */
  title?: string
  children?: React.ReactNode
}

/** canva-style colour menu: quick row, brand kit, solid grid, gradient rows. */
export function ColorMenu({ value, onChange, gradient, onGradient, title = t("color-menu.colour"), children }: ColorMenuProps) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [hex, setHex] = useState(value)
  const [mirrored, setMirrored] = useState(value)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const brand = useEditorStore((s) => s.brand)

  // prop → state mirror, done during render instead of in an effect
  // (react-hooks/set-state-in-effect): when the incoming value changes,
  // reset both the mirror and the editable hex in one pass.
  if (mirrored !== value) {
    setMirrored(value)
    setHex(value)
  }

  const openMenu = () => {
    const r = triggerRef.current?.getBoundingClientRect()
    if (r) {
      const W = 250
      const x = Math.min(r.left, window.innerWidth - W - 12)
      const y = r.bottom + 6 > window.innerHeight - 380 ? Math.max(8, r.top - 386) : r.bottom + 6
      setPos({ x, y })
    }
    setOpen(true)
  }

  const apply = (c: string) => {
    onChange(c, true)
  }

  const tryHex = () => {
    const m = hex.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i)
    if (m) {
      const h = m[1].length === 3 ? '#' + m[1].split('').map((c) => c + c).join('') : '#' + m[1]
      apply(h)
    }
  }

  const eyedropper = async () => {
    const EyeDropper = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper
    if (!EyeDropper) return
    try {
      const res = await new EyeDropper().open()
      apply(res.sRGBHex)
    } catch { /* cancelled */ }
  }

  return (
    <>
      <button ref={triggerRef} onClick={openMenu} className="cv-tbtn" aria-label={title} title={title}>
        {children ?? (
          <span
            className="block h-[18px] w-[18px] rounded-full border-2 border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.35)]"
            style={{
              background: gradient
                ? gradient.type === 'radial'
                  ? `radial-gradient(circle, ${gradient.from}, ${gradient.to})`
                  : `linear-gradient(${gradient.angle}deg, ${gradient.from}, ${gradient.to})`
                : value === 'transparent'
                  ? 'repeating-conic-gradient(#e3e3e8 0% 25%, #ffffff 0% 50%) 50% / 8px 8px'
                  : value,
            }}
          />
        )}
      </button>

      {open && pos && (
        <>
          <div className="fixed inset-0 z-[70]" onClick={() => setOpen(false)} onContextMenu={(e) => { e.preventDefault(); setOpen(false) }} />
          <div className="cv-menu !min-w-[250px] !max-w-[250px] !p-0" style={{ left: pos.x, top: pos.y }}>
            {/* header */}
            <div className="flex items-center justify-between px-3 h-10 border-b border-white/[0.07]">
              <span className="text-[13px] font-bold text-white">{title}</span>
              <button className="text-white/60 hover:text-white" onClick={() => setOpen(false)} aria-label={t("color-menu.close_colour_menu")}>
                <X size={15} />
              </button>
            </div>

            {/* hex input */}
            <div className="px-3 pt-2.5 pb-1">
              <div className="flex items-center gap-2 h-8 rounded-lg bg-white/[0.06] border border-white/10 px-2.5">
                <Search size={12} className="text-white/40 shrink-0" />
                <input
                  value={hex}
                  onChange={(e) => setHex(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') tryHex() }}
                  onBlur={tryHex}
                  className="bg-transparent outline-none text-[12px] text-white w-full placeholder:text-white/35"
                  placeholder="Try “blue” or “#00c4cc”"
                  maxLength={9}
                />
              </div>
            </div>

            {/* quick row: spectrum / eyedropper / current */}
            <div className="flex items-center gap-3 px-3 py-2.5">
              <label className="relative cursor-pointer" title={t("color-menu.spectrum")}>
                <span
                  className="block h-9 w-9 rounded-full relative"
                  style={{ background: 'conic-gradient(from 0deg, #ff004c, #ff7a00, #ffe600, #4dff00, #00ffc8, #00c2ff, #4d00ff, #ff00d4, #ff004c)' }}
                >
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="h-5 w-5 rounded-full bg-[#1a1b22] flex items-center justify-center">
                      <Plus size={12} className="text-white" />
                    </span>
                  </span>
                </span>
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff'}
                  onChange={(e) => onChange(e.target.value, false)}
                  onBlur={(e) => onChange(e.target.value, true)}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  aria-label={t("color-menu.open_spectrum_picker")}
                />
              </label>
              <button className="h-9 w-9 rounded-full bg-white/[0.08] border border-white/10 flex items-center justify-center text-white/80 hover:bg-white/[0.14]" onClick={eyedropper} title={t("color-menu.eyedropper")} aria-label={t("color-menu.eyedropper")}>
                <Pipette size={14} />
              </button>
              <button
                className="h-9 w-9 rounded-full border-2 border-white/80"
                style={{ background: value === 'transparent' ? 'repeating-conic-gradient(#e3e3e8 0% 25%, #ffffff 0% 50%) 50% / 8px 8px' : value }}
                title={t("color-menu.current_colour")}
                aria-label={t("color-menu.current_colour")}
                onClick={() => apply(value)}
              />
            </div>

            {/* brand kit */}
            <Section label={t("text-panel.brand_kit")} icon="palette">
              <div className="flex flex-wrap gap-2 px-3 pb-2.5">
                {brand.colors.map((c) => (
                  <button key={c} className="cv-swatch h-7 w-7" style={{ background: c }} data-selected={value === c} onClick={() => apply(c)} aria-label={t("color-menu.brand_colour", { v1: c })} />
                ))}
              </div>
            </Section>

            {/* default solid colours */}
            <Section label={t("color-menu.default_solid_colours")} icon="droplet">
              <div className="grid grid-cols-7 gap-2 px-3 pb-2.5">
                {SOLID_SWATCHES.map((c) => (
                  <button key={c} className="cv-swatch h-7 w-7" style={{ background: c }} data-selected={value === c} onClick={() => apply(c)} aria-label={c} />
                ))}
              </div>
            </Section>

            {/* gradients — element fills & page background */}
            {onGradient && (
              <Section label={t("color-menu.default_gradient_colours")} icon="gradient">
                <div className="grid grid-cols-7 gap-2 px-3 pb-2.5">
                  {GRADIENT_PRESETS.map((g, i) => (
                    <button
                      key={i}
                      className="cv-swatch h-7 w-7"
                      style={{ background: `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})` }}
                      onClick={() => onGradient({ type: 'linear', from: g.from, to: g.to, angle: g.angle }, true)}
                      aria-label={t("background-panel.gradient_to", { v1: g.from, v2: g.to })}
                    />
                  ))}
                  <button
                    className="cv-swatch h-7 w-7"
                    style={{ background: `radial-gradient(circle, ${gradient?.from ?? '#7D2AE8'}, ${gradient?.to ?? '#00C4CC'})` }}
                    onClick={() => onGradient({ type: 'radial', from: gradient?.from ?? '#7D2AE8', to: gradient?.to ?? '#00C4CC', angle: 0 }, true)}
                    aria-label={t("color-menu.radial_gradient")}
                    title={t("color-menu.radial_gradient")}
                  />
                </div>

                {gradient && (
                  <div className="px-3 pb-3 space-y-2.5 border-t border-white/[0.05] pt-2.5">
                    {/* type toggle */}
                    <div className="flex items-center gap-1.5">
                      {(['linear', 'radial'] as const).map((kind) => (
                        <button
                          key={kind}
                          onClick={() => onGradient({ ...gradient, type: kind }, true)}
                          className={cn(
                            'flex-1 h-7 rounded-lg text-[11px] font-semibold capitalize transition-colors',
                            gradient.type === kind ? 'bg-[#7630D7] text-white' : 'bg-white/[0.08] text-white/70 hover:bg-white/[0.14]'
                          )}
                        >
                          {kind === 'linear' ? t('color-menu.linear') : t('color-menu.radial')}
                        </button>
                      ))}
                    </div>

                    {/* angle (linear only) */}
                    {gradient.type === 'linear' && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-white/50 w-8 shrink-0">{t("color-menu.angle")}</span>
                        <input
                          type="range"
                          min={0}
                          max={360}
                          value={gradient.angle}
                          onChange={(e) => onGradient({ ...gradient, angle: Number(e.target.value) }, false)}
                          onPointerUp={() => onGradient(gradient, true)}
                          className="flex-1 accent-[#7630D7] h-1.5"
                          aria-label={t("color-menu.gradient_angle")}
                        />
                        <span className="text-[10px] text-white/70 w-8  text-end tabular-nums">{gradient.angle}°</span>
                      </div>
                    )}

                    {/* from / to editors */}
                    <div className="flex items-center gap-2">
                      {(['from', 'to'] as const).map((stop) => (
                        <label key={stop} className="relative flex-1 cursor-pointer" title={t("color-menu.gradient", { v1: stop })}>
                          <span className="flex items-center gap-1.5 h-7 rounded-lg bg-white/[0.06] border border-white/10 px-2">
                            <span className="h-4 w-4 rounded border border-black/10" style={{ background: gradient[stop] }} />
                            <span className="text-[10px] text-white/60 capitalize">{stop}</span>
                          </span>
                          <input
                            type="color"
                            value={/^#[0-9a-fA-F]{6}$/.test(gradient[stop]) ? gradient[stop] : '#ffffff'}
                            onChange={(e) => onGradient({ ...gradient, [stop]: e.target.value }, false)}
                            onBlur={() => onGradient(gradient, true)}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                            aria-label={t("color-menu.gradient_colour", { v1: stop })}
                          />
                        </label>
                      ))}
                    </div>

                    <button
                      onClick={() => onGradient(null, true)}
                      className="w-full h-7 rounded-lg bg-white/[0.06] border border-white/10 text-[11px] font-semibold text-white/70 hover:text-white hover:bg-white/[0.12]"
                    >
                      {t("color-menu.remove_gradient")}
                    </button>
                  </div>
                )}
              </Section>
            )}
          </div>
        </>
      )}
    </>
  )
}

function Section({ label, icon, children }: { label: string; icon: string; children: React.ReactNode }) {
  const [expanded, setExpanded] = useState(true)
  return (
    <div className="border-t border-white/[0.07]">
      <button className="w-full flex items-center gap-2 px-3 py-2 text-[12px] font-semibold text-white/85 hover:text-white" onClick={() => setExpanded(!expanded)}>
        <ChevronRight size={12} className={cn('transition-transform', expanded && 'rotate-90')} />
        {label}
      </button>
      {expanded && children}
    </div>
  )
}
