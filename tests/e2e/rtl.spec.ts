import { test, expect, type Page, type BrowserContext } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * RTL layout: dashboard and editor in Arabic (rtl) and English (ltr).
 * The side panel (dashboard nav, editor left rail) must sit on the
 * start side: right in Arabic, left in English. Screenshots land in
 * test-results/ for eyeballing.
 */

const SHOT_DIR = join(process.cwd(), 'test-results')
const labels = {
  ar: JSON.parse(readFileSync(join(process.cwd(), 'src/lib/i18n/ar.json'), 'utf8')) as Record<string, string>,
  en: JSON.parse(readFileSync(join(process.cwd(), 'src/lib/i18n/en.json'), 'utf8')) as Record<string, string>,
}

async function setLocale(ctx: BrowserContext, locale: 'ar' | 'en', baseURL: string) {
  await ctx.addCookies([{ name: 'smmem_locale', value: locale, url: baseURL }])
}

async function register(page: Page, locale: string): Promise<void> {
  const username = `rtl_${locale}_${Date.now().toString(36)}`
  const res = await page.request.post('/api/auth/register', {
    data: { username, password: `Rtl-E2e-${username}-17!q` },
  })
  expect(res.status()).toBeLessThan(300)
}

async function createDesign(page: Page): Promise<string> {
  const res = await page.request.post('/api/designs', {
    data: {
      name: `rtl-${Date.now().toString(36)}`,
      width: 1080,
      height: 720,
      pages: [{ id: 'p1', background: { type: 'solid', color: '#FFFFFF' }, elements: [] }],
    },
  })
  expect(res.status()).toBeLessThan(300)
  return ((await res.json()) as { id: string }).id
}

for (const locale of ['ar', 'en'] as const) {
  const dir = locale === 'ar' ? 'rtl' : 'ltr'

  test.describe(`RTL layout (${locale})`, () => {
    test.setTimeout(120_000)

    test(`dashboard: html dir=${dir}, nav on the ${locale === 'ar' ? 'right' : 'left'}`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      await setLocale(ctx, locale, baseURL!)
      const page = await ctx.newPage()
      await register(page, locale)
      await page.goto('/')
      await expect(page.locator('html')).toHaveAttribute('dir', dir, { timeout: 30_000 })
      await expect(page.locator('html')).toHaveAttribute('lang', locale)

      const nav = page.getByRole('navigation', { name: labels[locale]['dashboard.primary'] })
      await expect(nav).toBeVisible({ timeout: 30_000 })
      const box = await nav.boundingBox()
      const vw = page.viewportSize()!.width
      expect(box).not.toBeNull()
      if (locale === 'ar') expect(box!.x + box!.width / 2).toBeGreaterThan(vw / 2)
      else expect(box!.x + box!.width / 2).toBeLessThan(vw / 2)

      mkdirSync(SHOT_DIR, { recursive: true })
      await page.screenshot({ path: join(SHOT_DIR, `rtl-dashboard-${locale}.png`), fullPage: false })
      await ctx.close()
    })

    test(`editor: html dir=${dir}, tool rail on the ${locale === 'ar' ? 'right' : 'left'}`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      await setLocale(ctx, locale, baseURL!)
      const page = await ctx.newPage()
      await register(page, locale)
      const id = await createDesign(page)
      await page.goto(`/design/${id}`)
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
      await expect(page.locator('html')).toHaveAttribute('dir', dir, { timeout: 30_000 })

      const rail = page.getByRole('navigation', { name: labels[locale]['left-rail.editor_tools'] })
      const canvas = page.locator('main').first()
      await expect(rail).toBeVisible({ timeout: 60_000 })
      await expect(canvas).toBeVisible()
      const r = await rail.boundingBox()
      const c = await canvas.boundingBox()
      expect(r).not.toBeNull()
      expect(c).not.toBeNull()
      if (locale === 'ar') expect(r!.x).toBeGreaterThan(c!.x + c!.width / 2)
      else expect(r!.x).toBeLessThan(c!.x + c!.width / 2)

      mkdirSync(SHOT_DIR, { recursive: true })
      await page.screenshot({ path: join(SHOT_DIR, `rtl-editor-${locale}.png`) })
      await ctx.close()
    })
  })
}
