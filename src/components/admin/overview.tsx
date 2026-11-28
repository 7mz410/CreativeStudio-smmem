'use client'

import { useEffect, useState } from 'react'
import { getJson } from './fetch'
import { StatCard, Card, Chip } from './bits'
import { BarChart, LineChart, HBars, fmt, fmtBytes } from './charts'
import { AdminRealtime } from './realtime'
import { t } from "@/lib/i18n";

interface DayPoint {
  day: string
  value: number
}
interface AiDayPoint extends DayPoint {
  ok: number
}
interface Overview {
  version: string
  build?: string
  dbLatencyMs: number
  totals: {
    users: number
    designs: number
    templates: number
    mediaCount: number
    mediaBytes: number
    comments: number
    aiCalls: number
    activeSessions: number
  }
  windows: { requests24h: number; requests7d: number; ai7d: number; dauToday: number }
  series: { traffic: DayPoint[]; dau: DayPoint[]; signups: DayPoint[]; aiCalls: AiDayPoint[] }
  topRoutes: { route: string; method: string; hits: number }[]
  aiByFeature: { feature: string; calls: number; ok: number }[]
  recentUsers: { id: string; username: string; role: string; createdAt: string; admin: boolean }[]
  provider: { configured: boolean; source: string | null; providerCount: number; slotsSet: number }
  /** v0.23: BYOK adoption — users who added their own API keys */
  byok: {
    users: number
    providers: number
    slots: Record<string, number>
  }
}

const SOURCE_LABEL: Record<string, string> = {
  multi: 'providers table',
  db: 'console override',
  env: 'environment',
  file: 'config file',
}

export function AdminOverview() {
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    getJson<Overview>('/api/admin/overview').then((res) => {
      if (!alive) return
      if (res.ok) setData(res.data)
      else setError(res.data?.error ?? `Request failed (${res.status})`)
    })
    return () => {
      alive = false
    }
  }, [])

  if (error) {
    return (
      <Card title={t("admin-shell.overview")}>
        <p className="text-sm text-destructive">{error}</p>
      </Card>
    )
  }
  if (!data) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    )
  }

  const aiFail7d = Math.max(
    0,
    data.series.aiCalls.slice(-7).reduce((a, p) => a + Math.max(0, p.value - p.ok), 0)
  )

  return (
    <>
      <AdminRealtime />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label={t("admin-shell.users")} value={fmt(data.totals.users)} sub={`${data.windows.dauToday} active today`} />
        <StatCard label={t("settings.designs")} value={fmt(data.totals.designs)} sub={`${fmt(data.totals.templates)} templates`} />
        <StatCard label={t("overview.api_requests")} value={fmt(data.windows.requests24h)} sub={`${fmt(data.windows.requests7d)} in 7 days`} />
        <StatCard
          label={t("overview.ai_calls")}
          value={fmt(data.windows.ai7d)}
          sub={`7d · ${aiFail7d > 0 ? `${fmt(aiFail7d)} failed` : t("overview.no_failures")}`}
        />
        <StatCard label={t("overview.active_sessions")} value={fmt(data.totals.activeSessions)} sub="unexpired" />
        <StatCard label={t("overview.media_stored")} value={fmtBytes(data.totals.mediaBytes)} sub={`${fmt(data.totals.mediaCount)} files`} />
        <StatCard label={t("top-bar.comments")} value={fmt(data.totals.comments)} sub="all designs" />
        <StatCard
          label={t("ai-config.ai_providers")}
          value={data.provider.configured ? (data.provider.source === 'multi' ? String(data.provider.providerCount) : 'configured') : 'none'}
          sub={
            data.provider.configured
              ? data.provider.source === 'multi'
                ? `${data.provider.slotsSet}/5 slots wired · via ${SOURCE_LABEL[data.provider.source] ?? data.provider.source}`
                : `via ${SOURCE_LABEL[data.provider.source ?? ''] ?? data.provider.source}`
              : t("overview.local_features_only")
          }
        />
        {/* v0.23 BYOK adoption: how many users brought their own key.
            users = distinct accounts with ≥1 UserAIProvider row; the sub
            line counts how many of the five slots user keys cover. */}
        <StatCard
          label={t("overview.own_api_keys")}
          value={data.byok.users > 0 ? fmt(data.byok.users) : 'none'}
          sub={
            data.byok.users > 0
              ? `${fmt(data.byok.providers)} key${data.byok.providers === 1 ? '' : 's'} · ${Object.values(data.byok.slots).filter((n) => n > 0).length}/5 slots covered`
              : t("overview.no_user_added_keys_byok")
          }
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card
          title={t("overview.api_traffic_last_14_days")}
          right={<Chip>{fmt(data.series.traffic.reduce((a, p) => a + p.value, 0))} total</Chip>}
        >
          <BarChart bars={data.series.traffic.map((p) => ({ label: p.day, value: p.value }))} />
        </Card>
        <Card title={t("overview.daily_active_users_last_14_days")} right={<Chip tone={data.windows.dauToday > 0 ? 'good' : 'neutral'}>{data.windows.dauToday} today</Chip>}>
          <LineChart points={data.series.dau.map((p) => ({ label: p.day, value: p.value }))} />
        </Card>
        <Card title={t("overview.new_sign_ups_last_14_days")}>
          <BarChart bars={data.series.signups.map((p) => ({ label: p.day, value: p.value }))} color="var(--cv-violet)" />
        </Card>
        <Card title={t("overview.ai_calls_last_14_days")} right={<Chip tone={aiFail7d > 0 ? 'bad' : 'good'}>teal = ok · red = failed</Chip>}>
          <BarChart
            bars={data.series.aiCalls.map((p) => ({
              label: p.day,
              value: Math.max(0, p.value - Math.max(0, p.value - p.ok)),
              alt: Math.max(0, p.value - p.ok),
            }))}
          />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={t("overview.top_routes_last_7_days")}>
          <HBars
            rows={data.topRoutes.map((r) => ({
              label: `${r.method} ${r.route.replace('/api/', '')}`,
              value: r.hits,
              hint: `${r.method} ${r.route}`,
            }))}
          />
        </Card>
        <Card title={t("overview.ai_usage_by_feature_last_7_days")}>
          <HBars
            rows={data.aiByFeature.map((f) => ({
              label: f.feature,
              value: f.calls,
              hint: `${f.calls} calls · ${f.ok} succeeded`,
            }))}
            color="var(--cv-violet)"
          />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={t("overview.newest_accounts")}>
          <ul className="divide-y">
            {data.recentUsers.length === 0 && <li className="py-2 text-sm text-muted-foreground">{t("overview.no_accounts_yet")}</li>}
            {data.recentUsers.map((u) => (
              <li key={u.id} className="flex items-center justify-between py-2 text-sm">
                <span className="font-medium">{u.username}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {u.admin && <Chip tone="good">{t("overview.admin")}</Chip>}
                  {new Date(u.createdAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={t("overview.instance")}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">{t("overview.canvix_version")}</dt>
            <dd className=" text-end font-medium tabular-nums">{data.version}{data.build ? <span className="text-muted-foreground"> · {data.build}</span> : null}</dd>
            <dt className="text-muted-foreground">{t("overview.database_latency")}</dt>
            <dd className=" text-end font-medium tabular-nums">{data.dbLatencyMs} ms</dd>
            <dt className="text-muted-foreground">{t("ai-config.ai_providers")}</dt>
            <dd className=" text-end font-medium">
              {data.provider.configured
                ? data.provider.source === 'multi'
                  ? `${data.provider.providerCount} in table · ${data.provider.slotsSet}/5 slots wired`
                  : `configured · ${SOURCE_LABEL[data.provider.source ?? ''] ?? data.provider.source}`
                : t("logs.not_configured")}
            </dd>
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">
            {t("overview.counters_help_1")}
            {t("overview.counters_help_2")}{' '}
            <code className="rounded bg-muted px-1">CANVIX_TRAFFIC=0</code>.
          </p>
        </Card>
      </div>
    </>
  )
}
