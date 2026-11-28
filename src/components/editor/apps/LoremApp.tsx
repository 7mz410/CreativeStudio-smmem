'use client'

import { useState } from 'react'
import { Type, RefreshCw } from 'lucide-react'
import { createTextElement } from '@/lib/types'
import { addTextStyled } from '../add-element'
import { AppHeader, type AppPanelProps } from './registry'
import { cn } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import { t } from "@/lib/i18n";

const LOREM = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.',
  'The quick brown fox jumps over the lazy dog while the calm river reflects the evening sky.',
  'Design is thinking made visual — iterate boldly, simplify relentlessly, and ship with intention.',
  'Coffee fuels the morning; curiosity fuels the craft. Every pixel earns its place.',
]

const PRESETS = [
  { id: 'body', label: t("lorem-app.body_paragraph"), fontSize: 32, bold: false, lines: 3 },
  { id: 'subheading', label: t("lorem-app.subheading"), fontSize: 48, bold: true, lines: 1 },
  { id: 'heading', label: t("lorem-app.heading"), fontSize: 72, bold: true, lines: 1 },
] as const

export function LoremApp({ onClose }: AppPanelProps) {
  const [seed, setSeed] = useState(0)
  const [style, setStyle] = useState('body')
  const [lines, setLines] = useState(3)
  const [real, setReal] = useState(false)

  const text = buildText(real, lines, seed)

  return (
    <div>
      <AppHeader icon={Type} title={t("lorem-app.placeholder_text")} onClose={onClose} />

      <div className="flex gap-1.5 mb-3">
        <button
          onClick={() => setReal(false)}
          className={cn('flex-1 h-8 rounded-lg text-[11px] font-semibold transition-colors', !real ? 'bg-[#0D2D3F] text-white' : 'bg-white/[0.05] text-white/60 hover:text-white')}
        >
          {t("lorem-app.lorem_ipsum")}
        </button>
        <button
          onClick={() => setReal(true)}
          className={cn('flex-1 h-8 rounded-lg text-[11px] font-semibold transition-colors', real ? 'bg-[#0D2D3F] text-white' : 'bg-white/[0.05] text-white/60 hover:text-white')}
        >
          {t("lorem-app.real_feel_copy")}
        </button>
        <button
          onClick={() => setSeed((s) => s + 1)}
          className="h-8 w-8 rounded-lg border border-white/12 text-white/70 hover:text-white flex items-center justify-center"
          title={t("lorem-app.shuffle")}
          aria-label={t("lorem-app.shuffle_text")}
        >
          <RefreshCw size={12} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5 mb-3">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => { setStyle(p.id); setLines(p.lines) }}
            className={cn(
              'rounded-lg border py-2 text-[11px] font-medium transition-colors',
              style === p.id ? 'border-[#0D2D3F] bg-[#0D2D3F]/15 text-white' : 'border-white/10 text-white/60 hover:text-white'
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      <label className="block text-[11px] font-semibold text-white/55 mb-1.5">{t("elements-panel.lines")}</label>
      <input
        type="range" min={1} max={6} value={lines}
        onChange={(e) => setLines(Number(e.target.value))}
        className="cv-slider w-full mb-3"
        aria-label={t("lorem-app.number_of_lines")}
      />

      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[11px] text-white/60 leading-relaxed max-h-24 overflow-hidden mb-3">
        {text}
      </div>

      <button
        className="btn-cv w-full h-10 text-[12px]"
        onClick={() => {
          const preset = PRESETS.find((p) => p.id === style)!
          addTextStyled({ text, fontSize: preset.fontSize, bold: preset.bold, width: 720, align: 'left' })
          toast({ title: `${preset.label} placeholder added` })
        }}
      >
        {t("brand-panel.add_to_canvas")}
      </button>
    </div>
  )
}

function buildText(real: boolean, lines: number, seed: number): string {
  const pool = real ? LOREM.slice(1) : LOREM.slice(0, 2).concat(LOREM.slice(2))
  const out: string[] = []
  for (let i = 0; i < lines; i++) {
    out.push(pool[(seed + i) % pool.length])
  }
  return out.join('\n')
}
