'use client'
import { useRef, useState } from 'react'
import { Chip, Icon, Sheet } from '@/components/ui'
import { DayList, dayHeading } from '@/components/DayList'
import { api, today, useApi } from '@/components/client'
import { addDays, addMonths, fmtDay, groupOf, inr } from '@/lib/money'

export default function History() {
  const [month, setMonth] = useState(today().slice(0, 7)) // YYYY-MM
  const from = month + '-01', to = addDays(addMonths(from, 1), -1)
  const ex = useApi(`/api/expenses?from=${from}&to=${to}`)
  const tags = useApi('/api/tags')
  const [q, setQ] = useState('')
  const [group, setGroup] = useState(null)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const picker = useRef(null)

  const list = tags.data || []
  const byId = Object.fromEntries(list.map(t => [t.id, t]))
  const groups = {}
  for (const t of list) groups[groupOf(t.name)] ||= t.color
  const needle = q.trim().toLowerCase().replace(/[₹,]/g, '')
  const shown = (ex.data || []).filter(e => {
    const t = byId[e.tagId]
    if (group && groupOf(t?.name || '') !== group) return false
    return !needle || e.note.toLowerCase().includes(needle) || t?.name.includes(needle) || String(e.amount / 100).startsWith(needle)
  })

  async function remove() {
    setBusy(true); setError('')
    try { await api(`/api/expenses/${del.id}`, { method: 'DELETE' }); ex.setData(d => d.filter(e => e.id !== del.id)); setDel(null) }
    catch (x) { setError(x.message) } finally { setBusy(false) }
  }

  return (
    <div className="page">
      <header className="head"><h1 className="h1">History</h1></header>
      <section className="col" style={{ gap: 12 }}>
        <label style={{ position: 'relative', display: 'block' }}>
          <span className="sr">Search expenses</span>
          <span style={{ position: 'absolute', left: 16, top: 0, height: 48, display: 'flex', alignItems: 'center', color: 'var(--muted)' }}><Icon name="search" /></span>
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search notes, tags, ₹..." className="field" style={{ borderRadius: 9999, paddingLeft: 44, background: 'var(--card)' }} />
        </label>
        <div className="row noscroll" style={{ gap: 8, overflowX: 'auto' }}>
          <button type="button" className="pill" aria-pressed="true" aria-label={`Month: ${fmtDay(from, { month: 'short', year: 'numeric' })}, change`}
            onClick={() => { try { picker.current.showPicker() } catch { picker.current.focus() } }}>
            <Icon name="calendar" size={16} />{fmtDay(from, { month: 'short', year: 'numeric' })}</button>
          <input ref={picker} type="month" aria-label="Pick a month" max={today().slice(0, 7)} value={month} onChange={e => e.target.value && setMonth(e.target.value)}
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }} />
          {Object.entries(groups).sort().map(([g, c]) => <Chip key={g} name={g} color={c} on={g === group} onClick={() => setGroup(group === g ? null : g)} />)}
        </div>
      </section>
      {(ex.error || tags.error) && <p role="alert" className="error">{ex.error || tags.error}</p>}
      {(!ex.data || !tags.data) && !ex.error && <div className="sk" style={{ height: 240 }} />}
      {ex.data && tags.data && (shown.length ? <>
        <DayList expenses={shown} tags={list} onDelete={setDel} />
        <p className="tiny" style={{ textAlign: 'center', margin: 0 }}>Swipe a row left to delete it, or tap it to edit.</p>
      </> : <p className="muted" style={{ textAlign: 'center', fontSize: 14 }}>{ex.data.length ? 'No expenses match.' : `Nothing logged in ${fmtDay(from, { month: 'long', year: 'numeric' })}.`}</p>)}
      {del && <Sheet title="Delete this expense?" onClose={() => setDel(null)}>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>{inr(del.amount)} · {byId[del.tagId]?.name} · {dayHeading(del.day)}{del.note ? ` · ${del.note}` : ''}. This can&apos;t be undone.</p>
        {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
        <button type="button" className="btn danger" disabled={busy} onClick={remove}><Icon name="trash" />{busy ? 'Deleting…' : 'Delete'}</button>
        <button type="button" className="btn ghost" onClick={() => setDel(null)}>Cancel</button>
      </Sheet>}
    </div>
  )
}
