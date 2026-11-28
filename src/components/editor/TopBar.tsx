'use client'

import { useState } from 'react'
import { Home, MessageCircle, Play, Presentation, Share2, ChevronDown, Undo2, Redo2, Download, Github, Cloud, Check, Loader2, Ruler, History, Languages, Wand2, Zap, MousePointer2, Brush, Eye, BookMarked } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { useEditorStore } from '@/store/editor-store'
import { interactionMode } from '@/lib/editor-utils'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { ExportDialog } from './ExportDialog'
import { ResizeDialog } from './ResizeDialog'
import { ShareDialog } from './ShareDialog'
import { VersionHistoryDialog } from './VersionHistoryDialog'
import { SaveAsTemplateDialog } from './SaveAsTemplateDialog'
import { TranslateDialog } from './TranslateDialog'
import { MagicLayersDialog } from './MagicLayersDialog'
import { PresenceAvatars } from './PresenceAvatars'
import { useCommentsStore } from '@/lib/comments-store'
import { markAllCommentsRead } from '@/hooks/use-comments'
import { ContextToolbar } from './PropertiesBar'
import { t } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/react";

/** Canva-2026 editor topbar: 56px cyan→purple gradient, white text, File/Resize/Editing left, Preview/Share right. */
export function TopBar({ onSave, onShortcuts }: { onSave: () => Promise<void>; onShortcuts: () => void }) {
  const goDashboard = useAppStore((s) => s.goDashboard)
  const { locale, setLocale } = useI18n()
  const name = useEditorStore((s) => s.designName)
  const rename = useEditorStore((s) => s.rename)
  const undo = useEditorStore((s) => s.undo)
  const redo = useEditorStore((s) => s.redo)
  const canUndo = useEditorStore((s) => s.past.length > 0)
  const canRedo = useEditorStore((s) => s.future.length > 0)
  const dirty = useEditorStore((s) => s.dirty)
  const saving = useEditorStore((s) => s.saving)
  const savedAt = useEditorStore((s) => s.savedAt)
  const editingMode = useEditorStore((s) => s.editingMode)
  const setEditingMode = useEditorStore((s) => s.setEditingMode)
  // v0.11.6 (F3): the mode control also needs the active tool — both derive
  // from the same store via interactionMode(), so the top bar can never
  // read "Editing" while the canvas is in Draw mode again
  const tool = useEditorStore((s) => s.tool)
  const setTool = useEditorStore((s) => s.setTool)
  const setPreviewOpen = useEditorStore((s) => s.setPreviewOpen)
  const setPanel = useEditorStore((s) => s.setPanel)
  const selectedIds = useEditorStore((s) => s.selectedIds)
  const showRulers = useEditorStore((s) => s.showRulers)
  const toggleRulers = useEditorStore((s) => s.toggleRulers)
  const commentsOpen = useEditorStore((s) => s.commentsOpen)
  const toggleComments = useEditorStore((s) => s.toggleComments)
  const animateOpen = useEditorStore((s) => s.animateOpen)
  const toggleAnimate = useEditorStore((s) => s.toggleAnimate)
  const designId = useEditorStore((s) => s.designId)
  const unreadCount = useCommentsStore((s) => s.unreadIds.size)

  const [exportOpen, setExportOpen] = useState(false)
  const [resizeOpen, setResizeOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [versionsOpen, setVersionsOpen] = useState(false)
  const [translateOpen, setTranslateOpen] = useState(false)
  const [saveTplOpen, setSaveTplOpen] = useState(false)
  const [magicLayersOpen, setMagicLayersOpen] = useState(false)

  const item = 'h-10 px-3 rounded-xl text-white/95 hover:bg-white/15 transition-colors text-sm font-semibold flex items-center gap-1.5 select-none'

  // v0.11.6 (F3): one derivation drives the label — the top bar and the
  // Tools panel can no longer disagree about the canvas mode
  const mode = interactionMode(editingMode, tool)

  // canva behaviour: an element selection replaces the topbar middle section with the context toolbar
  const hasSelection = selectedIds.length > 0

  return (
    <header className="h-14 cv-topbar-gradient flex items-center gap-1 px-2 sm:px-3 z-40 shrink-0 shadow-[0_1px_0_rgba(0,0,0,0.15)]">
      <Button variant="ghost" size="icon" className="rounded-full text-white hover:bg-white/15 hover:text-white shrink-0" onClick={goDashboard} aria-label={t("top-bar.back_to_home")} title={t("dashboard.home")}>
        <Home size={19} />
      </Button>

      {hasSelection ? (
        /* context toolbar occupies the middle (desktop only; mobile gets the bottom bar) */
        <div className="hidden md:flex flex-1 min-w-0 overflow-hidden">
          <ContextToolbar />
        </div>
      ) : (
        <>
      {/* File menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className={item} aria-label={t("dashboard.file_menu")}>
            {t("top-bar.file_menu_label")} <ChevronDown size={12} className="opacity-70" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56 bg-[#0E2F42] border-white/10 text-white">
          <DropdownMenuItem className="gap-2" onClick={goDashboard}>
            <Home size={15} /> {t("dashboard.home")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onClick={() => void onSave()}>
            <Cloud size={15} /> {t("profile-panel.save_changes")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onClick={() => setResizeOpen(true)}>
            <Play size={15} /> {t("top-bar.magic_resize")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onClick={() => setMagicLayersOpen(true)}>
            <Wand2 size={15} /> {t("top-bar.magic_layers_edit_a_flat")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onClick={() => setTranslateOpen(true)}>
            <Languages size={15} /> {t("top-bar.translate_design")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onClick={toggleRulers}>
            <Ruler size={15} /> {showRulers ? t("top-bar.hide_rulers") : t("top-bar.show_rulers")}
            <span className="ms-auto text-[10px] text-white/40 font-semibold">⇧R</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onClick={() => setVersionsOpen(true)}>
            <History size={15} /> {t("top-bar.version_history")}
          </DropdownMenuItem>
          {/* v0.17 (Wave 2): save the open design as a reusable template */}
          <DropdownMenuItem className="gap-2" onClick={() => setSaveTplOpen(true)}>
            <BookMarked size={15} /> {t("top-bar.save_as_template")}
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-white/10" />
          <DropdownMenuItem className="gap-2" onClick={() => setExportOpen(true)}>
            <Download size={15} /> {t("top-bar.download")}
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-white/10" />
          <DropdownMenuItem className="gap-2" onClick={onShortcuts}>
            {t("top-bar.keyboard_shortcuts")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}>
            {locale === 'ar' ? t("locale.en") : t("locale.ar")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" asChild>
            <a href="https://github.com/mir-ashiq/canvix" target="_blank" rel="noreferrer">
              <Github size={15} /> {t("dashboard.github_repository")}
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Magic Layers */}
      <button className={cn(item, 'hidden sm:flex')} onClick={() => setMagicLayersOpen(true)} aria-label={t("ai-config.magic_layers")}>
        <Wand2 size={13} className="text-white/80" /> {t("ai-config.magic_layers")}
      </button>

      {/* Magic Resize */}
      <button className={cn(item, 'hidden md:flex')} onClick={() => setResizeOpen(true)} aria-label={t("top-bar.magic_resize")}>
        {t("top-bar.magic_resize")}
      </button>

      {/* Editing / Draw / Viewing mode — v0.11.6 (F3): ONE derivation
          (interactionMode) drives this label, and the menu can activate
          drawing directly, where previously only the Tools panel could */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className={item} aria-label={t("top-bar.editing_mode")}>
            {mode === 'viewing' ? <Eye size={13} className="text-white/80" /> : mode === 'draw' ? <Brush size={13} className="text-white/80" /> : <MousePointer2 size={13} className="text-white/80" />}
            {mode === 'viewing' ? t("presence-avatars.viewing") : mode === 'draw' ? t("top-bar.draw") : t("presence-avatars.editing")} <ChevronDown size={12} className="opacity-70" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44 bg-[#0E2F42] border-white/10 text-white">
          <DropdownMenuItem className="gap-2" onClick={() => { setEditingMode('editing'); setTool('select') }}>
            <MousePointer2 size={15} /> {t("top-bar.editing_select_edit")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onClick={() => { setEditingMode('editing'); setTool('draw') }}>
            <Brush size={15} /> {t("top-bar.draw_freehand_brush")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onClick={() => setEditingMode('viewing')}>
            <Eye size={15} /> {t("top-bar.viewing_read_only")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* title + save state */}
      <div className="flex items-center gap-2 min-w-0 ms-1">
        <input
          value={name}
          onChange={(e) => rename(e.target.value)}
          onBlur={() => void onSave()}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className="text-sm font-semibold bg-transparent text-white outline-none rounded-lg px-2 py-1.5 hover:bg-white/15 focus:bg-white/20 min-w-0 w-32 sm:w-48 truncate placeholder:text-white/60"
          aria-label={t("top-bar.design_name")}
          maxLength={80}
          placeholder={t("dashboard.untitled_design")}
        />
        <span className="hidden md:inline-flex items-center gap-1 text-xs text-white/85 shrink-0">
          {saving ? (
            <>
              <Loader2 size={12} className="animate-spin" /> {t("editor.saving")}
            </>
          ) : dirty ? (
            <>
              <Cloud size={12} /> {t("top-bar.unsaved")}
            </>
          ) : savedAt ? (
            <>
              <Check size={12} /> {t("top-bar.all_changes_saved")}
            </>
          ) : null}
        </span>
      </div>
      </>
      )}

      <div className="ms-auto flex items-center gap-0.5 sm:gap-1 shrink-0">
        {/* v0.5: collaborators + connection status */}
        <PresenceAvatars />
        <Button variant="ghost" size="icon" className="rounded-lg text-white hover:bg-white/15 hover:text-white" onClick={undo} disabled={!canUndo} aria-label={t("top-bar.undo")} title={t("top-bar.undo_ctrl_z")}>
          <Undo2 size={17} />
        </Button>
        <Button variant="ghost" size="icon" className="rounded-lg text-white hover:bg-white/15 hover:text-white" onClick={redo} disabled={!canRedo} aria-label={t("top-bar.redo")} title={t("top-bar.redo_ctrl_shift_z")}>
          <Redo2 size={17} />
        </Button>
        <Button variant="ghost" size="icon" className={cn('relative rounded-lg hover:bg-white/15 hover:text-white', commentsOpen ? 'text-white bg-white/15' : 'text-white')} onClick={() => { toggleComments(); if (!commentsOpen && designId) markAllCommentsRead(designId) }} aria-label={t("top-bar.comments")} title={t("top-bar.comments")}>
          <MessageCircle size={17} className={cn(commentsOpen && 'fill-white/20')} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -end-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#EB1B3C] text-white text-[9px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
        <button className={cn(item, 'hidden sm:flex')} onClick={toggleAnimate} aria-label={t("top-bar.animate")}>
          <Zap size={13} className={cn(animateOpen && 'text-[#EB1B3C]')} /> {t("top-bar.animate")}
        </button>
        <button className={cn(item, 'hidden sm:flex')} onClick={() => setPreviewOpen(true)} aria-label={t("top-bar.preview_design")}>
          <Play size={14} /> {t("preview-overlay.preview")}
        </button>
        {/* v0.18 (Wave 3): present with speaker notes */}
        <button
          className={cn(item, 'hidden md:flex')}
          onClick={() => useEditorStore.getState().setPresentOpen(true)}
          aria-label={t("top-bar.present_with_speaker_notes")}
          title={t("top-bar.present_with_speaker_notes")}
          data-testid="present-notes-button"
        >
          <Presentation size={14} /> {t("top-bar.present")}
        </button>
        <Button size="sm" className="btn-cv-white h-10 px-4 sm:px-5 gap-1.5 font-semibold" onClick={() => setShareOpen(true)}>
          <Share2 size={15} /> <span className="hidden sm:inline">{t("top-bar.share")}</span>
        </Button>
        <Button size="icon" variant="ghost" className="rounded-lg text-white hover:bg-white/15 hover:text-white" onClick={() => setExportOpen(true)} aria-label={t("top-bar.download")} title={t("top-bar.download")}>
          <Download size={17} />
        </Button>
      </div>

      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} />
      <ResizeDialog open={resizeOpen} onOpenChange={setResizeOpen} />
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} />
      <VersionHistoryDialog open={versionsOpen} onOpenChange={setVersionsOpen} />
      <SaveAsTemplateDialog open={saveTplOpen} onOpenChange={setSaveTplOpen} />
      <TranslateDialog open={translateOpen} onOpenChange={setTranslateOpen} />
      <MagicLayersDialog open={magicLayersOpen} onOpenChange={setMagicLayersOpen} />
    </header>
  )
}
