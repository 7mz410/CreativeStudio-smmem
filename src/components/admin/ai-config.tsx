'use client'

// AI configuration (v0.16 A1 → v0.16.2 A2 rework → v0.16.5 A5).
//
// Five surfaces:
//   1. Providers — the multi-provider table: add any OpenAI-compatible
//      endpoint (NVIDIA NIM, OpenRouter, Z.ai, Groq, …), one key each,
//      write-only credentials, per-provider Test button.
//   2. Model slots — pin each capability (text / vision / image /
//      imageEdit) to a provider + model id, so different features can
//      run on different vendors. (v0.16.4 A4: imageSearch is retired —
//      photo search runs on the stock-media keys, see the banner.)
//   3. Legacy fallback — the v0.16 A1 single-provider override and model
//      ids, used only by slots that don't resolve through the table.
//   4. Feature kill switches.
//   5. Stock media (v0.16.5 A5) — the Pexels/Pixabay keys behind the
//      Photos and Videos search rails: write-only, per-provider Test
//      button, env vars as fallback. Not AI providers — library
//      catalogs with free keys (the A4 decision, made manageable).

import { useEffect, useState } from 'react'
import { Zap, Plus, Trash2, Import } from 'lucide-react'
import { getJson, sendJson } from './fetch'
import { Card, Toggle, Chip } from './bits'
import { t } from "@/lib/i18n";

interface ProviderEntryView {
  id: string
  label: string
  baseUrl: string
  keyMasked: string
}
interface SlotEntryView {
  providerId: string
  model?: string
}
interface SlotResolved {
  providerId: string | null
  label: string | null
  baseUrl: string
  model: string | null
  source: string
}
interface ConfigView {
  provider: {
    configured: boolean
    source: string | null
    activeBaseUrl: string | null
    stored: { baseUrl: string; keyMasked: string } | null
    env: { urlSet: boolean; keySet: boolean }
  }
  providers: {
    set: boolean
    list: ProviderEntryView[]
    slots: Record<string, SlotEntryView | undefined>
    resolved: Record<string, SlotResolved | null>
  }
  models: { text?: string; vision?: string; image?: string }
  features: Record<string, boolean>
  settings: { signupsOpen: boolean; anonymousEditing: boolean }
  /** v0.16.5 (A5): the stock-media keys — masks + which layer answers */
  stock: {
    available: boolean
    providers: Record<string, { set: boolean; source: 'db' | 'env' | null; keyMasked: string | null }>
  }
}

/** Local editing state for one provider row. New rows get a client-generated
 *  id so slots can reference them in the same save (the server accepts any
 *  `p`-prefixed id and keeps it). */
interface ProviderRow {
  id: string | null // null = new, unsaved
  label: string
  baseUrl: string
  apiKey: string // empty = keep stored key on save
}

/** `p` + 10 base36 chars — same shape the server generates. */
function newProviderId(): string {
  return 'p' + Array.from({ length: 10 }, () => Math.floor(Math.random() * 36).toString(36)).join('')
}

const SLOT_INFO: { key: string; label: string; hint: string; placeholder: string }[] = [
  { key: 'text', label: t("ai-config.text"), hint: t("ai-config.magic_write_translate_assistant"), placeholder: 'e.g. meta/llama-3.1-70b-instruct' },
  { key: 'vision', label: t("ai-config.vision"), hint: t("ai-config.magic_layers_image_understanding"), placeholder: 'e.g. meta/llama-3.2-90b-vision-instruct' },
  { key: 'image', label: t("ai-config.image_generation"), hint: t("ai-config.text_to_image_in_the_photos_panel"), placeholder: t("ai-config.provider_default") },
  { key: 'imageEdit', label: t("ai-config.image_editing"), hint: 'Magic Eraser / Enhance', placeholder: t("ai-config.provider_default") },
  // v0.19 (Wave 4): the video slot — Sora-style async generation
  { key: 'video', label: t("ai-config.video_generation"), hint: t("ai-config.ai_video_card_in_the_videos_panel"), placeholder: t("ai-config.provider_default") },
]

const FEATURE_INFO: { key: string; label: string; hint: string }[] = [
  { key: 'magicWrite', label: t("ai-config.magic_write"), hint: t("ai-config.ai_copy_suggestions_in_the_text_toolbar") },
  { key: 'imageGeneration', label: t("ai-config.image_generation"), hint: t("ai-config.text_to_image_in_the_photos_panel") },
  { key: 'imageEditing', label: t("ai-config.image_editing"), hint: 'Magic Eraser / Enhance on selected images' },
  { key: 'vision', label: t("ai-config.magic_layers"), hint: t("ai-config.image_understanding_that_rebuilds_layered") },
  { key: 'translation', label: t("ai-config.translate"), hint: t("ai-config.text_translation_in_the_text") },
  { key: 'assistant', label: t("ai-config.assistant"), hint: t("ai-config.the_chat_assistant_that_edits") },
  { key: 'photoSearch', label: t("ai-config.photo_search"), hint: 'Stock photo search in the Photos panel — Pexels/Pixabay keys, not an AI provider' },
  { key: 'soundSearch', label: t("ai-config.sound_search"), hint: t("ai-config.stock_sound_search_in_the_audio_panel_fr") },
  // v0.19 (Wave 4 — AI Power-Up):
  { key: 'agenticPlanning', label: t("ai-config.ai_design_plan"), hint: t("ai-config.describe_review_the_plan_apply_editable_") },
  { key: 'notesGeneration', label: t("ai-config.speaker_notes"), hint: t("ai-config.ai_drafts_presenter_notes_reviewed_befor") },
  { key: 'themeGeneration', label: t("ai-config.ai_theme"), hint: t("ai-config.palette_font_pairing_applied_design_wide") },
  { key: 'altText', label: t("ai-config.alt_text"), hint: t("ai-config.ai_alt_text_suggestions_for_images_visio") },
  { key: 'videoGeneration', label: t("ai-config.video_generation"), hint: t("ai-config.text_to_video_in_the_videos_panel_video_") },
]

const SOURCE_LABEL: Record<string, string> = {
  multi: 'providers table',
  db: 'legacy override',
  env: 'environment variables',
  file: '.z-ai-config file',
}

interface TestState {
  providerId: string | 'default'
  ok: boolean
  message: string
}

/** Per-slot probe result (A3) — the verdict says WHY, not just pass/fail. */
interface SlotTestState {
  slot: string
  ok: boolean
  message: string
  busy?: boolean
}

/** Stock-key probe result (A5) — same verdict posture as the slot probe. */
interface StockTestState {
  provider: string
  ok: boolean
  message: string
  busy?: boolean
}

/** The endpoint each slot exercises — shown next to the slot so the
 * provider-fit question ("can NVIDIA generate images?") answers itself. */
const SLOT_ENDPOINT: Record<string, string> = {
  text: 'chat/completions',
  vision: 'chat/completions',
  image: 'images/generations',
  imageEdit: 'images/generations/edit',
  video: 'videos/generations',
}

/** The stock-media connectors (A5) — a fixed set, one free key each,
 * shared by the Photos and Videos search rails; Freesound (Sound wave)
 * keys the Audio rail on its own key. */
const STOCK_PROVIDERS = [
  {
    key: 'pexels',
    label: t("ai-config.pexels"),
    hint: 'Photos + Videos search · free key at pexels.com/api',
    env: 'PEXELS_API_KEY',
    placeholder: t("ai-config.free_pexels_key"),
  },
  {
    key: 'pixabay',
    label: t("ai-config.pixabay"),
    hint: 'Photos + Videos search · free key at pixabay.com/api/docs',
    env: 'PIXABAY_API_KEY',
    placeholder: t("ai-config.free_pixabay_key"),
  },
  {
    key: 'freesound',
    label: t("ai-config.freesound"),
    hint: 'Audio search (CC0 by default) · free key at freesound.org/apiv2/apply',
    env: 'FREESOUND_API_KEY',
    placeholder: t("ai-config.free_freesound_key"),
  },
] as const

export function AdminAiConfig() {
  const [view, setView] = useState<ConfigView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [rows, setRows] = useState<ProviderRow[]>([])
  const [slots, setSlots] = useState<Record<string, { providerId: string; model: string }>>({})
  const [baseUrl, setBaseUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [models, setModels] = useState<{ text: string; vision: string; image: string }>({ text: '', vision: '', image: '' })
  const [features, setFeatures] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)
  const [test, setTest] = useState<TestState | null>(null)

  function applyView(data: ConfigView) {
    setView(data)
    setRows(
      data.providers.list.map((p) => ({
        id: p.id,
        label: p.label,
        baseUrl: p.baseUrl,
        apiKey: '', // write-only: never prefilled
      }))
    )
    const slotState: Record<string, { providerId: string; model: string }> = {}
    for (const s of SLOT_INFO) {
      const stored = data.providers.slots[s.key]
      slotState[s.key] = { providerId: stored?.providerId ?? '', model: stored?.model ?? '' }
    }
    setSlots(slotState)
    setBaseUrl(data.provider.stored?.baseUrl ?? '')
    setModels({
      text: data.models.text ?? '',
      vision: data.models.vision ?? '',
      image: data.models.image ?? '',
    })
    setFeatures(data.features)
    // write-only credentials: never prefilled, cleared after every save
    setStockKeys({})
  }

  async function put(body: unknown, message: string) {
    setBusy(true)
    const res = await sendJson<ConfigView & { error?: string }>('/api/admin/config', 'PUT', body)
    setBusy(false)
    if (!res.ok) {
      setNotice(null)
      setError(res.data?.error ?? `Could not save (${res.status}).`)
      return
    }
    setError(null)
    setNotice(message)
    applyView(res.data)
    setApiKey('')
    setTimeout(() => setNotice(null), 4000)
  }

  /** Save the providers table (list full-replace + slots full-replace). */
  async function saveProviders() {
    const list = rows.map((r) => ({
      ...(r.id ? { id: r.id } : {}),
      label: r.label,
      baseUrl: r.baseUrl,
      ...(r.apiKey ? { apiKey: r.apiKey } : {}),
    }))
    const slotBody: Record<string, { providerId: string; model?: string } | null> = {}
    for (const s of SLOT_INFO) {
      const cur = slots[s.key]
      slotBody[s.key] = cur.providerId ? { providerId: cur.providerId, ...(cur.model ? { model: cur.model } : {}) } : null
    }
    await put({ providers: { list, slots: slotBody } }, 'Providers and slots saved.')
  }

  async function importLegacy() {
    await put({ importLegacyProvider: true }, 'Legacy override imported into the providers table.')
  }

  async function testProvider(providerId: string | null) {
    setBusy(true)
    setTest(null)
    const res = await sendJson<{ ok: boolean; providerLabel?: string; model?: string; reply?: string; error?: string }>(
      '/api/admin/config/ai-test',
      'POST',
      providerId ? { providerId } : {}
    )
    setBusy(false)
    if (res.ok && res.data.ok) {
      setTest({
        providerId: providerId ?? 'default',
        ok: true,
        message: `${res.data.providerLabel ?? t("ai-config.provider")} answered (model ${res.data.model}): “${res.data.reply}”`,
      })
    } else {
      setTest({ providerId: providerId ?? 'default', ok: false, message: (res.data.error as string) ?? `Test failed (${res.status})` })
    }
  }

  const [slotTest, setSlotTest] = useState<SlotTestState | null>(null)

  // ── stock media (A5 + Sound wave): stock keys, write-only like providers ──
  const [stockKeys, setStockKeys] = useState<Record<string, string>>({})
  const [stockTest, setStockTest] = useState<StockTestState | null>(null)

  /** Probe the ENDPOINT the slot actually uses (A3) — a chat-only
   * provider passes the text test but cannot generate images. */
  async function testSlot(slot: string) {
    setSlotTest({ slot, ok: true, busy: true, message: t("ai-config.probing") })
    const res = await sendJson<{ ok: boolean; endpoint?: string; providerLabel?: string; message?: string; reply?: string; error?: string }>(
      '/api/admin/config/ai-test',
      'POST',
      { slot }
    )
    if (res.ok && res.data.ok) {
      setSlotTest({
        slot,
        ok: true,
        message: `${res.data.providerLabel ?? t("ai-config.provider")} · ${res.data.message}${res.data.reply ? ` “${res.data.reply.slice(0, 60)}”` : ''}`,
      })
    } else {
      setSlotTest({ slot, ok: false, message: res.data.message ?? res.data.error ?? `Test failed (${res.status})` })
    }
  }

  /** Save the stock-media keys — only the fields the operator typed;
   * empty keeps the stored credential (the write-only posture). */
  async function saveStockKeys() {
    const stock: Record<string, string> = {}
    for (const p of STOCK_PROVIDERS) {
      const v = (stockKeys[p.key] ?? '').trim()
      if (v) stock[p.key] = v
    }
    await put({ stock }, 'Stock keys saved — the stock rails pick them up immediately.')
  }

  /** Remove one stored key (explicit null) — env fallback restored. */
  async function clearStockKey(name: 'pexels' | 'pixabay' | 'freesound') {
    await put({ stock: { [name]: null } }, `Stored ${name} key cleared.`)
  }

  /** Probe the provider's real search endpoint with the effective key. */
  async function testStockKey(name: 'pexels' | 'pixabay' | 'freesound') {
    setStockTest({ provider: name, ok: true, busy: true, message: t("ai-config.probing") })
    const res = await sendJson<{ ok: boolean; message?: string; error?: string }>(
      '/api/admin/config/stock-test',
      'POST',
      { provider: name }
    )
    if (res.ok && res.data.ok) {
      setStockTest({ provider: name, ok: true, message: res.data.message ?? t("ai-config.key_valid") })
    } else {
      setStockTest({
        provider: name,
        ok: false,
        message: res.data.message ?? res.data.error ?? `Test failed (${res.status}).`,
      })
    }
  }

  useEffect(() => {
    getJson<ConfigView>('/api/admin/config').then((res) => {
      if (res.ok) {
        applyView(res.data)
        setError(null)
      } else {
        setError(res.data?.error ?? `Request failed (${res.status})`)
      }
    })
  }, [])

  if (error && !view) {
    return (
      <Card title={t("ai-config.ai_configuration")}>
        <p className="text-sm text-destructive">{error}</p>
      </Card>
    )
  }
  if (!view) {
    return <div className="h-40 animate-pulse rounded-xl bg-muted" />
  }

  const providerSectionReady = Boolean(baseUrl.trim()) === Boolean(apiKey.trim()) || (!baseUrl && !apiKey)
  const legacyStored = view.provider.stored !== null
  const tableEmpty = rows.length === 0
  const stockKeyedCount = Object.values(view.stock.providers).filter((p) => p.set).length

  return (
    <>
      {error && <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
      {notice && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700">{notice}</div>}

      <Card
        title={t("ai-config.ai_providers")}
        right={
          view.providers.set && rows.length > 0 ? (
            <Chip tone="good">{rows.length} stored</Chip>
          ) : (
            <Chip tone={tableEmpty && !legacyStored && !view.provider.configured ? 'bad' : 'neutral'}>{t("ai-config.empty")}</Chip>
          )
        }
      >
        <p className="mb-4 text-sm text-muted-foreground">
          Add any OpenAI-compatible endpoint — NVIDIA NIM, OpenRouter, Z.ai, Groq, OpenAI… Each provider keeps its own
          write-only key, and every capability below can run on a different vendor. The key is stored, never displayed
          again; leave the field empty when editing to keep the stored one.
        </p>

        {legacyStored && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
            <span>
              {t("ai-config.legacy_override_before", { url: view.provider.stored?.baseUrl ?? "" })}
              {t("ai-config.legacy_override_after")}
            </span>
            <button
              onClick={() => void importLegacy()}
              disabled={busy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-600/40 bg-amber-500/20 px-3 py-1.5 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-500/30 disabled:opacity-50"
            >
              <Import size={14} /> {t("ai-config.import_into_providers")}
            </button>
          </div>
        )}

        {rows.length === 0 && (
          <p className="mb-4 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            {t("ai-config.no_providers_before")} <code className="rounded bg-muted px-1">/v1</code>{' '}
            {t("ai-config.no_providers_after")}
          </p>
        )}

        <div className="space-y-3">
          {rows.map((row, i) => {
            const usedBy = SLOT_INFO.filter((s) => slots[s.key]?.providerId === row.id).map((s) => s.label)
            const saved = view.providers.list.some((p) => p.id === row.id)
            return (
              <div key={row.id ?? `new-${i}`} className="rounded-xl border p-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_2fr_1fr_auto]">
                  <label className="text-xs">
                    <span className="mb-1 block font-medium">{t("ai-config.label")}</span>
                    <input
                      value={row.label}
                      onChange={(e) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, label: e.target.value } : r)))}
                      placeholder="NVIDIA NIM"
                      className="h-9 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="mb-1 block font-medium">{t("ai-config.base_url")}</span>
                    <input
                      value={row.baseUrl}
                      onChange={(e) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, baseUrl: e.target.value } : r)))}
                      placeholder="https://integrate.api.nvidia.com/v1"
                      className="h-9 w-full rounded-lg border bg-background px-3 font-mono text-xs outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="mb-1 block font-medium">{t("ai-config.api_key")}</span>
                    <input
                      type="password"
                      value={row.apiKey}
                      onChange={(e) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, apiKey: e.target.value } : r)))}
                      placeholder={saved ? `stored: ${view.providers.list.find((p) => p.id === row.id)?.keyMasked ?? '—'}` : t("ai-config.new_key_required")}
                      autoComplete="off"
                      className="h-9 w-full rounded-lg border bg-background px-3 font-mono text-xs outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                  <div className="flex items-end gap-1.5">
                    <button
                      onClick={() => void testProvider(row.id)}
                      disabled={busy || !saved}
                      title={saved ? t("ai-config.send_a_minimal_chat_completion") : t("ai-config.save_first_then_test")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                    >
                      <Zap size={14} /> {t("ai-config.test")}
                    </button>
                    <button
                      onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                      disabled={busy}
                      title={t("ai-config.remove_this_provider_saved_on_save")}
                      className="inline-flex h-9 items-center rounded-lg border px-2.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                {row.id && usedBy.length > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {saved ? `serves: ${usedBy.join(' · ')}` : t("ai-config.unsaved_press_save_providers_slots_to_ac")}
                  </p>
                )}
                {test && (test.providerId === row.id) && (
                  <p className={`mt-2 text-sm ${test.ok ? 'text-emerald-600' : 'text-destructive'}`}>{test.message}</p>
                )}
              </div>
            )
          })}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => setRows((rs) => [...rs, { id: newProviderId(), label: '', baseUrl: '', apiKey: '' }])}
            disabled={busy || rows.length >= 8}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
          >
            <Plus size={14} /> {t("ai-config.add_provider")}
          </button>
          <button
            onClick={() => void saveProviders()}
            disabled={busy || rows.length === 0}
            className="rounded-lg bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {t("ai-config.save_providers_slots")}
          </button>
        </div>
        {test && test.providerId === 'default' && (
          <p className={`mt-3 text-sm ${test.ok ? 'text-emerald-600' : 'text-destructive'}`}>{test.message}</p>
        )}
      </Card>

      <Card
        title={t("ai-config.model_slots")}
        right={
          <Chip tone={Object.values(view.providers.resolved).some((r) => r !== null) ? 'good' : 'neutral'}>
            {/* SLOT_INFO, not a literal — the v0.19 video slot made this
                read "5/4 wired" until the count came from the source */}
            {Object.values(view.providers.resolved).filter((r) => r !== null).length}/{SLOT_INFO.length} wired
          </Chip>
        }
      >
        <p className="mb-4 text-sm text-muted-foreground">
          {t("ai-config.pin_capability_hint")}
        </p>
        {/* v0.16.4 (A4): photo search LEFT the AI table — it runs on the
            free stock-media keys (same keys as the Videos rail), not on a
            model slot. v0.16.5 (A5): those keys are managed in the Stock
            media card below. State where they live so the operator is
            never sent hunting for a slot that no longer exists. */}
        <div className="mb-4 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-sm">
          <p>
            Photo search is not a model slot — it runs on the free stock-media keys (Pexels / Pixabay) managed in the{' '}
            <strong>{t("ai-config.stock_media")}</strong> card below, shared with the Videos rail (docs/STOCK-PHOTO.md).
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {view.stock.available
              ? `${t("ai-config.active_keyed")} ${Object.entries(view.stock.providers)
                  .filter(([, p]) => p.set)
                  .map(([n, p]) => `${n}${p.source === 'db' ? ` (${t("ai-config.console_source")})` : ` (${t("ai-config.env_source")})`}`)
                  .join(' · ')}.`
              : t("ai-config.no_stock_key_set_the_photos_panel_keeps_")}
          </p>
        </div>
        <div className="space-y-3">
          {SLOT_INFO.map((s) => {
            const resolved = view.providers.resolved[s.key]
            const current = slots[s.key] ?? { providerId: '', model: '' }
            return (
              <div key={s.key} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-[1.4fr_1fr_1.4fr]">
                <div>
                  <p className="text-sm font-medium">{s.label}</p>
                  <p className="text-xs text-muted-foreground">{s.hint}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">uses {SLOT_ENDPOINT[s.key]}</p>
                </div>
                <label className="text-xs">
                  <span className="mb-1 block font-medium">{t("ai-config.provider")}</span>
                  <select
                    value={current.providerId}
                    onChange={(e) => setSlots((sl) => ({ ...sl, [s.key]: { ...current, providerId: e.target.value } }))}
                    className="h-9 w-full rounded-lg border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">{t("ai-config.fall_back")}</option>
                    {rows.map((r) => (
                      <option key={r.id ?? r.label} value={r.id ?? ''} disabled={!r.id}>
                        {r.label || r.baseUrl || t("ai-config.unsaved_provider")}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs">
                  <span className="mb-1 block font-medium">{t("ai-config.model_id")}</span>
                  <input
                    value={current.model}
                    onChange={(e) => setSlots((sl) => ({ ...sl, [s.key]: { ...current, model: e.target.value } }))}
                    placeholder={s.placeholder}
                    className="h-9 w-full rounded-lg border bg-background px-3 font-mono text-xs outline-none focus:ring-2 focus:ring-ring"
                  />
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {resolved
                      ? `→ ${resolved.label ?? resolved.baseUrl} · ${resolved.model ?? t("ai-config.provider_default")} (${SOURCE_LABEL[resolved.source] ?? resolved.source})`
                      : t("ai-config.not_configured_feature_reports_unavailab")}
                  </span>
                </label>
                <div className="flex items-end sm:col-start-3">
                  <button
                    onClick={() => void testSlot(s.key)}
                    disabled={busy || slotTest?.busy === true}
                    title={t("ai-config.probe_the_real_endpoint_this", { v1: SLOT_ENDPOINT[s.key] })}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                  >
                    <Zap size={14} /> {t("ai-config.test_slot", { label: s.label.toLowerCase() })}
                  </button>
                </div>
                {slotTest && slotTest.slot === s.key && !slotTest.busy && (
                  <p className={`sm:col-span-3 text-sm ${slotTest.ok ? 'text-emerald-600' : 'text-destructive'}`}>
                    {slotTest.message}
                  </p>
                )}
              </div>
            )
          })}
        </div>
        <button
          onClick={() => void saveProviders()}
          disabled={busy || rows.length === 0}
          className="mt-4 rounded-lg bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          {t("ai-config.save_providers_slots")}
        </button>
      </Card>

      {/* v0.16.5 (A5) + Sound wave: the stock-media card — Pexels/Pixabay
          keys for the Photos + Videos search rails and the Freesound key
          for the Audio rail, managed like the AI providers: write-only
          credentials, masked placeholders, per-provider Test (a real
          one-result search through the effective key) and Clear (env
          fallback restored). NOT model slots — the A4 decision. */}
      <Card
        title={t("ai-config.stock_media_pexels_pixabay_freesound")}
        right={<Chip tone={stockKeyedCount > 0 ? 'good' : 'neutral'}>{stockKeyedCount > 0 ? `${stockKeyedCount} keyed` : t("ai-config.no_keys")}</Chip>}
      >
        <p className="mb-4 text-sm text-muted-foreground">
          The Pexels/Pixabay keys power the Photos and Videos search rails; the Freesound key powers the Audio rail
          (Creative Commons 0 results by default) — no AI provider involved. Get free keys at{' '}
          <a href="https://www.pexels.com/api/" target="_blank" rel="noreferrer" className="underline">
            pexels.com/api
          </a>
          ,{' '}
          <a href="https://pixabay.com/api/docs/" target="_blank" rel="noreferrer" className="underline">
            pixabay.com/api/docs
          </a>{' '}
          and{' '}
          <a href="https://freesound.org/apiv2/apply/" target="_blank" rel="noreferrer" className="underline">
            freesound.org/apiv2/apply
          </a>
          {t("ai-config.keys_write_only_help")}
          {t("ai-config.key_wins_before")} <code className="rounded bg-muted px-1">PEXELS_API_KEY</code> /{' '}
          <code className="rounded bg-muted px-1">PIXABAY_API_KEY</code> /{' '}
          <code className="rounded bg-muted px-1">FREESOUND_API_KEY</code>{t("ai-config.key_wins_after")}
          {t("ai-config.env_key_when_one_is")}
        </p>
        <div className="space-y-3">
          {STOCK_PROVIDERS.map((s) => {
            const state = view.stock.providers[s.key]
            const savedHere = state?.source === 'db'
            const testHere = stockTest?.provider === s.key ? stockTest : null
            return (
              <div key={s.key} className="rounded-xl border p-3">
                <div className="grid gap-2 sm:grid-cols-[1.1fr_1.6fr_auto]">
                  <div>
                    <p className="text-sm font-medium">{s.label}</p>
                    <p className="text-xs text-muted-foreground">{s.hint}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {state?.set ? `active · ${savedHere ? t("ai-config.console_key") : `env ${s.env}`}` : t("ai-config.not_keyed")}
                    </p>
                  </div>
                  <label className="text-xs">
                    <span className="mb-1 block font-medium">{t("ai-config.api_key")}</span>
                    <input
                      type="password"
                      value={stockKeys[s.key] ?? ''}
                      onChange={(e) => setStockKeys((m) => ({ ...m, [s.key]: e.target.value }))}
                      placeholder={
                        state?.keyMasked
                          ? `stored: ${state.keyMasked}`
                          : state?.source === 'env'
                            ? t("ai-config.env_key_active_store_one_to_override")
                            : s.placeholder
                      }
                      autoComplete="off"
                      className="h-9 w-full rounded-lg border bg-background px-3 font-mono text-xs outline-none focus:ring-2 focus:ring-ring"
                    />
                  </label>
                  <div className="flex items-end gap-1.5">
                    <button
                      onClick={() => void testStockKey(s.key)}
                      disabled={busy || stockTest?.busy === true || !state?.set}
                      title={state?.set ? `One minimal real search through ${s.label}` : t("ai-config.save_a_key_first_then")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                    >
                      <Zap size={14} /> {t("ai-config.test")}
                    </button>
                    <button
                      onClick={() => void clearStockKey(s.key)}
                      disabled={busy || !savedHere}
                      title={savedHere ? t("ai-config.remove_the_stored_key_env_fallback_resto") : t("ai-config.nothing_stored_env_or_unset")}
                      className="inline-flex h-9 items-center rounded-lg border px-2.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                {testHere && !testHere.busy && (
                  <p className={`mt-2 text-sm ${testHere.ok ? 'text-emerald-600' : 'text-destructive'}`}>
                    {testHere.message}
                  </p>
                )}
              </div>
            )
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            onClick={() => void saveStockKeys()}
            disabled={busy || !STOCK_PROVIDERS.some((p) => (stockKeys[p.key] ?? '').trim())}
            className="rounded-lg bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {t("ai-config.save_stock_keys")}
          </button>
          <span className="text-xs text-muted-foreground">
            {view.stock.available
              ? t("ai-config.stock_search_active_the_keyed_rails_answ")
              : t("ai-config.no_stock_key_set_photos_keeps_its_bundle")}
          </span>
        </div>
      </Card>

      <Card
        title={t("ai-config.fallback_single_provider_default_models")}
        right={
          view.provider.configured ? (
            <Chip tone={view.provider.source === 'db' ? 'good' : 'neutral'}>
              {t("ai-config.fallback_active_source", { source: SOURCE_LABEL[view.provider.source ?? ''] ?? view.provider.source ?? "" })}
            </Chip>
          ) : (
            <Chip tone="bad">{t("ai-config.no_fallback")}</Chip>
          )
        }
      >
        <p className="mb-4 text-sm text-muted-foreground">
          {t("ai-config.override_help", { baseUrl: "ZAI_BASE_URL", apiKey: "ZAI_API_KEY" })}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1 block font-medium">{t("ai-config.base_url")}</span>
            <input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.example.com/v1"
              className="h-9 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">{t("ai-config.api_key")}</span>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={view.provider.stored ? `stored: ${view.provider.stored.keyMasked}` : t("ai-config.provider_api_key")}
              autoComplete="off"
              className="h-9 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {(['text', 'vision', 'image'] as const).map((key) => (
            <label key={key} className="text-sm">
              <span className="mb-1 block font-medium capitalize">{key} model</span>
              <input
                value={models[key]}
                onChange={(e) => setModels((m) => ({ ...m, [key]: e.target.value }))}
                placeholder={key === 'vision' ? t("ai-config.glm_4_5v_default") : t("ai-config.sdk_default")}
                className="h-9 w-full rounded-lg border bg-background px-3 font-mono text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>
            {t("ai-config.env_status", { base: view.provider.env.urlSet ? t("ai-config.base_url_set") : t("ai-config.no_base_url"), key: view.provider.env.keySet ? t("ai-config.key_set") : t("ai-config.no_key") })}
          </span>
          {view.provider.activeBaseUrl && <span className="break-all">{t("ai-config.active_fallback", { url: view.provider.activeBaseUrl ?? "" })}</span>}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() =>
              baseUrl.trim() && apiKey.trim()
                ? void put({ provider: { baseUrl, apiKey } }, 'Fallback override saved.')
                : void put({ provider: null }, 'Fallback override cleared — env/file fallback restored.')
            }
            disabled={busy || !providerSectionReady}
            className="rounded-lg bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {baseUrl.trim() && apiKey.trim() ? t("ai-config.save_fallback_override") : t("ai-config.clear_fallback_override")}
          </button>
          <button
            onClick={() => void put({ models }, 'Fallback models saved.')}
            disabled={busy}
            className="rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
          >
            {t("ai-config.save_fallback_models")}
          </button>
          <button
            onClick={() => void testProvider(null)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
          >
            <Zap size={14} /> {t("ai-config.test_fallback")}
          </button>
        </div>
      </Card>

      <Card title={t("ai-config.ai_features")}>
        <p className="mb-4 text-sm text-muted-foreground">
          {t("ai-config.kill_switches_per_feature_a_switched_off")}
        </p>
        <ul className="divide-y">
          {FEATURE_INFO.map((f) => (
            <li key={f.key} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-medium">{f.label}</p>
                <p className="text-xs text-muted-foreground">{f.hint}</p>
              </div>
              <Toggle
                label={f.label}
                checked={features[f.key] ?? true}
                onChange={(next) => setFeatures((s) => ({ ...s, [f.key]: next }))}
              />
            </li>
          ))}
        </ul>
        <button
          onClick={() => void put({ features }, 'Feature switches saved.')}
          disabled={busy}
          className="mt-4 rounded-lg bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          {t("ai-config.save_features")}
        </button>
      </Card>
    </>
  )
}
