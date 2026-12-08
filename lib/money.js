// Pure helpers shared by the server and the pages: money, dates (YYYY-MM-DD strings), groups and stats.

// Group colour palette from the design: dot, chip background, chip text.
export const COLORS = {
  amber: { name: 'Amber', dot: '#F59E0B', bg: '#2E210A', fg: '#FCD34D' },
  sky: { name: 'Sky', dot: '#38BDF8', bg: '#0C2536', fg: '#7DD3FC' },
  orchid: { name: 'Orchid', dot: '#E879F9', bg: '#2E1236', fg: '#F0ABFC' },
  violet: { name: 'Violet', dot: '#A78BFA', bg: '#1F1838', fg: '#C4B5FD' },
  mint: { name: 'Mint', dot: '#34D399', bg: '#092B20', fg: '#6EE7B7' },
  rose: { name: 'Rose', dot: '#FB7185', bg: '#3A1219', fg: '#FDA4AF' },
}
export const MODES = ['cash', 'online']

// The group is everything before the last dash: travel-bike -> travel, office-travel-uber -> office-travel.
export const groupOf = name => { const s = String(name), i = s.lastIndexOf('-'); return i > 0 ? s.slice(0, i) : s }
export const cleanTagName = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '')

// "1,240.5" or "₹1,240" -> 124050 paise; null when it isn't a positive amount.
export function toPaise(v) {
  const n = Number(String(v ?? '').replace(/[₹,\s]/g, ''))
  return Number.isFinite(n) && n > 0 && n <= 1e7 ? Math.round(n * 100) : null
}
// 124050 -> "₹1,240.50", 124000 -> "₹1,240" (Indian digit grouping).
export const inr = p => '₹' + (p / 100).toLocaleString('en-IN', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 })
export const inr0 = p => '₹' + Math.round(p / 100).toLocaleString('en-IN')

// --- dates as YYYY-MM-DD, done in UTC so they never shift with the device's zone ---
const D = s => new Date(s + 'T00:00:00Z')
const iso = d => d.toISOString().slice(0, 10)
export const addDays = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d) }
export const addMonths = (s, n) => { const d = D(s.slice(0, 7) + '-01'); d.setUTCMonth(d.getUTCMonth() + n); return iso(d) }
export const daysBetween = (a, b) => Math.round((D(b) - D(a)) / 864e5) // b - a
export const monthStart = s => s.slice(0, 7) + '-01'
export const fmtDay = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => D(s).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' })
export const isDay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(D(s)) === s

// Range -> { from, to (today), prevFrom, prevTo, bars: [{ from, to, label, full }] }.
// Week = last 7 days; Month = this month so far; 3M/6M = calendar months; 1Y = last 4 quarters.
export function rangeOf(key, today) {
  let from, bars = []
  if (key === 'Week') {
    from = addDays(today, -6)
    for (let i = 0; i < 7; i++) { const d = addDays(from, i); bars.push({ from: d, to: d, label: fmtDay(d, { weekday: 'short' }), full: fmtDay(d) }) }
  } else if (key === 'Month') {
    from = monthStart(today)
    for (let d = from; d <= today; d = addDays(d, 1)) bars.push({ from: d, to: d, label: String(+d.slice(8)), full: fmtDay(d) })
  } else if (key === '1Y') {
    const q = Math.floor((+today.slice(5, 7) - 1) / 3)
    const cur = `${today.slice(0, 4)}-${String(q * 3 + 1).padStart(2, '0')}-01`
    from = addMonths(cur, -9)
    for (let i = 0; i < 4; i++) {
      const s = addMonths(from, i * 3), e = addDays(addMonths(s, 3), -1)
      const label = 'Q' + (Math.floor((+s.slice(5, 7) - 1) / 3) + 1)
      bars.push({ from: s, to: e, label, full: `${label} ${s.slice(0, 4)}` })
    }
  } else {
    const n = key === '6M' ? 6 : 3
    from = addMonths(monthStart(today), -(n - 1))
    for (let i = 0; i < n; i++) {
      const s = addMonths(from, i)
      bars.push({ from: s, to: addDays(addMonths(s, 1), -1), label: fmtDay(s, { month: 'short' }), full: fmtDay(s, { month: 'short', year: 'numeric' }) })
    }
  }
  const days = daysBetween(from, today) + 1
  return { from, to: today, days, prevFrom: addDays(from, -days), prevTo: addDays(from, -1), bars }
}

// Everything the dashboard shows, from expenses [{ amount, day, tagId }] and tags [{ id, name, color }].
// Averages divide by every day in the range, spend or not, so ₹9,000 over 30 days is ₹300/day.
export function summarize(expenses, tags, key, today) {
  const r = rangeOf(key, today)
  const byId = Object.fromEntries(tags.map(t => [t.id, t]))
  const inR = expenses.filter(e => e.day >= r.from && e.day <= r.to)
  const prev = expenses.filter(e => e.day >= r.prevFrom && e.day <= r.prevTo)
  const sum = list => list.reduce((a, e) => a + e.amount, 0)
  const total = sum(inR), avg = total / r.days, prevAvg = sum(prev) / r.days
  const bars = r.bars.map(b => ({ ...b, total: sum(inR.filter(e => e.day >= b.from && e.day <= b.to)) }))
  const groups = {}, tagTotals = {}
  for (const e of inR) {
    const t = byId[e.tagId]; if (!t) continue
    const g = groups[groupOf(t.name)] ||= { name: groupOf(t.name), color: t.color, total: 0 }
    g.total += e.amount
    tagTotals[e.tagId] = (tagTotals[e.tagId] || 0) + e.amount
  }
  const modes = Object.fromEntries(MODES.map(m => [m, sum(inR.filter(e => e.mode === m))]))
  const per = x => ({ ...x, share: total ? x.total / total : 0, perDay: x.total / r.days })
  return {
    ...r, total, avg, prevAvg, change: prevAvg ? (avg - prevAvg) / prevAvg : null, bars, modes,
    groups: Object.values(groups).sort((a, b) => b.total - a.total).map(per),
    tags: Object.entries(tagTotals).map(([id, total]) => per({ ...byId[id], total })).sort((a, b) => b.total - a.total),
  }
}
