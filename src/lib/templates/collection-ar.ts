// ─────────────────────────────────────────────────────────────
// collection-ar — Arabic-first template pack (37 original designs).
// RTL layouts: right-aligned Arabic text, no letterSpacing, Arabic
// fonts from the catalog's 'arabic' category. Slugs are `ar-*`; the
// Arabic theme (رمضان، عيد، تراث…) lives in the template name, the
// `category` stays one of the library's existing categories.
// Digits are consistent per template: Arabic-Indic via ind(), or
// Western where the design is price/phone driven.
// ─────────────────────────────────────────────────────────────

import type { TemplateDef } from './helpers'
import { tx, sh, ln, st, gr } from './helpers'
import type { AnyElement } from '../types'

type O = Record<string, unknown>

/** Western → Arabic-Indic digits */
const ind = (s: string) => s.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d])

/** estimated rendered line count of an Arabic string in a box */
function lineCount(text: string, w: number, size: number, k: number) {
  return text.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil((l.length * size * k) / w)), 0)
}

/**
 * Arabic text, anchored by its RIGHT edge `r`. Height is estimated from
 * the copy so boxes hug their text (and the overlap check can trust it).
 */
function T(r: number, y: number, w: number, size: number, text: string, fill: string, o: O = {}) {
  const lh = (o.lineHeight as number) ?? 1.5
  const k = o.fontFamily === 'Lalezar' ? 0.45 : o.bold ? 0.56 : 0.5
  const h = Math.ceil(lineCount(text, w, size, k) * size * lh)
  return tx({
    x: r - w, y, width: w, height: h, text, fontSize: size, fill,
    fontFamily: 'Cairo', align: 'right', direction: 'rtl', lineHeight: lh, letterSpacing: 0, ...o,
  })
}

/** Latin/number strings that must stay left-to-right (email, URL) */
const L = (r: number, y: number, w: number, size: number, text: string, fill: string, o: O = {}) =>
  T(r, y, w, size, text, fill, { direction: 'ltr', fontFamily: 'Inter', ...o })

const rect = (x: number, y: number, w: number, h: number, fill: string, o: O = {}) =>
  sh('rect', { x, y, width: w, height: h, fill, cornerRadius: 0, ...o })
const rrect = (x: number, y: number, w: number, h: number, fill: string, cr: number, o: O = {}) =>
  sh('rect', { x, y, width: w, height: h, fill, cornerRadius: cr, ...o })
const circ = (x: number, y: number, d: number, fill: string, o: O = {}) =>
  sh('ellipse', { x, y, width: d, height: d, fill, ...o })
const rule = (x: number, y: number, w: number, stroke: string, sw = 3, o: O = {}) =>
  ln({ x, y, width: w, height: 0, stroke, strokeWidth: sw, ...o })
const star = (x: number, y: number, d: number, fill: string, pts = 5, o: O = {}) =>
  sh('star', { x, y, width: d, height: d, fill, numPoints: pts, ...o })
/** 8-point star from two squares (khatam) */
const khatam = (cx: number, cy: number, d: number, fill: string, o: O = {}) => [
  sh('rect', { x: cx - d / 2, y: cy - d / 2, width: d, height: d, fill, cornerRadius: 0, ...o }),
  sh('rect', { x: cx - d / 2, y: cy - d / 2, width: d, height: d, fill, cornerRadius: 0, rotation: 45, ...o }),
]
/** small cross-stitch diamond */
const dia = (cx: number, cy: number, d: number, fill: string) =>
  sh('rect', { x: cx - d / 2, y: cy - d / 2, width: d, height: d, fill, cornerRadius: 0, rotation: 45 })

/** a row of diamonds (embroidery band), right edge `r` */
function diamondBand(r: number, cy: number, n: number, d: number, gap: number, colors: string[]) {
  const out: AnyElement[] = []
  for (let i = 0; i < n; i++) out.push(dia(r - d / 2 - i * (d + gap), cy, d, colors[i % colors.length]))
  return out
}

/** crescent made of two discs (fill + background colour) */
const crescent = (x: number, y: number, d: number, fill: string, bg: string) => [
  circ(x, y, d, fill),
  circ(x + d * 0.22, y - d * 0.06, d * 0.86, bg),
]

const bgSolid = (color: string) => ({ type: 'solid' as const, color })
const bgGrad = (from: string, to: string, angle = 160) => ({ type: 'gradient' as const, from, to, angle })

/** invoice / quote document body (slug added by the caller) */
function bizDoc(kind: 'invoice' | 'quote'): Omit<TemplateDef, 'slug'> {
    const isInv = kind === 'invoice'
    const main = isInv ? '#1D3557' : '#4A2C5E'
    const soft = isInv ? '#EEF2F8' : '#F5EEF8'
    const rows: [string, string, string, string][] = [
      ['تصميم هوية بصرية', '١', '٣٬٥٠٠', '٣٬٥٠٠'],
      ['تصميم موقع إلكتروني', '١', '٨٬٠٠٠', '٨٬٠٠٠'],
      ['إدارة حسابات التواصل', '٣', '١٬٢٠٠', '٣٬٦٠٠'],
      ['جلسة تصوير منتجات', '٢', '٩٠٠', '١٬٨٠٠'],
    ]
    const els: AnyElement[] = [
      rect(0, 0, 1240, 300, main),
      T(1130, 80, 600, 110, isInv ? 'فاتورة' : 'عرض سعر', '#FFFFFF', { fontFamily: 'Cairo', bold: true, lineHeight: 1.2 }),
      T(1130, 200, 600, 34, isInv ? 'رقم ٢٠٢٧-٠٤١٨' : 'رقم ع.س-٢٠٢٧-٠٠٧٢', '#D9E2F3', { fontFamily: 'Almarai', bold: true }),
      T(520, 90, 400, 40, 'استوديو بيان', '#FFFFFF', { fontFamily: 'El Messiri', bold: true }),
      T(520, 145, 400, 30, 'للتصميم والتسويق الرقمي', '#D9E2F3', { fontFamily: 'Tajawal' }),
      T(1130, 360, 520, 30, isInv ? 'فاتورة إلى' : 'مقدّم إلى', '#8A8F98', { fontFamily: 'Almarai' }),
      T(1130, 405, 520, 40, 'شركة الرياض للتجارة', '#1F2933', { fontFamily: 'Cairo', bold: true }),
      T(1130, 460, 520, 30, 'الرياض · حي العليا · المملكة العربية السعودية', '#4B5563', { fontFamily: 'Tajawal' }),
      T(480, 360, 400, 30, 'تاريخ الإصدار', '#8A8F98', { fontFamily: 'Almarai' }),
      T(480, 405, 400, 36, '١٢ يوليو ٢٠٢٧', '#1F2933', { fontFamily: 'Almarai', bold: true }),
      T(480, 460, 400, 30, isInv ? 'تاريخ الاستحقاق: ٢٧ يوليو ٢٠٢٧' : 'صالح حتى: ٢٧ يوليو ٢٠٢٧', '#4B5563', { fontFamily: 'Tajawal' }),
      rrect(90, 580, 1060, 64, main, 10),
      T(1120, 592, 480, 30, 'البند', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
      T(620, 592, 140, 30, 'الكمية', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
      T(450, 592, 160, 30, 'السعر', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
      T(250, 592, 160, 30, 'المجموع', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
    ]
    rows.forEach(([name, q, p, t], i) => {
      const y = 670 + i * 84
      if (i % 2 === 0) els.push(rect(90, y - 12, 1060, 74, soft))
      els.push(T(1120, y, 480, 30, name, '#1F2933', { fontFamily: 'Tajawal', bold: true }))
      els.push(T(620, y, 140, 30, q, '#1F2933', { fontFamily: 'Tajawal' }))
      els.push(T(450, y, 160, 30, `${p} ر.س`, '#1F2933', { fontFamily: 'Tajawal' }))
      els.push(T(250, y, 160, 30, `${t} ر.س`, '#1F2933', { fontFamily: 'Tajawal', bold: true }))
    })
    els.push(
      rule(90, 1040, 1060, '#D5D9E0', 2),
      T(450, 1070, 220, 30, 'المجموع الفرعي', '#4B5563', { fontFamily: 'Tajawal' }),
      T(250, 1070, 160, 30, '١٦٬٩٠٠ ر.س', '#1F2933', { fontFamily: 'Tajawal' }),
      T(450, 1125, 220, 30, 'ضريبة القيمة المضافة ١٥٪', '#4B5563', { fontFamily: 'Tajawal' }),
      T(250, 1125, 160, 30, '٢٬٥٣٥ ر.س', '#1F2933', { fontFamily: 'Tajawal' }),
      rrect(90, 1200, 560, 90, main, 14),
      T(630, 1222, 260, 40, 'الإجمالي', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
      T(330, 1222, 280, 40, '١٩٬٤٣٥ ر.س', '#FFFFFF', { fontFamily: 'Cairo', bold: true }),
      T(1150, 1210, 440, 30, 'ملاحظات', '#8A8F98', { fontFamily: 'Almarai' }),
      T(1150, 1255, 480, 30, isInv ? 'التحويل البنكي: بنك الراجحي\nSA03 8000 0000 6080 1016 7519' : 'مدة التنفيذ ٤ أسابيع من تاريخ الدفعة الأولى (٥٠٪)', '#4B5563', { fontFamily: 'Tajawal', lineHeight: 1.7 }),
      rect(0, 1654, 1240, 100, main),
      T(1130, 1684, 1000, 30, 'استوديو بيان · hello@bayan.example · ٠٥٠ ١٢٣ ٤٥٦٧', '#D9E2F3', { fontFamily: 'Tajawal' }),
    )
    return {
      name: isInv ? 'أعمال · فاتورة' : 'أعمال · عرض سعر',
      category: 'document',
      width: 1240,
      height: 1754,
      accent: main,
      pages: [{ id: 'p1', background: bgSolid('#FFFFFF'), elements: els }],
    }
  }

export const COLLECTION_AR: TemplateDef[] = [
  // ═══ رمضان كريم ═══════════════════════════════════════════
  // 1 ── منشور رمضان · ليل وذهب
  {
    slug: 'ar-ramadan-post',
    name: 'رمضان كريم · منشور',
    category: 'social',
    width: 1080,
    height: 1080,
    accent: '#E0B65A',
    badge: 'new',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#0B1B3A', '#16295A', 160),
        elements: [
          ...crescent(110, 110, 260, '#E0B65A', '#101F45'),
          star(400, 150, 44, '#F6D98B'),
          star(470, 290, 26, '#F6D98B'),
          star(330, 60, 22, '#E0B65A'),
          star(560, 100, 30, '#E0B65A'),
          rect(0, 0, 1080, 14, '#E0B65A'),
          T(990, 470, 900, 190, 'رمضان كريم', '#F6D98B', { fontFamily: 'Reem Kufi', bold: true, lineHeight: 1.2 }),
          rule(570, 690, 420, '#E0B65A', 4),
          T(990, 725, 900, 62, 'كل عام وأنتم بخير', '#FFF4D6', { fontFamily: 'Tajawal', bold: true }),
          T(990, 815, 900, 40, 'تقبّل الله صيامكم وقيامكم وصالح أعمالكم', '#C9D3EE', { fontFamily: 'Tajawal' }),
          T(990, 960, 900, 34, 'مؤسسة النور للتجارة العامة', '#E0B65A', { fontFamily: 'Almarai', bold: true }),
          ...diamondBand(990, 925, 14, 18, 14, ['#E0B65A', '#F6D98B']),
        ],
      },
    ],
  },

  // 2 ── ستوري رمضان · فانوس
  {
    slug: 'ar-ramadan-story',
    name: 'رمضان كريم · ستوري',
    category: 'social',
    width: 1080,
    height: 1920,
    accent: '#D9A441',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#2B0F3F', '#0E1B3D', 170),
        elements: [
          circ(-200, 1300, 900, '#D9A441', { opacity: 0.1 }),
          circ(600, -250, 760, '#7C3AED', { opacity: 0.18 }),
          // fanous: cap, body, base from shapes
          rect(538, 150, 4, 230, '#D9A441'),
          sh('triangle', { x: 450, y: 370, width: 180, height: 100, fill: '#D9A441' }),
          rrect(430, 470, 220, 360, '#F6D98B', 70, { opacity: 0.95 }),
          rrect(470, 510, 140, 280, '#E8913A', 50, { opacity: 0.9 }),
          rect(410, 830, 260, 40, '#D9A441'),
          sh('triangle', { x: 450, y: 870, width: 180, height: 90, fill: '#D9A441', rotation: 180 }),
          star(180, 340, 40, '#F6D98B'),
          star(860, 520, 30, '#F6D98B'),
          star(240, 700, 22, '#D9A441'),
          T(990, 1100, 900, 170, 'رمضان', '#F6D98B', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          T(990, 1290, 900, 150, 'كريم', '#FFFFFF', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          rule(690, 1470, 300, '#D9A441', 5),
          T(990, 1510, 900, 48, 'شهر الخير والبركة والتراحم', '#E5DDF5', { fontFamily: 'Tajawal', bold: true }),
          T(990, 1640, 900, 36, 'مع تمنياتنا لكم بصيام مقبول\nوإفطار شهي', '#B8B2D6', { fontFamily: 'Tajawal' }),
        ],
      },
    ],
  },

  // 3 ── إمساكية رمضان · A4
  (() => {
    const rows = (x0: number, d0: number) => {
      const els: AnyElement[] = []
      for (let i = 0; i < 15; i++) {
        const day = d0 + i
        const imsak = 5 * 60 + 14 - Math.floor(day / 2)
        const mag = 17 * 60 + 8 + Math.floor(day / 2)
        const fmt = (m: number) => ind(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`)
        const y = 596 + i * 66
        if (i % 2 === 0) els.push(rect(x0, y - 8, 520, 62, '#F3EAD3'))
        els.push(T(x0 + 515, y, 120, 30, ind(String(day)), '#0F4C45', { fontFamily: 'Almarai', bold: true }))
        els.push(T(x0 + 360, y, 160, 30, fmt(imsak), '#1F2937', { fontFamily: 'Almarai' }))
        els.push(T(x0 + 175, y, 160, 30, fmt(mag), '#1F2937', { fontFamily: 'Almarai' }))
      }
      return els
    }
    const head = (x0: number) => [
      rrect(x0, 520, 520, 60, '#0F4C45', 10),
      T(x0 + 515, 530, 120, 30, 'اليوم', '#F6D98B', { fontFamily: 'Almarai', bold: true }),
      T(x0 + 360, 530, 160, 30, 'الإمساك', '#F6D98B', { fontFamily: 'Almarai', bold: true }),
      T(x0 + 175, 530, 160, 30, 'المغرب', '#F6D98B', { fontFamily: 'Almarai', bold: true }),
    ]
    return {
      slug: 'ar-ramadan-imsakiya',
      name: 'رمضان كريم · إمساكية',
      category: 'print',
      width: 1240,
      height: 1754,
      accent: '#0F4C45',
      pages: [
        {
          id: 'p1',
          background: bgSolid('#FFFBF0'),
          elements: [
            rect(0, 0, 1240, 400, '#0F4C45'),
            ...crescent(90, 70, 200, '#E0B65A', '#13564E'),
            star(330, 80, 36, '#F6D98B'),
            star(360, 240, 24, '#F6D98B'),
            T(1150, 80, 760, 130, 'إمساكية رمضان', '#F6D98B', { fontFamily: 'Reem Kufi', bold: true, lineHeight: 1.2 }),
            T(1150, 230, 760, 56, ind('١٤٤٨ هـ  ·  2027 م'), '#FFFBF0', { fontFamily: 'Tajawal', bold: true }),
            T(1150, 305, 760, 36, 'بحسب توقيت مدينة القدس', '#BFD8D2', { fontFamily: 'Tajawal' }),
            ...diamondBand(1150, 440, 28, 18, 12, ['#E0B65A', '#0F4C45']),
            ...head(630),
            ...head(70),
            ...rows(630, 1),
            ...rows(70, 16),
            rect(0, 1654, 1240, 100, '#0F4C45'),
            T(1150, 1684, 1000, 34, 'مسجد الرحمة  ·  رمضان كريم وكل عام وأنتم بخير', '#F6D98B', { fontFamily: 'Almarai', bold: true }),
          ],
        },
      ],
    } satisfies TemplateDef
  })(),

  // 4 ── رمضان · دعوة إفطار جماعي
  {
    slug: 'ar-ramadan-iftar-invite',
    name: 'رمضان كريم · دعوة إفطار',
    category: 'social',
    width: 1080,
    height: 1350,
    accent: '#C8892B',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FFF6E0'),
        elements: [
          rect(0, 0, 1080, 520, '#14304F'),
          circ(-120, 330, 520, '#FFF6E0'),
          circ(680, 330, 520, '#FFF6E0'),
          rect(0, 450, 1080, 900, '#FFF6E0'),
          ...crescent(120, 90, 190, '#F2C46B', '#14304F'),
          star(350, 110, 30, '#F2C46B'),
          T(990, 120, 620, 78, 'دعوة إفطار جماعي', '#F2C46B', { fontFamily: 'El Messiri', bold: true }),
          T(990, 225, 620, 38, 'يسعدنا حضوركم مائدتنا الرمضانية', '#DDE6F2', { fontFamily: 'Tajawal' }),
          T(990, 580, 900, 56, 'برعاية جمعية الإحسان الخيرية', '#14304F', { fontFamily: 'Almarai', bold: true }),
          rule(690, 665, 300, '#C8892B', 4),
          T(990, 705, 900, 44, 'الجمعة ٥ رمضان ١٤٤٨ هـ', '#3B2F1B', { fontFamily: 'Tajawal', bold: true }),
          T(990, 770, 900, 44, 'عند أذان المغرب · الساعة ٥:٢٥ مساءً', '#3B2F1B', { fontFamily: 'Tajawal' }),
          T(990, 835, 900, 44, 'قاعة الأمل · شارع الجامعة · نابلس', '#3B2F1B', { fontFamily: 'Tajawal' }),
          rrect(90, 1010, 900, 150, '#14304F', 28),
          T(940, 1040, 800, 36, 'للحجز والاستفسار', '#F2C46B', { fontFamily: 'Almarai', bold: true }),
          T(940, 1090, 800, 44, '٠٥٩٩ ١٢٣ ٤٥٦', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
          ...diamondBand(990, 1260, 16, 20, 14, ['#C8892B', '#14304F']),
        ],
      },
    ],
  },

  // ═══ عيد الفطر / عيد الأضحى ═══════════════════════════════
  // 5 ── تهنئة عيد الفطر · منشور
  {
    slug: 'ar-eid-fitr-post',
    name: 'عيد الفطر · منشور تهنئة',
    category: 'social',
    width: 1080,
    height: 1080,
    accent: '#F4B63C',
    badge: 'new',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#0B6B57', '#0A4A52', 150),
        elements: [
          circ(640, -180, 640, '#F4B63C', { opacity: 0.14 }),
          circ(-160, 700, 560, '#FFFFFF', { opacity: 0.06 }),
          star(120, 130, 70, '#F4B63C', 8, { innerRatio: 0.6 }),
          star(260, 230, 36, '#FFE6A6', 8, { innerRatio: 0.6 }),
          star(90, 330, 26, '#FFE6A6', 8, { innerRatio: 0.6 }),
          T(990, 330, 900, 100, 'تقبّل الله منا ومنكم', '#FFE6A6', { fontFamily: 'Tajawal', bold: true }),
          T(990, 440, 900, 220, 'عيد فطر مبارك', '#FFFFFF', { fontFamily: 'Lalezar', lineHeight: 1.15 }),
          rule(640, 700, 350, '#F4B63C', 5),
          T(990, 740, 900, 44, 'أعاده الله علينا وعليكم بالخير واليمن والبركات', '#CFEDE4', { fontFamily: 'Tajawal' }),
          rrect(90, 900, 900, 90, '#F4B63C', 45),
          T(960, 920, 860, 38, 'عائلة أبو سليم تهنئكم بالعيد', '#0A3A40', { fontFamily: 'Almarai', bold: true }),
          ...diamondBand(990, 1035, 17, 14, 12, ['#F4B63C', '#FFE6A6']),
        ],
      },
    ],
  },

  // 6 ── تهنئة عيد الفطر · ستوري
  {
    slug: 'ar-eid-fitr-story',
    name: 'عيد الفطر · ستوري',
    category: 'social',
    width: 1080,
    height: 1920,
    accent: '#FF9F43',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#13547A', '#0B2A4A', 175),
        elements: [
          circ(180, 160, 720, '#FF9F43', { opacity: 0.18 }),
          circ(300, 280, 480, '#FFC27A', { opacity: 0.25 }),
          st('🌙', { x: 390, y: 380, width: 300, height: 300, fontSize: 230 }),
          star(180, 250, 34, '#FFE6A6'),
          star(850, 330, 28, '#FFE6A6'),
          star(800, 760, 20, '#FFC27A'),
          T(990, 940, 900, 210, 'كل عام', '#FFC27A', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          T(990, 1130, 900, 210, 'وأنتم بخير', '#FFFFFF', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          rule(590, 1370, 400, '#FF9F43', 5),
          T(990, 1410, 900, 56, 'عيد فطر سعيد', '#FFE6A6', { fontFamily: 'Tajawal', bold: true }),
          T(990, 1500, 900, 38, 'نتمنى لكم أياماً مليئة بالفرح والمحبة\nوالقلوب المطمئنة', '#C5D9EB', { fontFamily: 'Tajawal' }),
          T(990, 1740, 900, 34, 'مخبز الشام · طولكرم', '#FFC27A', { fontFamily: 'Almarai', bold: true }),
        ],
      },
    ],
  },

  // 7 ── بطاقة معايدة عيد · print
  {
    slug: 'ar-eid-greeting-card',
    name: 'عيد مبارك · بطاقة معايدة',
    category: 'print',
    width: 1480,
    height: 1050,
    accent: '#B8862B',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FBF4E4'),
        elements: [
          sh('rect', { x: 40, y: 40, width: 1400, height: 970, fill: 'transparent', stroke: '#B8862B', strokeWidth: 4, cornerRadius: 0 }),
          sh('rect', { x: 62, y: 62, width: 1356, height: 926, fill: 'transparent', stroke: '#B8862B', strokeWidth: 1.5, cornerRadius: 0 }),
          ...khatam(240, 240, 130, '#1F6F5C'),
          ...khatam(1240, 810, 130, '#1F6F5C'),
          ...khatam(240, 810, 70, '#B8862B'),
          ...khatam(1240, 240, 70, '#B8862B'),
          T(1260, 200, 1000, 130, 'عيد مبارك سعيد', '#1F6F5C', { fontFamily: 'Aref Ruqaa', bold: true, lineHeight: 1.3 }),
          rule(780, 360, 360, '#B8862B', 3),
          T(1180, 400, 880, 50, 'إلى أحبّتي وأهلي وأصدقائي', '#3B3A33', { fontFamily: 'Noto Naskh Arabic', bold: true }),
          T(1180, 480, 880, 44, 'كل عام وأنتم إلى الله أقرب، وبالصحة والسعادة أوفر حظاً.\nأعاده الله علينا وعليكم أعواماً عديدة وأزمنة مديدة،\nوجمع شملنا بكل خير.', '#4A4838', { fontFamily: 'Noto Naskh Arabic', lineHeight: 1.8 }),
          T(1180, 800, 880, 42, 'مع خالص المحبة', '#B8862B', { fontFamily: 'Aref Ruqaa' }),
          T(1180, 860, 880, 48, 'محمد وعائلته', '#1F6F5C', { fontFamily: 'Aref Ruqaa', bold: true }),
        ],
      },
    ],
  },

  // 8 ── عيد الأضحى · منشور
  {
    slug: 'ar-eid-adha-post',
    name: 'عيد الأضحى · منشور تهنئة',
    category: 'social',
    width: 1080,
    height: 1080,
    accent: '#C65D2E',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FFF1DC'),
        elements: [
          rect(0, 0, 1080, 560, '#7A2E14'),
          circ(640, 120, 520, '#C65D2E', { opacity: 0.55 }),
          circ(720, 200, 360, '#E8894A', { opacity: 0.6 }),
          st('🕋', { x: 90, y: 110, width: 260, height: 260, fontSize: 200 }),
          st('🐑', { x: 730, y: 230, width: 240, height: 240, fontSize: 170 }),
          T(990, 60, 480, 40, 'ذو الحجة ١٤٤٨', '#F9D8B1', { fontFamily: 'Almarai', bold: true }),
          T(990, 600, 900, 160, 'عيد أضحى مبارك', '#7A2E14', { fontFamily: 'Lalezar', lineHeight: 1.2 }),
          rule(640, 800, 350, '#C65D2E', 5),
          T(990, 830, 900, 46, 'تقبّل الله طاعاتكم وكل عام وأنتم بخير', '#5A3A28', { fontFamily: 'Tajawal', bold: true }),
          T(990, 900, 900, 38, 'أعاده الله علينا وعليكم باليمن والبركات', '#8A6A55', { fontFamily: 'Tajawal' }),
          T(990, 990, 900, 32, 'بلدية بيت لحم', '#C65D2E', { fontFamily: 'Almarai', bold: true }),
        ],
      },
    ],
  },

  // ═══ مناسبات عائلية ═══════════════════════════════════════
  // 9 ── دعوة زفاف
  {
    slug: 'ar-wedding-invite',
    name: 'مناسبات عائلية · دعوة زفاف',
    category: 'print',
    width: 1240,
    height: 1754,
    accent: '#B08D57',
    badge: 'premium',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FBF7F0'),
        elements: [
          sh('rect', { x: 60, y: 60, width: 1120, height: 1634, fill: 'transparent', stroke: '#B08D57', strokeWidth: 5, cornerRadius: 0 }),
          sh('rect', { x: 90, y: 90, width: 1060, height: 1574, fill: 'transparent', stroke: '#B08D57', strokeWidth: 1.5, cornerRadius: 0 }),
          ...khatam(620, 250, 120, '#B08D57'),
          ...khatam(620, 250, 56, '#FBF7F0'),
          T(1050, 400, 860, 52, 'بسم الله الرحمن الرحيم', '#8C6A33', { fontFamily: 'Noto Naskh Arabic', bold: true }),
          T(1050, 490, 860, 44, 'ومن آياته أن خلق لكم من أنفسكم أزواجاً\nلتسكنوا إليها وجعل بينكم مودة ورحمة', '#5C5648', { fontFamily: 'Amiri', lineHeight: 1.9 }),
          T(1050, 680, 860, 40, 'يتشرف السيد أبو أحمد وآل الحسيني\nبدعوتكم لحضور حفل زفاف ابنهما', '#5C5648', { fontFamily: 'Noto Naskh Arabic', lineHeight: 1.9 }),
          T(1050, 860, 860, 130, 'أحمد', '#8C6A33', { fontFamily: 'Aref Ruqaa', bold: true, lineHeight: 1.2 }),
          T(1050, 1000, 860, 70, 'و', '#B08D57', { fontFamily: 'Aref Ruqaa' }),
          T(1050, 1070, 860, 130, 'ليلى', '#8C6A33', { fontFamily: 'Aref Ruqaa', bold: true, lineHeight: 1.2 }),
          rule(420, 1260, 400, '#B08D57', 3),
          T(1050, 1300, 860, 46, 'الخميس ١٤ آب ٢٠٢٧ · الساعة ٧:٣٠ مساءً', '#3B352A', { fontFamily: 'Tajawal', bold: true }),
          T(1050, 1380, 860, 42, 'قاعة الياسمين · طريق الشام · رام الله', '#3B352A', { fontFamily: 'Tajawal' }),
          T(1050, 1500, 860, 36, 'العشاء بعد الحفل · حضوركم يشرّفنا', '#8C6A33', { fontFamily: 'Noto Naskh Arabic' }),
          ...diamondBand(1050, 1600, 16, 18, 14, ['#B08D57', '#D9C29B']),
        ],
      },
    ],
  },

  // 10 ── مولود جديد
  {
    slug: 'ar-newborn-post',
    name: 'مناسبات عائلية · مولود جديد',
    category: 'social',
    width: 1080,
    height: 1080,
    accent: '#7FB5D9',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#EAF4FB', '#FDF1E6', 160),
        elements: [
          circ(-120, -120, 460, '#BFDDF0', { opacity: 0.7 }),
          circ(780, 760, 480, '#FAD4B5', { opacity: 0.7 }),
          circ(160, 180, 150, '#FFFFFF', { opacity: 0.8 }),
          circ(840, 140, 90, '#FFFFFF', { opacity: 0.8 }),
          st('🍼', { x: 100, y: 120, width: 190, height: 190, fontSize: 130 }),
          st('⭐', { x: 790, y: 90, width: 150, height: 150, fontSize: 90 }),
          T(990, 330, 900, 60, 'بسم الله ما شاء الله', '#5B8FB3', { fontFamily: 'Noto Naskh Arabic', bold: true }),
          T(990, 410, 900, 120, 'وصل الأمير الصغير', '#2D4A5E', { fontFamily: 'Marhey', bold: true, lineHeight: 1.3 }),
          T(990, 540, 900, 190, 'يوسف', '#E58A52', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          rrect(90, 790, 900, 150, '#FFFFFF', 30, { opacity: 0.9 }),
          T(940, 810, 400, 36, 'تاريخ الميلاد', '#7C93A3', { fontFamily: 'Almarai' }),
          T(940, 855, 400, 44, ind('12 أيار 2027'), '#2D4A5E', { fontFamily: 'Almarai', bold: true }),
          T(500, 810, 360, 36, 'الوزن', '#7C93A3', { fontFamily: 'Almarai' }),
          T(500, 855, 360, 44, ind('3.4') + ' كغم', '#2D4A5E', { fontFamily: 'Almarai', bold: true }),
          T(990, 985, 900, 34, 'الحمد لله على سلامة الأم والمولود · عائلة الخطيب', '#7C93A3', { fontFamily: 'Tajawal' }),
        ],
      },
    ],
  },

  // 11 ── تخرج · منشور
  {
    slug: 'ar-graduation-post',
    name: 'مناسبات عائلية · مبروك التخرج',
    category: 'social',
    width: 1080,
    height: 1350,
    accent: '#D4A537',
    badge: 'premium',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#10264A', '#0A1730', 165),
        elements: [
          rect(0, 0, 1080, 16, '#D4A537'),
          circ(620, 90, 520, '#D4A537', { opacity: 0.12 }),
          st('🎓', { x: 90, y: 120, width: 300, height: 300, fontSize: 230 }),
          star(480, 160, 34, '#F0CF7A'),
          star(560, 300, 22, '#F0CF7A'),
          star(430, 330, 18, '#D4A537'),
          T(990, 470, 900, 170, 'مبروك التخرج', '#F0CF7A', { fontFamily: 'Reem Kufi', bold: true, lineHeight: 1.2 }),
          rule(690, 670, 300, '#D4A537', 4),
          T(990, 710, 900, 70, 'المهندسة سارة العلي', '#FFFFFF', { fontFamily: 'El Messiri', bold: true }),
          T(990, 805, 900, 42, 'بكالوريوس هندسة الحاسوب بتقدير امتياز', '#C7D2E8', { fontFamily: 'Tajawal' }),
          T(990, 860, 900, 42, 'جامعة النجاح الوطنية · دفعة ٢٠٢٧', '#C7D2E8', { fontFamily: 'Tajawal' }),
          rrect(90, 1010, 900, 190, '#17315F', 28),
          T(940, 1035, 820, 40, '«ما كان لله دام واتصل، وما كان لغير الله انقطع وانفصل»', '#F0CF7A', { fontFamily: 'Amiri', bold: true }),
          T(940, 1135, 820, 36, 'بفخر: أسرتك الصغيرة والكبيرة', '#9FB0D0', { fontFamily: 'Almarai' }),
        ],
      },
    ],
  },

  // 12 ── تخرج · ستوري
  {
    slug: 'ar-graduation-story',
    name: 'مناسبات عائلية · تخرج ستوري',
    category: 'social',
    width: 1080,
    height: 1920,
    accent: '#C9302C',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FFF8EC'),
        elements: [
          rect(0, 0, 1080, 760, '#C9302C'),
          sh('triangle', { x: 0, y: 700, width: 1080, height: 140, fill: '#C9302C', rotation: 180 }),
          st('🎓', { x: 330, y: 220, width: 420, height: 420, fontSize: 330 }),
          T(990, 120, 900, 52, 'دفعة ٢٠٢٧', '#FFD9A8', { fontFamily: 'Almarai', bold: true }),
          T(990, 940, 900, 190, 'تخرّجتُ!', '#C9302C', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          T(990, 1140, 900, 64, 'وهذه بداية الحكاية', '#3A2A1E', { fontFamily: 'Marhey', bold: true }),
          rule(690, 1260, 300, '#C9302C', 5),
          T(990, 1300, 900, 44, 'شكراً لأهلي وأساتذتي وأصدقائي\nعلى كل لحظة دعم', '#6B5646', { fontFamily: 'Tajawal' }),
          T(990, 1520, 900, 40, 'ليث منصور · كلية الطب البشري', '#C9302C', { fontFamily: 'Almarai', bold: true }),
        ],
      },
    ],
  },

  // ═══ تعزية ونعي ═══════════════════════════════════════════
  // 13 ── إعلان وفاة · بطاقة
  {
    slug: 'ar-condolence-notice',
    name: 'تعزية ونعي · إعلان وفاة',
    category: 'print',
    width: 1240,
    height: 1754,
    accent: '#8E8E8E',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#16181B'),
        elements: [
          sh('rect', { x: 70, y: 70, width: 1100, height: 1614, fill: 'transparent', stroke: '#6B6F76', strokeWidth: 2, cornerRadius: 0 }),
          rule(520, 210, 200, '#8E8E8E', 2),
          T(1030, 260, 820, 46, 'بسم الله الرحمن الرحيم', '#BFC3C9', { fontFamily: 'Noto Naskh Arabic', bold: true }),
          T(1030, 340, 820, 52, '﴿ يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ ارْجِعِي إِلَىٰ رَبِّكِ رَاضِيَةً مَّرْضِيَّةً ﴾', '#E6E8EB', { fontFamily: 'Amiri', lineHeight: 1.9 }),
          T(1030, 600, 820, 60, 'إنّا لله وإنّا إليه راجعون', '#FFFFFF', { fontFamily: 'Noto Naskh Arabic', bold: true }),
          T(1030, 720, 820, 44, 'ببالغ الحزن والأسى ينعى آل الخطيب\nإلى الأهل والأحبة والأصدقاء', '#BFC3C9', { fontFamily: 'Noto Naskh Arabic', lineHeight: 1.9 }),
          T(1030, 900, 820, 110, 'الحاج أحمد محمود الخطيب', '#FFFFFF', { fontFamily: 'Aref Ruqaa', bold: true, lineHeight: 1.4 }),
          T(1030, 1060, 820, 40, 'أبو خالد · المولود عام ١٩٤٨', '#9A9FA6', { fontFamily: 'Noto Naskh Arabic' }),
          T(1030, 1130, 820, 44, 'الذي انتقل إلى رحمة الله تعالى يوم الاثنين ٢٣ تشرين الثاني ٢٠٢٦', '#BFC3C9', { fontFamily: 'Noto Naskh Arabic', lineHeight: 1.8 }),
          rule(520, 1330, 200, '#8E8E8E', 2),
          T(1030, 1380, 820, 40, 'تُشيَّع الجنازة بعد صلاة الظهر من مسجد عمر بن الخطاب\nثم الدفن في مقبرة البلدة', '#E6E8EB', { fontFamily: 'Noto Naskh Arabic', lineHeight: 1.8 }),
          T(1030, 1520, 820, 36, 'وتُقبل التعازي في ديوان العائلة لمدة ثلاثة أيام', '#9A9FA6', { fontFamily: 'Noto Naskh Arabic' }),
          T(1030, 1590, 820, 30, 'تغمّده الله بواسع رحمته وأسكنه فسيح جناته', '#BFC3C9', { fontFamily: 'Noto Naskh Arabic', bold: true }),
        ],
      },
    ],
  },

  // 14 ── شكر على التعزية · منشور
  {
    slug: 'ar-condolence-post',
    name: 'تعزية ونعي · منشور رحمة ودعاء',
    category: 'social',
    width: 1080,
    height: 1080,
    accent: '#C8B58B',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#1D2024', '#0F1114', 170),
        elements: [
          circ(380, 120, 320, '#FFFFFF', { opacity: 0.04 }),
          rule(440, 150, 200, '#C8B58B', 2),
          T(990, 230, 900, 48, 'إنّا لله وإنّا إليه راجعون', '#C8B58B', { fontFamily: 'Noto Naskh Arabic', bold: true }),
          T(990, 360, 900, 150, 'رحمك الله', '#FFFFFF', { fontFamily: 'Aref Ruqaa', bold: true, lineHeight: 1.3 }),
          T(990, 540, 900, 70, 'أبا خالد', '#E8E3D6', { fontFamily: 'Aref Ruqaa', bold: true }),
          T(990, 650, 900, 42, 'اللهم اغفر له وارحمه وعافه واعفُ عنه،\nوأكرم نُزُله ووسّع مُدخله', '#B8B8B8', { fontFamily: 'Noto Naskh Arabic', lineHeight: 1.9 }),
          rule(440, 880, 200, '#C8B58B', 2),
          T(990, 920, 900, 34, 'آل الخطيب · تقبّل الله منكم العزاء', '#8F8F8F', { fontFamily: 'Noto Naskh Arabic' }),
        ],
      },
    ],
  },

  // 15 ── تعزية · ستوري
  {
    slug: 'ar-condolence-story',
    name: 'تعزية ونعي · ستوري',
    category: 'social',
    width: 1080,
    height: 1920,
    accent: '#A8B0B8',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#2A2F36', '#13161A', 175),
        elements: [
          circ(180, 220, 720, '#FFFFFF', { opacity: 0.03 }),
          rule(440, 260, 200, '#A8B0B8', 2),
          T(990, 340, 900, 52, 'بسم الله الرحمن الرحيم', '#C5CBD2', { fontFamily: 'Noto Naskh Arabic', bold: true }),
          T(990, 600, 900, 130, 'عظّم الله أجركم', '#FFFFFF', { fontFamily: 'Aref Ruqaa', bold: true, lineHeight: 1.4 }),
          T(990, 780, 900, 130, 'وأحسن عزاءكم', '#FFFFFF', { fontFamily: 'Aref Ruqaa', bold: true, lineHeight: 1.4 }),
          T(990, 980, 900, 130, 'وغفر لميّتكم', '#C5CBD2', { fontFamily: 'Aref Ruqaa', bold: true, lineHeight: 1.4 }),
          rule(640, 1220, 350, '#A8B0B8', 2),
          T(990, 1280, 900, 44, 'نتقدّم بخالص العزاء والمواساة\nإلى عائلة الفقيد الغالي', '#9AA3AC', { fontFamily: 'Noto Naskh Arabic', lineHeight: 1.9 }),
          T(990, 1640, 900, 34, 'إدارة وموظفو شركة الأفق للمقاولات', '#7C858E', { fontFamily: 'Noto Naskh Arabic' }),
        ],
      },
    ],
  },

  // ═══ تراث فلسطيني ═════════════════════════════════════════
  // 16 ── تطريز · نمط من الأشكال
  (() => {
    const reds = ['#B3261E', '#B3261E', '#1E1E1E', '#B3261E', '#2F6B3A']
    const out: AnyElement[] = []
    // top + bottom bands (two rows each, offset)
    for (const cy of [70, 104, 976, 1010]) {
      const off = cy === 104 || cy === 1010 ? 18 : 0
      for (let i = 0; i < 28; i++) out.push(dia(1040 - off - i * 36, cy, 24, reds[i % reds.length]))
    }
    return {
      slug: 'ar-heritage-tatreez-post',
      name: 'تراث فلسطيني · نمط تطريز',
      category: 'social',
      width: 1080,
      height: 1080,
      accent: '#B3261E',
      badge: 'premium',
      pages: [
        {
          id: 'p1',
          background: bgSolid('#F7EFE0'),
          elements: [
            ...out,
            // central khatam medallion
            circ(290, 190, 500, '#EFE2C8'),
            ...khatam(540, 440, 330, '#B3261E'),
            ...khatam(540, 440, 220, '#F7EFE0'),
            ...khatam(540, 440, 150, '#1E1E1E'),
            ...khatam(540, 440, 84, '#2F6B3A'),
            circ(521, 421, 38, '#F7EFE0'),
            ...[0, 1, 2, 3].flatMap((i) => [
              dia(540 + (i % 2 ? 250 : -250), 440 + (i < 2 ? -250 : 250), 34, '#1E1E1E'),
            ]),
            T(990, 740, 900, 120, 'التطريز الفلسطيني', '#8E1B15', { fontFamily: 'El Messiri', bold: true, lineHeight: 1.3 }),
            T(990, 860, 900, 44, 'حكاية تُخاط بالخيط الأحمر، غرزةً غرزة', '#3A2F26', { fontFamily: 'Noto Naskh Arabic', bold: true }),
            T(990, 920, 900, 34, 'جمعية نسيج للتراث · رام الله', '#8A7B68', { fontFamily: 'Almarai' }),
          ],
        },
      ],
    } satisfies TemplateDef
  })(),

  // 17 ── زيتون · منشور
  (() => {
    // olive branch: leaves along a diagonal stem
    const leaves: AnyElement[] = []
    for (let i = 0; i < 7; i++) {
      const x = 130 + i * 118
      const y = 330 - i * 28
      leaves.push(sh('ellipse', { x, y: y - 70, width: 130, height: 44, fill: '#6F8F3A', rotation: -35 }))
      leaves.push(sh('ellipse', { x: x + 10, y: y + 24, width: 130, height: 44, fill: '#4F6B2A', rotation: 35 }))
    }
    return {
      slug: 'ar-heritage-olive-post',
      name: 'تراث فلسطيني · الزيتون',
      category: 'social',
      width: 1080,
      height: 1350,
      accent: '#6F8F3A',
      pages: [
        {
          id: 'p1',
          background: bgSolid('#F4EFE0'),
          elements: [
            rect(0, 0, 1080, 560, '#2F3B1F'),
            sh('ellipse', { x: 90, y: 330, width: 900, height: 22, fill: '#8A6A3F', rotation: -12 }),
            ...leaves,
            circ(300, 420, 56, '#1E1E1E'),
            circ(560, 340, 56, '#1E1E1E'),
            circ(820, 270, 56, '#3C2A18'),
            T(990, 620, 900, 150, 'الزيتون', '#2F3B1F', { fontFamily: 'Lalezar', lineHeight: 1.2 }),
            T(990, 780, 900, 76, 'شجرة الصمود والعطاء', '#6F8F3A', { fontFamily: 'El Messiri', bold: true }),
            rule(690, 890, 300, '#B3261E', 5),
            T(990, 930, 900, 44, 'جذورها في الأرض أعمق من الزمن،\nوثمرها خيرٌ يتوارثه الأبناء عن الأجداد', '#4A4636', { fontFamily: 'Noto Naskh Arabic', lineHeight: 1.9 }),
            rrect(90, 1170, 520, 90, '#2F3B1F', 45),
            T(570, 1190, 440, 38, 'موسم القطاف · تشرين', '#F4EFE0', { fontFamily: 'Almarai', bold: true }),
          ],
        },
      ],
    } satisfies TemplateDef
  })(),

  // 18 ── يوم الأرض · بوستر
  {
    slug: 'ar-heritage-land-day-poster',
    name: 'تراث فلسطيني · يوم الأرض بوستر',
    category: 'print',
    width: 1240,
    height: 1754,
    accent: '#B3261E',
    badge: 'premium',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#F8F5EE'),
        elements: [
          rect(0, 0, 1240, 330, '#141414'),
          rect(0, 330, 1240, 120, '#FFFFFF'),
          rect(0, 450, 1240, 330, '#2F6B3A'),
          sh('triangle', { x: -90, y: 80, width: 680, height: 680, fill: '#B3261E', rotation: 90 }),
          T(1150, 120, 600, 56, 'الثلاثون من آذار', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
          T(1150, 840, 1000, 330, 'يوم الأرض', '#141414', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          rule(560, 1190, 590, '#B3261E', 8),
          T(1150, 1230, 1000, 76, 'الأرض هوية، والزيتون جذور', '#2F6B3A', { fontFamily: 'El Messiri', bold: true }),
          T(1150, 1340, 900, 44, 'في ذكرى هبّة يوم الأرض الخالد عام ١٩٧٦\nنجدّد العهد: باقون في أرضنا، حافظون لها', '#3A3A3A', { fontFamily: 'Noto Naskh Arabic', lineHeight: 1.9 }),
          ...diamondBand(1150, 1580, 26, 20, 14, ['#B3261E', '#141414', '#2F6B3A']),
          T(1150, 1640, 1000, 34, 'لجنة الدفاع عن الأرض · فعالية مركزية الساعة ١١ صباحاً', '#6B6B6B', { fontFamily: 'Tajawal' }),
        ],
      },
    ],
  },

  // ═══ سوشال ════════════════════════════════════════════════
  // 19 ── اقتباس
  {
    slug: 'ar-social-quote',
    name: 'سوشال · اقتباس',
    category: 'social',
    width: 1080,
    height: 1080,
    accent: '#7C5CFF',
    badge: 'new',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#1B1440', '#3A2A8C', 145),
        elements: [
          circ(-140, 700, 520, '#7C5CFF', { opacity: 0.25 }),
          circ(760, -120, 420, '#FF7AC6', { opacity: 0.16 }),
          T(990, 40, 300, 300, '”', '#FF7AC6', { fontFamily: 'Reem Kufi', lineHeight: 1 }),
          T(990, 360, 860, 96, 'الطريق الطويل يبدأ', '#FFFFFF', { fontFamily: 'Noto Kufi Arabic', bold: true, lineHeight: 1.5 }),
          T(990, 480, 860, 96, 'بخطوة صغيرة، لكنها', '#FFFFFF', { fontFamily: 'Noto Kufi Arabic', bold: true, lineHeight: 1.5 }),
          T(990, 600, 860, 96, 'ثابتة وصادقة.', '#FF7AC6', { fontFamily: 'Noto Kufi Arabic', bold: true, lineHeight: 1.5 }),
          rule(790, 790, 200, '#8E7CFF', 4),
          T(990, 830, 800, 44, 'د. ليلى منصور', '#E6E0FF', { fontFamily: 'Almarai', bold: true }),
          T(990, 885, 800, 34, 'خبيرة تطوير الذات', '#A99BE8', { fontFamily: 'Almarai' }),
        ],
      },
    ],
  },

  // 20 ── إعلان خصم
  {
    slug: 'ar-social-sale',
    name: 'سوشال · إعلان خصم',
    category: 'social',
    width: 1080,
    height: 1080,
    accent: '#FF3D5A',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FFE9D6'),
        elements: [
          circ(520, -140, 760, '#FF3D5A'),
          circ(80, 780, 300, '#FFB020', { opacity: 0.8 }),
          star(120, 120, 120, '#FFB020', 12, { innerRatio: 0.8 }),
          T(990, 90, 440, 60, 'عرض نهاية الأسبوع', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
          T(990, 230, 760, 270, 'خصم', '#FFFFFF', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          T(990, 470, 760, 260, '٣٠٪', '#FFE9D6', { fontFamily: 'Lalezar', lineHeight: 1.1, fontSize: 260 }),
          T(990, 760, 900, 66, 'على جميع المنتجات', '#2B1B17', { fontFamily: 'Tajawal', bold: true }),
          T(990, 840, 900, 38, 'استخدم كود الخصم: ZAHRA30  ·  حتى ٣٠ نوفمبر', '#6B4A3C', { fontFamily: 'Tajawal' }),
          rrect(90, 930, 420, 90, '#2B1B17', 45),
          T(480, 950, 360, 40, 'تسوّق الآن', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
          T(990, 945, 440, 36, 'متجر الزهرة', '#FF3D5A', { fontFamily: 'Almarai', bold: true }),
        ],
      },
    ],
  },

  // 21 ── منشور تفاعلي · استطلاع
  {
    slug: 'ar-social-poll',
    name: 'سوشال · استطلاع تفاعلي',
    category: 'social',
    width: 1080,
    height: 1350,
    accent: '#12A594',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#F1FAF8'),
        elements: [
          rect(0, 0, 1080, 14, '#12A594'),
          rrect(640, 80, 350, 70, '#12A594', 35),
          T(960, 95, 310, 36, 'سؤال اليوم', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
          T(990, 200, 900, 130, 'قهوة الصباح\nأم شاي بالنعناع؟', '#0E3B36', { fontFamily: 'Noto Kufi Arabic', bold: true, lineHeight: 1.45 }),
          rrect(90, 520, 900, 230, '#FFFFFF', 36, { stroke: '#12A594', strokeWidth: 4 }),
          st('☕', { x: 130, y: 560, width: 150, height: 150, fontSize: 110 }),
          T(940, 585, 600, 70, 'قهوة', '#0E3B36', { fontFamily: 'Tajawal', bold: true }),
          T(940, 665, 600, 36, 'اكتب «أ» في التعليقات', '#5C8A84', { fontFamily: 'Tajawal' }),
          rrect(90, 800, 900, 230, '#FFFFFF', 36, { stroke: '#F2A33A', strokeWidth: 4 }),
          st('🍵', { x: 130, y: 840, width: 150, height: 150, fontSize: 110 }),
          T(940, 865, 600, 70, 'شاي بالنعناع', '#0E3B36', { fontFamily: 'Tajawal', bold: true }),
          T(940, 945, 600, 36, 'اكتب «ب» في التعليقات', '#8A7A5C', { fontFamily: 'Tajawal' }),
          T(990, 1120, 900, 40, 'شاركنا رأيك وشارك المنشور مع صديق ينافسك!', '#0E3B36', { fontFamily: 'Almarai', bold: true }),
          T(990, 1250, 900, 32, 'كافيه الزيتونة', '#12A594', { fontFamily: 'Almarai', bold: true }),
        ],
      },
    ],
  },

  // 22 ── ستوري · اسألني
  {
    slug: 'ar-social-story-ask',
    name: 'سوشال · ستوري اسألني',
    category: 'social',
    width: 1080,
    height: 1920,
    accent: '#FF8A3D',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#FFB347', '#FF5E7E', 165),
        elements: [
          circ(-200, 1280, 700, '#FFFFFF', { opacity: 0.14 }),
          circ(700, -160, 560, '#FFFFFF', { opacity: 0.14 }),
          T(990, 340, 900, 190, 'اسألني', '#FFFFFF', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          T(990, 540, 900, 190, 'أي شيء', '#2B1330', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          T(990, 780, 900, 40, 'سأجيب على أكثر الأسئلة طرافة الليلة', '#FFFFFF', { fontFamily: 'Tajawal', bold: true }),
          rrect(90, 960, 900, 340, '#FFFFFF', 48),
          rrect(130, 1000, 820, 56, '#FFE3D0', 28),
          T(930, 1008, 700, 36, 'اكتب سؤالك هنا…', '#B07A5A', { fontFamily: 'Tajawal' }),
          T(930, 1100, 800, 40, 'اضغط على الملصق وأرسل سؤالك', '#8A5A3E', { fontFamily: 'Tajawal' }),
          st('👇', { x: 440, y: 1380, width: 200, height: 200, fontSize: 150 }),
          T(990, 1740, 900, 34, '@لينا_تحكي', '#FFFFFF', { fontFamily: 'Almarai', bold: true, direction: 'ltr' }),
        ],
      },
    ],
  },

  // ═══ مطاعم ومقاهي ═════════════════════════════════════════
  // 23 ── منيو A4
  (() => {
    type Item = [string, number]
    const section = (r: number, y: number, title: string, items: Item[]) => {
      const out: AnyElement[] = [
        T(r, y, 480, 40, title, '#8A3B12', { fontFamily: 'El Messiri', bold: true }),
        rule(r - 480, y + 66, 480, '#8A3B12', 3),
      ]
      items.forEach(([name, price], i) => {
        const iy = y + 90 + i * 78
        out.push(T(r, iy, 340, 30, name, '#2B1B12', { fontFamily: 'Tajawal', bold: true }))
        out.push(T(r - 360, iy, 120, 30, `${price} ₪`, '#B5541B', { fontFamily: 'Almarai', bold: true, direction: 'ltr', align: 'left' }))
      })
      return out
    }
    return {
      slug: 'ar-restaurant-menu-a4',
      name: 'مطاعم ومقاهي · منيو A4',
      category: 'print',
      width: 1240,
      height: 1754,
      accent: '#B5541B',
      badge: 'premium',
      pages: [
        {
          id: 'p1',
          background: bgSolid('#FBF3E6'),
          elements: [
            rect(0, 0, 1240, 380, '#3B1F10'),
            ...diamondBand(1150, 420, 28, 18, 12, ['#B5541B', '#E8B26A']),
            T(1150, 90, 800, 130, 'مطعم الياسمين', '#F6DDB0', { fontFamily: 'Reem Kufi', bold: true, lineHeight: 1.2 }),
            T(1150, 235, 800, 44, 'أصالة المطبخ الشامي منذ ١٩٩٥', '#E8B26A', { fontFamily: 'Tajawal', bold: true }),
            st('🌿', { x: 90, y: 90, width: 200, height: 200, fontSize: 150 }),
            ...section(1150, 490, 'المقبلات', [['حمص بالطحينة', 18], ['متبّل باذنجان', 20], ['فتّة حمص باللبن', 24], ['ورق عنب بالزيت', 26]]),
            ...section(1150, 970, 'الأطباق الرئيسية', [['مشاوي مشكّلة', 75], ['مقلوبة دجاج', 48], ['كبسة لحم', 62], ['شيش طاووق', 52]]),
            ...section(590, 490, 'الحلويات', [['كنافة نابلسية', 22], ['بقلاوة مشكّلة', 20], ['أم علي', 18], ['مهلبية بالفستق', 16]]),
            ...section(590, 970, 'المشروبات', [['شاي بالنعناع', 8], ['قهوة عربية', 10], ['عصير ليمون بالنعناع', 14], ['جلاب باللوز', 15]]),
            rect(0, 1600, 1240, 154, '#3B1F10'),
            T(1150, 1630, 1000, 36, 'للحجز والطلبات: ٠٥٩٩ ٨٨٧ ٦٦٦', '#F6DDB0', { fontFamily: 'Almarai', bold: true }),
            T(1150, 1685, 1000, 30, 'نابلس · شارع فيصل · يومياً من ١١ صباحاً حتى ١١ مساءً', '#C9A877', { fontFamily: 'Tajawal' }),
          ],
        },
      ],
    } satisfies TemplateDef
  })(),

  // 24 ── عرض اليوم
  {
    slug: 'ar-restaurant-offer-post',
    name: 'مطاعم ومقاهي · عرض اليوم',
    category: 'social',
    width: 1080,
    height: 1080,
    accent: '#E8452C',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FFF1D6'),
        elements: [
          circ(-120, 420, 760, '#E8452C'),
          circ(40, 540, 520, '#FFB43A', { opacity: 0.55 }),
          st('🍖', { x: 100, y: 570, width: 360, height: 360, fontSize: 280 }),
          st('🥗', { x: 330, y: 760, width: 220, height: 220, fontSize: 160 }),
          rrect(640, 70, 350, 90, '#2A1A12', 45),
          T(960, 90, 310, 48, 'عرض اليوم', '#FFB43A', { fontFamily: 'Almarai', bold: true }),
          T(990, 200, 900, 130, 'وجبة المشاوي', '#2A1A12', { fontFamily: 'Lalezar', lineHeight: 1.2 }),
          T(990, 340, 900, 130, 'العائلية', '#E8452C', { fontFamily: 'Lalezar', lineHeight: 1.2 }),
          T(990, 500, 480, 38, 'تكفي ٤ أشخاص مع السلطات\nوالمقبلات والمشروب', '#5A3F2E', { fontFamily: 'Tajawal', lineHeight: 1.6 }),
          T(990, 700, 480, 40, '٩٠ ₪', '#8A6A55', { fontFamily: 'Almarai', strike: true }),
          T(990, 760, 480, 140, '٦٩ ₪', '#2A1A12', { fontFamily: 'Lalezar', lineHeight: 1.1, fontSize: 140 }),
          T(990, 960, 900, 34, 'مطعم الياسمين · اطلب الآن ٠٥٩٩ ٨٨٧ ٦٦٦', '#E8452C', { fontFamily: 'Almarai', bold: true }),
        ],
      },
    ],
  },

  // 25 ── ستوري كافيه
  {
    slug: 'ar-cafe-story',
    name: 'مطاعم ومقاهي · ستوري كافيه',
    category: 'social',
    width: 1080,
    height: 1920,
    accent: '#C48A5A',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#3A2418', '#1E120B', 170),
        elements: [
          circ(180, 160, 720, '#C48A5A', { opacity: 0.18 }),
          st('☕', { x: 330, y: 280, width: 420, height: 420, fontSize: 340 }),
          T(990, 840, 900, 52, 'كافيه الزيتونة', '#C48A5A', { fontFamily: 'El Messiri', bold: true }),
          T(990, 930, 900, 190, 'قهوتك', '#F4E4CF', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          T(990, 1120, 900, 190, 'الصباحية', '#C48A5A', { fontFamily: 'Lalezar', lineHeight: 1.1 }),
          rule(640, 1340, 350, '#C48A5A', 4),
          T(990, 1380, 900, 46, 'كابتشينو + كرواسون زبدة', '#F4E4CF', { fontFamily: 'Tajawal', bold: true }),
          T(990, 1450, 900, 80, '١٤ ₪ فقط', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
          T(990, 1600, 900, 36, 'من ٧ إلى ١١ صباحاً · كل يوم', '#BFA58C', { fontFamily: 'Tajawal' }),
        ],
      },
    ],
  },

  // ═══ أعمال ════════════════════════════════════════════════
  // 26 ── بطاقة أعمال
  {
    slug: 'ar-business-card',
    name: 'أعمال · بطاقة أعمال',
    category: 'print',
    width: 1050,
    height: 600,
    accent: '#0E7C86',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FFFFFF'),
        elements: [
          rect(0, 0, 330, 600, '#0B3C49'),
          ...khatam(165, 300, 140, '#0E7C86'),
          ...khatam(165, 300, 70, '#0B3C49'),
          T(950, 70, 560, 64, 'م. خالد النجار', '#0B3C49', { fontFamily: 'Cairo', bold: true }),
          T(950, 150, 560, 32, 'مدير تطوير الأعمال', '#0E7C86', { fontFamily: 'Almarai', bold: true }),
          rule(620, 220, 330, '#D6E4E7', 2),
          T(950, 250, 560, 30, 'شركة البناء الحديث للمقاولات', '#3A4A50', { fontFamily: 'Tajawal', bold: true }),
          T(950, 330, 520, 28, '‎+٩٧٢ ٥٩ ١٢٣ ٤٥٦٧', '#3A4A50', { fontFamily: 'Tajawal' }),
          T(950, 380, 520, 28, 'رام الله · شارع الإرسال · مبنى ١٢', '#3A4A50', { fontFamily: 'Tajawal' }),
          L(950, 435, 520, 26, 'khaled@albinaa.example', '#0E7C86', { align: 'right' }),
          rect(330, 560, 720, 40, '#0E7C86'),
        ],
      },
    ],
  },

  // 27 ── فاتورة · 28 ── عرض سعر (same structure, two looks)
  { slug: 'ar-business-invoice', ...bizDoc('invoice') },
  { slug: 'ar-business-quote', ...bizDoc('quote') },

  // 29 ── وظيفة شاغرة
  {
    slug: 'ar-business-job-post',
    name: 'أعمال · وظيفة شاغرة',
    category: 'social',
    width: 1080,
    height: 1350,
    accent: '#F5B700',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#101820'),
        elements: [
          rect(0, 0, 1080, 14, '#F5B700'),
          circ(-160, 900, 560, '#F5B700', { opacity: 0.1 }),
          rrect(660, 90, 330, 76, '#F5B700', 38),
          T(960, 106, 290, 40, 'نحن نوظّف', '#101820', { fontFamily: 'Almarai', bold: true }),
          T(990, 210, 900, 100, 'مطوّر واجهات أمامية', '#FFFFFF', { fontFamily: 'Noto Kufi Arabic', bold: true, lineHeight: 1.4 }),
          T(990, 330, 900, 40, 'شركة أفق للحلول التقنية · رام الله (حضوري / هجين)', '#F5B700', { fontFamily: 'Tajawal', bold: true }),
          rule(90, 420, 900, '#2C3A4A', 2),
          T(990, 460, 900, 36, 'المتطلبات', '#9FB0C3', { fontFamily: 'Almarai' }),
          ...['خبرة لا تقل عن سنتين في React وTypeScript', 'إتقان تصميم الواجهات ثنائية الاتجاه (RTL)', 'القدرة على العمل ضمن فريق بأسلوب أجايل', 'مستوى جيد في اللغة الإنجليزية']
            .flatMap((t, i) => [
              gr('check-circle', { x: 930, y: 530 + i * 100, width: 50, height: 50, fill: '#F5B700' }),
              T(900, 532 + i * 100, 780, 32, t, '#E8EEF5', { fontFamily: 'Tajawal', bold: true }),
            ]),
          rrect(90, 990, 900, 150, '#1B2A3B', 28),
          T(940, 1015, 820, 34, 'أرسل سيرتك الذاتية إلى', '#9FB0C3', { fontFamily: 'Tajawal' }),
          L(940, 1070, 820, 36, 'jobs@ufuq.example', '#F5B700', { align: 'right', bold: true }),
          T(990, 1220, 900, 32, 'آخر موعد للتقديم: ٣٠ كانون الأول', '#9FB0C3', { fontFamily: 'Tajawal' }),
        ],
      },
    ],
  },

  // ═══ تعليم ودورات ═════════════════════════════════════════
  // 30 ── إعلان دورة
  {
    slug: 'ar-edu-course-post',
    name: 'تعليم ودورات · إعلان دورة',
    category: 'social',
    width: 1080,
    height: 1080,
    accent: '#2F6FED',
    badge: 'new',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#F3F7FF'),
        elements: [
          rect(0, 0, 1080, 470, '#2F6FED'),
          circ(-100, -120, 420, '#FFFFFF', { opacity: 0.12 }),
          circ(700, 200, 420, '#FFFFFF', { opacity: 0.1 }),
          st('🎨', { x: 90, y: 90, width: 240, height: 240, fontSize: 180 }),
          T(990, 80, 600, 44, 'دورة جديدة · التسجيل مفتوح', '#CFE0FF', { fontFamily: 'Almarai', bold: true }),
          T(990, 150, 700, 90, 'تصميم الجرافيك', '#FFFFFF', { fontFamily: 'Noto Kufi Arabic', bold: true, lineHeight: 1.3 }),
          T(990, 260, 700, 70, 'للمبتدئين من الصفر', '#FFD66B', { fontFamily: 'Noto Kufi Arabic', bold: true, lineHeight: 1.3 }),
          T(990, 540, 900, 40, 'ستتعلّم في هذه الدورة:', '#1E3A8A', { fontFamily: 'Almarai', bold: true }),
          ...['أساسيات التصميم والألوان والخطوط العربية', 'تصميم منشورات السوشال ميديا', 'بناء هوية بصرية متكاملة لمشروعك'].flatMap((t, i) => [
            gr('check-circle', { x: 940, y: 610 + i * 70, width: 40, height: 40, fill: '#2F6FED' }),
            T(910, 610 + i * 70, 800, 30, t, '#26334D', { fontFamily: 'Tajawal', bold: true }),
          ]),
          rrect(90, 850, 900, 140, '#FFFFFF', 28, { stroke: '#BFD3FA', strokeWidth: 3 }),
          T(940, 872, 300, 30, 'تبدأ في', '#6B7BA0', { fontFamily: 'Almarai' }),
          T(940, 915, 300, 38, '١٥ آذار', '#1E3A8A', { fontFamily: 'Almarai', bold: true }),
          T(600, 872, 300, 30, 'المدة', '#6B7BA0', { fontFamily: 'Almarai' }),
          T(600, 915, 300, 38, '٦ أسابيع · أونلاين', '#1E3A8A', { fontFamily: 'Almarai', bold: true }),
          rrect(110, 868, 250, 104, '#2F6FED', 52),
          T(340, 900, 210, 40, 'سجّل الآن', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
          T(990, 1020, 900, 32, 'أكاديمية المعرفة · ٢٥٠ ₪ فقط', '#2F6FED', { fontFamily: 'Almarai', bold: true }),
        ],
      },
    ],
  },

  // 31 ── دورة · ستوري
  {
    slug: 'ar-edu-course-story',
    name: 'تعليم ودورات · ستوري دورة',
    category: 'social',
    width: 1080,
    height: 1920,
    accent: '#00B894',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#063D35', '#0A6B5B', 170),
        elements: [
          circ(-240, 1100, 800, '#00B894', { opacity: 0.16 }),
          st('💻', { x: 330, y: 220, width: 420, height: 420, fontSize: 330 }),
          rrect(640, 760, 350, 76, '#FFD66B', 38),
          T(960, 776, 310, 40, 'دورة مكثّفة', '#063D35', { fontFamily: 'Almarai', bold: true }),
          T(990, 880, 900, 160, 'تعلّم البرمجة', '#FFFFFF', { fontFamily: 'Lalezar', lineHeight: 1.15 }),
          T(990, 1040, 900, 160, 'من الصفر', '#FFD66B', { fontFamily: 'Lalezar', lineHeight: 1.15 }),
          T(990, 1230, 900, 40, 'تعلّم أساسيات الويب بمشاريع حقيقية\nمع مدرّبين من سوق العمل', '#CFEFE8', { fontFamily: 'Tajawal', lineHeight: 1.6 }),
          rrect(90, 1500, 900, 120, '#FFFFFF', 60),
          T(930, 1538, 820, 44, 'احجز مقعدك · ٠٥٩٩ ١٢٣ ٤٥٦', '#063D35', { fontFamily: 'Almarai', bold: true }),
          T(990, 1700, 900, 32, 'معهد الأفق للتدريب', '#00B894', { fontFamily: 'Almarai', bold: true }),
        ],
      },
    ],
  },

  // 32 ── شهادة حضور · landscape
  {
    slug: 'ar-edu-attendance-certificate',
    name: 'تعليم ودورات · شهادة حضور',
    category: 'print',
    width: 1754,
    height: 1240,
    accent: '#B08D3C',
    badge: 'premium',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FFFDF7'),
        elements: [
          sh('rect', { x: 40, y: 40, width: 1674, height: 1160, fill: 'transparent', stroke: '#1C3A5E', strokeWidth: 10, cornerRadius: 0 }),
          sh('rect', { x: 70, y: 70, width: 1614, height: 1100, fill: 'transparent', stroke: '#B08D3C', strokeWidth: 3, cornerRadius: 0 }),
          ...khatam(220, 220, 110, '#1C3A5E'),
          ...khatam(1534, 220, 110, '#1C3A5E'),
          ...khatam(220, 1020, 110, '#1C3A5E'),
          ...khatam(1534, 1020, 110, '#1C3A5E'),
          T(1380, 130, 1000, 150, 'شهادة حضور', '#1C3A5E', { fontFamily: 'Reem Kufi', bold: true, lineHeight: 1.2 }),
          rule(560, 300, 640, '#B08D3C', 4),
          T(1380, 340, 1000, 44, 'تشهد أكاديمية المعرفة للتدريب بأن', '#4A4A4A', { fontFamily: 'Noto Naskh Arabic', bold: true }),
          T(1380, 420, 1000, 120, 'سلمى يوسف حداد', '#B08D3C', { fontFamily: 'Aref Ruqaa', bold: true, lineHeight: 1.3 }),
          rule(560, 570, 640, '#D8CBA6', 2),
          T(1380, 600, 1000, 44, 'قد حضرت دورة «تصميم الجرافيك للمبتدئين»\nبواقع ٣٦ ساعة تدريبية، وذلك خلال الفترة من ١٥ آذار إلى ٢٦ نيسان ٢٠٢٧', '#4A4A4A', { fontFamily: 'Noto Naskh Arabic', lineHeight: 1.9 }),
          T(1380, 800, 1000, 34, 'نتمنى لها دوام التوفيق والنجاح', '#7A6A3A', { fontFamily: 'Noto Naskh Arabic' }),
          rule(1130, 1010, 300, '#1C3A5E', 2),
          T(1130, 1030, 300, 32, 'مدير الأكاديمية', '#4A4A4A', { fontFamily: 'Almarai', bold: true }),
          T(1130, 1075, 300, 30, 'د. عمر الصالح', '#7A6A3A', { fontFamily: 'Tajawal' }),
          rule(520, 1010, 300, '#1C3A5E', 2),
          T(520, 1030, 300, 32, 'المدرّبة', '#4A4A4A', { fontFamily: 'Almarai', bold: true }),
          T(520, 1075, 300, 30, 'م. ريم الأحمد', '#7A6A3A', { fontFamily: 'Tajawal' }),
          T(1000, 1040, 240, 30, 'رقم الشهادة: ٢٠٢٧/٠٣٨', '#7A6A3A', { fontFamily: 'Tajawal', direction: 'rtl' }),
        ],
      },
    ],
  },

  // ═══ عرض تقديمي عربي ══════════════════════════════════════
  // 33 ── 5 شرائح
  (() => {
    const bg = '#0C3B3A'
    const gold = '#E2B857'
    const cream = '#FFF8E6'
    const footer = (n: number) => [
      rect(0, 1020, 1920, 60, '#082B2A'),
      T(1800, 1032, 800, 28, 'خطة النمو السنوية · شركة الواحة', '#7FB2AE', { fontFamily: 'Tajawal' }),
      T(160, 1032, 80, 28, ind(String(n)), gold, { fontFamily: 'Almarai', bold: true, align: 'left', direction: 'ltr' }),
    ]
    const stat = (r: number, v: string, label: string, c: string) => [
      rrect(r - 400, 380, 400, 460, '#FFFFFF', 30, { stroke: '#E7DDBF', strokeWidth: 2 }),
      rect(r - 400, 380, 400, 14, c, { cornerRadius: 0 }),
      T(r - 30, 450, 340, 130, v, c, { fontFamily: 'Lalezar', lineHeight: 1.1 }),
      T(r - 30, 620, 340, 40, label, '#2B3B3A', { fontFamily: 'Tajawal', bold: true }),
    ]
    return {
      slug: 'ar-presentation-deck',
      name: 'عرض تقديمي عربي · خطة النمو',
      category: 'presentation',
      width: 1920,
      height: 1080,
      accent: '#E2B857',
      badge: 'premium',
      pages: [
        {
          id: 'p1',
          background: bgSolid(bg),
          elements: [
            circ(-260, 520, 900, '#E2B857', { opacity: 0.08 }),
            circ(60, -240, 560, '#FFFFFF', { opacity: 0.05 }),
            ...khatam(300, 330, 300, gold),
            ...khatam(300, 330, 190, bg),
            ...khatam(300, 330, 90, gold),
            rect(1000, 250, 8, 420, gold),
            T(1800, 200, 760, 36, 'اجتماع مجلس الإدارة · الربع الأول', gold, { fontFamily: 'Almarai', bold: true }),
            T(1800, 270, 760, 120, 'خطة النمو', cream, { fontFamily: 'Reem Kufi', bold: true, lineHeight: 1.2, fontSize: 130 }),
            T(1800, 420, 760, 120, 'السنوية ٢٠٢٧', gold, { fontFamily: 'Reem Kufi', bold: true, lineHeight: 1.2, fontSize: 110 }),
            T(1800, 590, 760, 36, 'رؤية واضحة · أرقام قابلة للتحقق · تنفيذ منضبط', '#BFD8D5', { fontFamily: 'Tajawal' }),
            T(1800, 880, 760, 32, 'عرض: د. ناصر الحمدان · المدير التنفيذي', '#7FB2AE', { fontFamily: 'Tajawal' }),
          ],
        },
        {
          id: 'p2',
          background: bgSolid(cream),
          elements: [
            rect(1700, 0, 220, 1080, bg),
            T(1880, 100, 160, 120, ind('02'), gold, { fontFamily: 'Lalezar', lineHeight: 1.1, align: 'center' }),
            T(1620, 110, 1000, 110, 'جدول الأعمال', bg, { fontFamily: 'Reem Kufi', bold: true, lineHeight: 1.2 }),
            rule(620, 260, 1000, gold, 4),
            ...['مراجعة أداء العام الماضي', 'الأسواق والفرص الجديدة', 'الخطة التشغيلية والموازنة', 'الأسئلة والمناقشة'].flatMap((t, i) => [
              circ(1520, 330 + i * 160, 90, i === 0 ? gold : bg),
              T(1520, 352 + i * 160, 90, 44, ind(String(i + 1)), i === 0 ? bg : gold, { fontFamily: 'Lalezar', align: 'center', lineHeight: 1.1 }),
              T(1480, 345 + i * 160, 1000, 54, t, '#1F2F2E', { fontFamily: 'Tajawal', bold: true }),
            ]),
            ...footer(2),
          ],
        },
        {
          id: 'p3',
          background: bgSolid(bg),
          elements: [
            T(1800, 100, 1500, 100, 'لماذا الآن؟ ثلاث ركائز للنمو', cream, { fontFamily: 'Reem Kufi', bold: true, lineHeight: 1.2 }),
            rule(1000, 230, 800, gold, 4),
            ...[['السوق', 'طلب متزايد على الحلول المحلية في ثلاث مدن جديدة'], ['المنتج', 'خط إنتاج جديد يخفض التكلفة بنسبة عشرين بالمئة'], ['الفريق', 'استقطاب ٣٠ كفاءة متخصصة خلال النصف الأول']].flatMap(([h, d], i) => {
              const cx = 1240 - i * 600
              return [
                rrect(cx, 320, 540, 560, '#12504E', 28),
                rect(cx, 320, 540, 12, gold),
                T(cx + 500, 380, 460, 70, h, gold, { fontFamily: 'El Messiri', bold: true, lineHeight: 1.3 }),
                T(cx + 500, 500, 460, 38, d, '#DCEBE9', { fontFamily: 'Tajawal', lineHeight: 1.7 }),
              ]
            }),
            ...footer(3),
          ],
        },
        {
          id: 'p4',
          background: bgSolid(cream),
          elements: [
            T(1800, 100, 1500, 100, 'أرقام العام في لمحة', bg, { fontFamily: 'Reem Kufi', bold: true, lineHeight: 1.2 }),
            rule(1000, 230, 800, gold, 4),
            ...stat(1800, '٤٨٪', 'نمو الإيرادات السنوي', '#0C3B3A'),
            ...stat(1360, '١٢٠', 'عميل جديد هذا العام', '#B8862B'),
            ...stat(920, '١٢', 'فرعاً في ثلاث دول', '#0C3B3A'),
            ...stat(480, '٩٥٪', 'رضا العملاء', '#B8862B'),
            ...footer(4),
          ],
        },
        {
          id: 'p5',
          background: bgSolid(bg),
          elements: [
            circ(1100, -200, 1100, gold, { opacity: 0.08 }),
            ...khatam(300, 540, 260, gold),
            ...khatam(300, 540, 160, bg),
            T(1700, 340, 1000, 200, 'شكراً لكم', gold, { fontFamily: 'Lalezar', lineHeight: 1.1, fontSize: 190 }),
            rule(900, 580, 800, gold, 4),
            T(1700, 620, 1000, 46, 'يسعدنا استقبال أسئلتكم وملاحظاتكم', cream, { fontFamily: 'Tajawal', bold: true }),
            L(1700, 700, 1000, 34, 'nasser@alwaha.example', '#BFD8D5', { align: 'right' }),
            T(1700, 760, 1000, 34, '٠٥٠ ٧٧٧ ٢٠٢٧', '#BFD8D5', { fontFamily: 'Tajawal' }),
          ],
        },
      ],
    } satisfies TemplateDef
  })(),

  // ═══ يوتيوب thumbnail عربي ═══════════════════════════════
  // 34
  {
    slug: 'ar-youtube-money-thumb',
    name: 'يوتيوب عربي · الربح من الإنترنت',
    category: 'thumbnail',
    width: 1280,
    height: 720,
    accent: '#FFD400',
    badge: 'new',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#0E0E12', '#2A0E3D', 135),
        elements: [
          circ(-120, 280, 640, '#FFD400', { opacity: 0.16 }),
          st('💰', { x: 40, y: 120, width: 460, height: 460, fontSize: 360 }),
          rrect(840, 40, 400, 82, '#FF2D55', 20, { rotation: 0 }),
          T(1210, 56, 360, 48, '٥ طرق مضمونة', '#FFFFFF', { fontFamily: 'Almarai', bold: true }),
          T(1230, 150, 700, 150, 'اربح من', '#FFFFFF', { fontFamily: 'Lalezar', lineHeight: 1.1, fontSize: 150 }),
          T(1230, 320, 700, 170, 'الإنترنت', '#FFD400', { fontFamily: 'Lalezar', lineHeight: 1.1, fontSize: 170 }),
          T(1230, 520, 700, 80, 'من البيت وبدون رأس مال!', '#E8E0F5', { fontFamily: 'Tajawal', bold: true, fontSize: 52 }),
          rrect(560, 620, 260, 60, '#FFD400', 14),
          T(800, 628, 220, 40, 'شاهد للنهاية', '#0E0E12', { fontFamily: 'Almarai', bold: true }),
        ],
      },
    ],
  },

  // 35
  {
    slug: 'ar-youtube-tech-thumb',
    name: 'يوتيوب عربي · مراجعة تقنية',
    category: 'thumbnail',
    width: 1280,
    height: 720,
    accent: '#00D4FF',
    pages: [
      {
        id: 'p1',
        background: bgGrad('#041227', '#0A3A7A', 120),
        elements: [
          circ(560, 160, 560, '#00D4FF', { opacity: 0.14 }),
          circ(660, 260, 360, '#00D4FF', { opacity: 0.18 }),
          st('📱', { x: 60, y: 90, width: 440, height: 440, fontSize: 340 }),
          st('⚡', { x: 420, y: 70, width: 160, height: 160, fontSize: 110 }),
          T(1230, 70, 700, 70, 'أفضل ٣ هواتف', '#FFFFFF', { fontFamily: 'Noto Kufi Arabic', bold: true, lineHeight: 1.3, fontSize: 64 }),
          T(1230, 190, 700, 180, 'لعام ٢٠٢٧', '#00D4FF', { fontFamily: 'Lalezar', lineHeight: 1.1, fontSize: 170 }),
          rrect(560, 440, 670, 100, '#FF3B30', 20),
          T(1200, 458, 620, 60, 'هل تستحق السعر فعلاً؟', '#FFFFFF', { fontFamily: 'Almarai', bold: true, fontSize: 46 }),
          T(1230, 580, 700, 56, 'مراجعة صادقة بعد شهر استخدام', '#BFD9F5', { fontFamily: 'Tajawal', bold: true, fontSize: 40 }),
        ],
      },
    ],
  },

  // ═══ شعار نصّي عربي ══════════════════════════════════════
  // 36
  {
    slug: 'ar-logo-yasmine',
    name: 'شعار نصّي · الياسمين',
    category: 'logo',
    width: 800,
    height: 800,
    accent: '#2E6B4F',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FBF6EA'),
        elements: [
          ...[0, 45, 90, 135].map((r) => sh('ellipse', { x: 365, y: 130, width: 70, height: 190, fill: '#FFFFFF', stroke: '#2E6B4F', strokeWidth: 4, rotation: r })),
          circ(375, 200, 50, '#E6B34A'),
          T(700, 380, 600, 190, 'الياسمين', '#2E6B4F', { fontFamily: 'Aref Ruqaa', bold: true, fontSize: 160, lineHeight: 1.2, align: 'center' }),
          rule(300, 600, 200, '#E6B34A', 4),
          T(700, 630, 600, 40, 'مطعم · دمشق', '#6B6B5A', { fontFamily: 'Tajawal', bold: true, fontSize: 36, align: 'center' }),
        ],
      },
    ],
  },

  // 37
  {
    slug: 'ar-logo-waraqa',
    name: 'شعار نصّي · ورقة',
    category: 'logo',
    width: 800,
    height: 800,
    accent: '#E4572E',
    pages: [
      {
        id: 'p1',
        background: bgSolid('#FFFFFF'),
        elements: [
          rect(240, 130, 320, 320, '#E4572E'),
          rect(272, 162, 256, 256, '#FFFFFF'),
          T(520, 222, 240, 160, 'و', '#E4572E', { fontFamily: 'Reem Kufi', bold: true, fontSize: 190, lineHeight: 1.1, align: 'center' }),
          T(700, 500, 600, 150, 'ورقة', '#1F1F2E', { fontFamily: 'Lalezar', fontSize: 150, lineHeight: 1.1, align: 'center' }),
          T(700, 660, 600, 40, 'مكتبة ومطبوعات', '#E4572E', { fontFamily: 'Almarai', bold: true, fontSize: 38, align: 'center' }),
        ],
      },
    ],
  },
]
