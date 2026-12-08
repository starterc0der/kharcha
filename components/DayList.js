'use client'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { Chip, Icon } from './ui'
import { today } from './client'
import { addDays, fmtDay, inr } from '@/lib/money'

export const dayHeading = d => (d === today() ? `Today · ${fmtDay(d)}` : d === addDays(today(), -1) ? `Yesterday · ${fmtDay(d)}` : fmtDay(d))

// Expenses grouped by day under sticky headers with the day's total. Tap a row to edit it.
// With onDelete, swiping a row left reveals a Delete button (History).
export function DayList({ expenses, tags, cards, onDelete }) {
  const byId = Object.fromEntries(tags.map(t => [t.id, t]))
  const days = []
  for (const e of expenses) (days.at(-1)?.day === e.day ? days.at(-1) : (days.push({ day: e.day, items: [] }), days.at(-1))).items.push(e)
  const [open, setOpen] = useState(null)
  return days.map(d => (
    <section key={d.day} className="col" style={{ gap: 8 }}>
      <div className="between sticky"><h2 className="label">{dayHeading(d.day)}</h2>
        <span className="label num" style={{ color: 'var(--text)' }}>{inr(d.items.reduce((a, e) => a + e.amount, 0))}</span></div>
      <div className={cards ? 'col' : 'card list divide'} style={cards ? { gap: 8 } : undefined}>
        {d.items.map(e => <Row key={e.id} e={e} tag={byId[e.tagId]} card={cards} open={open === e.id} setOpen={v => setOpen(v ? e.id : null)} onDelete={onDelete} />)}
      </div>
    </section>
  ))
}

function Row({ e, tag, card, open, setOpen, onDelete }) {
  const x0 = useRef(null)
  const body = (
    <Link href={`/add?id=${e.id}`} className="between" style={{ flex: 1, gap: 8 }} onClick={ev => { if (open) { ev.preventDefault(); setOpen(false) } }}>
      <div className="col" style={{ gap: 4, minWidth: 0 }}>
        {tag && <Chip small name={tag.name} color={tag.color} />}
        <span style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.note || <span className="muted">No note</span>}</span>
      </div>
      <span className="num" style={{ fontSize: 16, fontWeight: 600, flex: 'none' }}>{inr(e.amount)}</span>
    </Link>
  )
  if (card) return <div className="card" style={{ borderRadius: 24, padding: 16, minHeight: 76, flexDirection: 'row', alignItems: 'center' }}>{body}</div>
  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}
      onTouchStart={ev => { x0.current = ev.touches[0].clientX }}
      onTouchEnd={ev => { const dx = ev.changedTouches[0].clientX - (x0.current ?? 0); if (dx < -50) setOpen(true); else if (dx > 30) setOpen(false) }}>
      {onDelete && <button type="button" aria-label={`Delete ${e.note || tag?.name || 'expense'}`} onClick={() => onDelete(e)} tabIndex={open ? 0 : -1}
        style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 88, background: 'var(--error-bg)', color: '#FFDAD6', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 12, fontWeight: 500 }}>
        <Icon name="trash" />Delete</button>}
      <div style={{ minHeight: 76, padding: 16, background: 'var(--card)', display: 'flex', alignItems: 'center', position: 'relative', transform: `translateX(${open ? -88 : 0}px)`, transition: 'transform .2s ease-out' }}>{body}</div>
    </div>
  )
}
