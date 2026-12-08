'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Chip, Icon, Sheet, TagGrid } from '@/components/ui'
import { api, today, useApi } from '@/components/client'
import { addDays, fmtDay, inr0, toPaise } from '@/lib/money'

let seq = 0
const newRow = day => ({ key: ++seq, day, tagId: null, amount: '', note: '', mode: 'online' })

// Back-fill a past week: each day of the week gets its own rows; save sends them all at once.
export default function BulkAdd() {
  const router = useRouter()
  const tags = useApi('/api/tags')
  const [end, setEnd] = useState(today()) // the week shown is end-6 .. end
  const [rows, setRows] = useState([])
  const [picking, setPicking] = useState(null) // row key whose tag is being picked
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const list = tags.data || []
  const byId = Object.fromEntries(list.map(t => [t.id, t]))
  const days = Array.from({ length: 7 }, (_, i) => addDays(end, -i)) // newest first, like the design
  const patch = (key, p) => setRows(r => r.map(x => (x.key === key ? { ...x, ...p } : x)))
  const filled = rows.filter(r => r.amount || r.tagId || r.note)
  const bad = r => !r.tagId ? 'Select a tag before saving this row.' : !toPaise(r.amount) ? 'Enter an amount above ₹0.' : ''
  const total = filled.reduce((a, r) => a + (toPaise(r.amount) || 0), 0)

  async function saveAll() {
    setTried(true); setError('')
    if (!filled.length || filled.some(bad)) return setError(filled.length ? 'Fix the highlighted rows first.' : 'Add at least one row.')
    setBusy(true)
    try {
      await api('/api/expenses', { method: 'POST', body: { items: filled.map(({ day, tagId, amount, note, mode }) => ({ day, tagId, amount, note, mode })) } })
      router.push('/history')
    } catch (x) { setError(x.message); setBusy(false) }
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <div className="page full" style={{ flex: 1, width: '100%', paddingBottom: 24 }}>
        <header style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto minmax(0,1fr)', alignItems: 'center', gap: 8 }}>
          <button type="button" aria-label="Back" className="round" onClick={() => router.back()}><Icon name="back" /></button>
          <h1 className="h2" style={{ fontSize: 18 }}>Bulk add</h1><span />
        </header>
        <section className="between" style={{ padding: 4, borderRadius: 9999, background: 'var(--card)', boxShadow: 'var(--sh-field)' }}>
          <button type="button" aria-label="Previous week" className="round" style={{ background: 'none', boxShadow: 'none' }} onClick={() => setEnd(e => addDays(e, -7))}><Icon name="left" /></button>
          <span className="num" style={{ fontSize: 14, fontWeight: 600 }} aria-live="polite">{fmtDay(addDays(end, -6), { day: 'numeric', month: 'short' })} – {fmtDay(end, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          <button type="button" aria-label="Next week" className="round" style={{ background: 'none', boxShadow: 'none' }} disabled={end >= today()} onClick={() => setEnd(e => (addDays(e, 7) > today() ? today() : addDays(e, 7)))}><Icon name="right" /></button>
        </section>
        {tags.data && !list.length && <p className="muted" style={{ margin: 0, fontSize: 14 }}>You need a tag first. <Link href="/tags?new=1" style={{ color: 'var(--accent)' }}>Make one</Link>.</p>}

        {days.map(d => {
          const mine = rows.filter(r => r.day === d)
          return (
            <section key={d} className="col" style={{ gap: 8 }}>
              <div className="between" style={{ padding: '0 4px' }}>
                <h2 className="label">{fmtDay(d)}</h2>
                <div className="row" style={{ gap: 8 }}>
                  {mine.length > 0 && <span className="label num">{inr0(mine.reduce((a, r) => a + (toPaise(r.amount) || 0), 0))}</span>}
                  <button type="button" className="chip tap" aria-label={`Add row for ${fmtDay(d)}`} disabled={!list.length}
                    onClick={() => setRows(r => [...r, newRow(d)])} style={{ minHeight: 36, background: 'var(--raised2)', color: 'var(--text)', boxShadow: 'var(--sh-raised)', gap: 4, padding: '0 12px 0 8px' }}>
                    <Icon name="plus" size={16} />Row</button>
                </div>
              </div>
              {mine.length > 0 && <div className="card list divide">
                {mine.map(r => {
                  const t = byId[r.tagId], msg = tried && (r.amount || r.tagId || r.note) ? bad(r) : ''
                  return (
                    <div key={r.key} className="col" style={{ padding: '8px 16px', background: msg ? 'rgba(147,0,10,.18)' : undefined }}>
                      <div className="between">
                        {t ? <Chip name={t.name} color={t.color} onClick={() => setPicking(r.key)} />
                          : <button type="button" className="chip tap" onClick={() => setPicking(r.key)} style={msg ? { background: 'var(--error-bg)', color: '#FFDAD6' } : { background: 'var(--raised2)', color: 'var(--text)' }}>
                            <Icon name={msg ? 'alert' : 'tag'} size={16} />Pick a tag</button>}
                        <div className="row" style={{ gap: 4 }}>
                          <button type="button" className="pill" aria-label={`Paid by ${r.mode}, tap to switch`} style={{ minHeight: 32, padding: '0 10px' }}
                            onClick={() => patch(r.key, { mode: r.mode === 'cash' ? 'online' : 'cash' })}>{r.mode === 'cash' ? 'Cash' : 'Online'}</button>
                          <input inputMode="decimal" aria-label={`Amount, ${fmtDay(d)}`} placeholder="₹0" value={r.amount} onChange={e => patch(r.key, { amount: e.target.value.replace(/[^0-9.]/g, '') })}
                            className="num field" style={{ width: 96, height: 32, padding: '0 8px', textAlign: 'right', borderRadius: 8, fontSize: 16, fontWeight: 600 }} />
                          <button type="button" aria-label="Remove row" className="round" style={{ width: 36, height: 36, background: 'none', boxShadow: 'none', color: 'var(--muted)' }}
                            onClick={() => setRows(x => x.filter(y => y.key !== r.key))}><Icon name="close" size={18} /></button>
                        </div>
                      </div>
                      <input type="text" aria-label={`Note, ${fmtDay(d)}`} placeholder="Add a note" value={r.note} maxLength={120} onChange={e => patch(r.key, { note: e.target.value })}
                        style={{ width: '100%', height: 32, padding: 0, background: 'transparent', color: 'var(--muted)', fontSize: 16 }} />
                      {msg && <p role="alert" className="error" style={{ margin: 0, fontSize: 11 }}>{msg}</p>}
                    </div>
                  )
                })}
              </div>}
            </section>
          )
        })}
      </div>
      <footer style={{ position: 'sticky', bottom: 0, background: 'var(--raised)', boxShadow: '0 -1px 2px rgba(0,0,0,.4), 0 -12px 24px -8px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.08)', padding: '12px 16px calc(28px + env(safe-area-inset-bottom))' }}>
        <div className="col" style={{ gap: 8, maxWidth: 448, margin: '0 auto' }}>
          {error && <p role="alert" className="error" style={{ margin: 0 }}><Icon name="alert" size={16} />{error}</p>}
          <div className="between"><span className="label">Running total ({filled.length} {filled.length === 1 ? 'row' : 'rows'})</span><span className="num" style={{ fontSize: 18, fontWeight: 600 }}>{inr0(total)}</span></div>
          <button type="button" className="btn" disabled={busy} onClick={saveAll}>{busy ? 'Saving…' : `Save all (${filled.length})`}</button>
        </div>
      </footer>
      {picking != null && <Sheet title="Pick a tag" onClose={() => setPicking(null)}>
        <TagGrid tags={list} value={rows.find(r => r.key === picking)?.tagId} onPick={t => { patch(picking, { tagId: t.id }); setPicking(null) }} />
      </Sheet>}
    </div>
  )
}
