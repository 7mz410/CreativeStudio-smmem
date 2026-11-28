'use client'

import { useState } from 'react'
import { Brush, Eraser, MousePointer2, BringToFront, SendToBack, ArrowUp, ArrowDown, AlignLeft, AlignCenter, AlignRight, AlignVerticalJustifyCenter, AlignHorizontalJustifyCenter, FlipHorizontal2, FlipVertical2, Palette, Layers as LayersIcon } from 'lucide-react'
import { useEditorStore, selectedElements, currentPageData } from '@/store/editor-store'
import { PanelShell } from './panel-shell'
import { BackgroundPanel } from './BackgroundPanel'
import { LayersPanel } from './LayersPanel'
import { cn } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import { t as tx } from "@/lib/i18n";
import { t } from "@/lib/i18n";

const SUB_TABS = [
  { id: 'draw', label: tx("top-bar.draw"), icon: Brush },
  { id: 'position', label: tx("properties-bar.position"), icon: ArrowUp },
  { id: 'background', label: tx("editor.background"), icon: Palette },
  { id: 'layers', label: tx("dashboard.layers"), icon: LayersIcon },
] as const

type SubTab = (typeof SUB_TABS)[number]['id']

/** Canva Tools panel — Draw (freehand), Position (arrange/align/flip), Background, Layers. */
export function ToolsPanel() {
  const [tab, setTab] = useState<SubTab>('draw')

  return (
    <div className="flex flex-col h-full bg-[#0E2F42] text-[#EDEEF2]">
      <div className="px-4 pt-4 pb-3 border-b border-white/[0.07] shrink-0">
        <h3 className="font-bold text-sm">{tx("editor.tools")}</h3>
        <div className="flex gap-1 mt-2.5 bg-white/[0.05] rounded-xl p-1">
          {SUB_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex-1 h-8 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors',
                tab === t.id ? 'bg-[#0D2D3F] text-white' : 'text-white/60 hover:text-white hover:bg-white/10'
              )}
              aria-pressed={tab === t.id}
            >
              <t.icon size={12} /> {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">
        {tab === 'draw' && <DrawTab />}
        {tab === 'position' && <PositionTab />}
        {tab === 'background' && <div className="text-[#EDEEF2]"><BackgroundPanel /></div>}
        {tab === 'layers' && <div className="text-[#EDEEF2]"><LayersPanel /></div>}
      </div>
    </div>
  )
}

function DrawTab() {
  const tool = useEditorStore((s) => s.tool)
  const setTool = useEditorStore((s) => s.setTool)
  const editingMode = useEditorStore((s) => s.editingMode)
  const drawColor = useEditorStore((s) => s.drawColor)
  const setDrawColor = useEditorStore((s) => s.setDrawColor)
  const drawSize = useEditorStore((s) => s.drawSize)
  const setDrawSize = useEditorStore((s) => s.setDrawSize)

  const swatches = ['#FFFFFF', '#081D29', '#0D2D3F', '#EB1B3C', '#EB1B3C', '#FFD166', '#22C55E', '#3B82F6', '#F97316', '#EF4444']

  return (
    <div className="p-4 space-y-4">
      {/* v0.11.6 (F3): setTool now leaves read-only viewing too, so the
          toggle always works — say so instead of showing Draw "pressed"
          over a read-only canvas with no explanation */}
      {editingMode === 'viewing' && (
        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11.5px] leading-relaxed text-white/60">
          {t("tools-panel.viewing_mode_is_read_only_picking_a_tool")}
        </p>
      )}
      <div className="flex gap-2">
        <button
          onClick={() => setTool('draw')}
          className={cn(
            'flex-1 h-11 rounded-xl border font-semibold text-[13px] flex items-center justify-center gap-2 transition-colors',
            tool === 'draw' ? 'bg-[#0D2D3F] border-transparent text-white' : 'bg-white/[0.05] border-white/10 text-white/70 hover:bg-white/10'
          )}
          aria-pressed={tool === 'draw'}
        >
          <Brush size={15} /> {tx("top-bar.draw")}
        </button>
        <button
          onClick={() => setTool('select')}
          className={cn(
            'flex-1 h-11 rounded-xl border font-semibold text-[13px] flex items-center justify-center gap-2 transition-colors',
            tool === 'select' ? 'bg-[#0D2D3F] border-transparent text-white' : 'bg-white/[0.05] border-white/10 text-white/70 hover:bg-white/10'
          )}
          aria-pressed={tool === 'select'}
        >
          <MousePointer2 size={15} /> {tx("tools-panel.select")}
        </button>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wide mb-2">{tx("tools-panel.brush_color")}</h4>
        <div className="grid grid-cols-5 gap-2">
          {swatches.map((c) => (
            <button
              key={c}
              onClick={() => setDrawColor(c)}
              className={cn('aspect-square rounded-xl border-2 transition-transform hover:scale-105', drawColor === c ? 'border-[#EB1B3C] scale-105' : 'border-white/15')}
              style={{ background: c }}
              aria-label={tx("tools-panel.brush_color_2", { v1: c })}
              aria-pressed={drawColor === c}
            />
          ))}
        </div>
        <label className="mt-2 flex items-center gap-2 text-[11px] text-white/50">
          {tx("background-panel.custom")}
          <input
            type="color"
            value={drawColor}
            onChange={(e) => setDrawColor(e.target.value)}
            className="w-8 h-8 rounded-lg bg-transparent border border-white/15 cursor-pointer"
            aria-label={tx("tools-panel.custom_brush_color")}
          />
        </label>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wide mb-2">{t("tools-panel.brush_size", { size: drawSize })}</h4>
        <input
          type="range"
          min={1}
          max={48}
          value={drawSize}
          onChange={(e) => setDrawSize(parseInt(e.target.value, 10))}
          className="w-full accent-[#0D2D3F]"
          aria-label={tx("image-ai.brush_size")}
        />
        <div className="mt-2 h-10 rounded-xl bg-white/[0.05] flex items-center justify-center">
          <div className="rounded-full bg-white" style={{ width: Math.min(drawSize, 36), height: Math.min(drawSize, 36) }} />
        </div>
      </div>

      <p className="text-[11px] text-white/40 leading-relaxed">
        {t("tools-panel.drag_on_the_canvas_to_sketch_each_stroke")}
      </p>
      <p className="text-[11px] text-white/40 flex items-center gap-1.5">
        <Eraser size={12} /> {tx("tools-panel.use_select_then_delete_to")}
      </p>
    </div>
  )
}

function PositionTab() {
  const store = useEditorStore()
  const selected = selectedElements(store)
  const page = currentPageData(store)
  const width = store.width
  const height = store.height
  const moveLayer = store.moveLayer
  const updateElements = store.updateElements

  if (!selected.length) {
    return (
      <div className="p-4">
        <p className="text-[13px] text-white/50 text-center py-10">{tx("tools-panel.select_an_element_to_arrange")}</p>
      </div>
    )
  }

  const ids = selected.map((e) => e.id)
  const applyAlign = (mode: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom') => {
    if (selected.length === 1) {
      const el = selected[0]
      let x = el.x, y = el.y
      if (mode === 'left') x = 0
      if (mode === 'center-h') x = Math.round((width - el.width) / 2)
      if (mode === 'right') x = width - el.width
      if (mode === 'top') y = 0
      if (mode === 'center-v') y = Math.round((height - el.height) / 2)
      if (mode === 'bottom') y = height - el.height
      updateElements(ids, { x, y })
    } else {
      // align multiple to their bounding box
      const minX = Math.min(...selected.map((e) => e.x))
      const maxX = Math.max(...selected.map((e) => e.x + e.width))
      const minY = Math.min(...selected.map((e) => e.y))
      const maxY = Math.max(...selected.map((e) => e.y + e.height))
      const patches = selected.map((el) => {
        let x = el.x, y = el.y
        if (mode === 'left') x = minX
        if (mode === 'center-h') x = Math.round((minX + maxX - el.width) / 2)
        if (mode === 'right') x = maxX - el.width
        if (mode === 'top') y = minY
        if (mode === 'center-v') y = Math.round((minY + maxY - el.height) / 2)
        if (mode === 'bottom') y = maxY - el.height
        return { id: el.id, x, y }
      })
      patches.forEach((p) => updateElements([p.id], { x: p.x, y: p.y }))
    }
    toast({ title: tx("tools-panel.aligned") })
  }

  const flip = (axis: 'x' | 'y') => {
    if (selected.length !== 1) {
      toast({ title: tx("tools-panel.flip_works_on_a_single") })
      return
    }
    const el = selected[0]
    updateElements([el.id], { rotation: axis === 'x' ? (360 - el.rotation) % 360 : (el.rotation + 180) % 360 })
  }

  void page

  const btn = 'flex-1 h-10 rounded-xl bg-white/[0.05] hover:bg-[#0D2D3F] text-white flex items-center justify-center transition-colors'

  return (
    <div className="p-4 space-y-4">
      <div>
        <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wide mb-2">{tx("tools-panel.arrange")}</h4>
        <div className="grid grid-cols-4 gap-2">
          <button className={btn} onClick={() => moveLayer(ids[0], 'front')} aria-label={tx("context-menu.bring_to_front")} title={tx("context-menu.bring_to_front")}><BringToFront size={16} /></button>
          <button className={btn} onClick={() => moveLayer(ids[0], 'up')} aria-label={tx("tools-panel.forward")} title={tx("tools-panel.forward")}><ArrowUp size={16} /></button>
          <button className={btn} onClick={() => moveLayer(ids[0], 'down')} aria-label={tx("tools-panel.backward")} title={tx("tools-panel.backward")}><ArrowDown size={16} /></button>
          <button className={btn} onClick={() => moveLayer(ids[0], 'back')} aria-label={tx("context-menu.send_to_back")} title={tx("context-menu.send_to_back")}><SendToBack size={16} /></button>
        </div>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wide mb-2">{tx("tools-panel.align")}</h4>
        <div className="grid grid-cols-3 gap-2">
          <button className={btn} onClick={() => applyAlign('left')} aria-label={tx("tools-panel.align_left")}><AlignLeft size={15} /></button>
          <button className={btn} onClick={() => applyAlign('center-h')} aria-label={tx("tools-panel.align_horizontal_center")}><AlignVerticalJustifyCenter size={15} className="rotate-90" /></button>
          <button className={btn} onClick={() => applyAlign('right')} aria-label={tx("tools-panel.align_right")}><AlignRight size={15} /></button>
          <button className={btn} onClick={() => applyAlign('top')} aria-label={tx("tools-panel.align_top")}><AlignLeft size={15} className="rotate-90" /></button>
          <button className={btn} onClick={() => applyAlign('center-v')} aria-label={tx("tools-panel.align_vertical_center")}><AlignHorizontalJustifyCenter size={15} /></button>
          <button className={btn} onClick={() => applyAlign('bottom')} aria-label={tx("tools-panel.align_bottom")}><AlignRight size={15} className="-rotate-90" /></button>
        </div>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wide mb-2">{tx("tools-panel.flip")}</h4>
        <div className="grid grid-cols-2 gap-2">
          <button className="h-10 rounded-xl bg-white/[0.05] hover:bg-[#0D2D3F] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors" onClick={() => flip('x')}>
            <FlipHorizontal2 size={15} /> {tx("tools-panel.horizontal")}
          </button>
          <button className="h-10 rounded-xl bg-white/[0.05] hover:bg-[#0D2D3F] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors" onClick={() => flip('y')}>
            <FlipVertical2 size={15} /> {tx("tools-panel.vertical")}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[12px] text-white/60">
        <span className="text-white/90 font-semibold">{selected.length}</span> {t("tools-panel.selected_on_page", { noun: selected.length > 1 ? t("animate-panel.elements_many") : t("animate-panel.element_one") })}
      </div>
    </div>
  )
}

void PanelShell
