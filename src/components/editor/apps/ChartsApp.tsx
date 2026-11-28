'use client'

// ─────────────────────────────────────────────────────────────
// ChartsApp (v0.14, D7) — the Apps-panel rail for charts.
//
// Until v0.14 charts were one-shot: this app exploded a chart into
// loose rects/lines/text (edit a bar and the "chart" was gone).
// The rail now adds ONE native, data-bound chart element — the
// sample data is editable from the context toolbar (Edit data:
// labels, values, series, colours, kind) and re-renders in the
// editor, video exports and SVG exports.
// ─────────────────────────────────────────────────────────────

import { BarChart3, LineChart, PieChart, ScatterChart } from 'lucide-react'
import { addChart } from '../add-element'
import { AppHeader, type AppPanelProps } from './registry'
import { CHART_KIND_LABELS, type ChartKind } from '@/lib/types'
import { t } from "@/lib/i18n";

const ROWS: { kind: ChartKind; icon: typeof BarChart3; desc: string }[] = [
  { kind: 'bar', icon: BarChart3, desc: 'Grouped or stacked — edit every value' },
  { kind: 'line', icon: LineChart, desc: t("charts-app.trend_lines_with_dots_optional") },
  { kind: 'donut', icon: PieChart, desc: t("charts-app.ring_with_centre_total_and") },
  { kind: 'scatter', icon: ScatterChart, desc: 'XY points on numeric axes' },
]

export function ChartsApp({ onClose }: AppPanelProps) {
  return (
    <div>
      <AppHeader icon={BarChart3} title={t("elements-panel.charts")} onClose={onClose} />
      <p className="text-[11px] text-white/45 leading-relaxed mb-3">
        Charts are native data-bound elements — select one on the canvas and hit <span className="text-white/70">{t("properties-bar.edit_data")}</span> in the toolbar to change labels, values and colours.
      </p>
      <div className="space-y-2">
        {ROWS.map((r) => (
          <ChartRow key={r.kind} icon={r.icon} name={CHART_KIND_LABELS[r.kind]} desc={r.desc} onAdd={() => addChart(r.kind)} />
        ))}
      </div>
    </div>
  )
}

function ChartRow({ icon: Icon, name, desc, onAdd }: { icon: typeof BarChart3; name: string; desc: string; onAdd: () => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={t("charts-app.add", { v1: name })}
      onClick={onAdd}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onAdd()
        }
      }}
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 hover:border-[#7630D7] transition-colors cursor-pointer focus:outline-none focus-visible:border-[#7630D7]"
    >
      <Icon size={18} className="text-[#02C0CC] shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-semibold text-white">{name}</div>
        <div className="text-[11px] text-white/45 truncate">{desc}</div>
      </div>
      <button className="btn-cv h-8 px-3.5 text-[11px] shrink-0" onClick={(e) => { e.stopPropagation(); onAdd() }}>
        {t("elements-panel.add")}
      </button>
    </div>
  )
}
