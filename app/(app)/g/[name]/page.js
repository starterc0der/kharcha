'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSearchParams } from 'next/navigation'
import { Suspense, use, useState } from 'react'
import { Chip, Dot, Header, Icon, Seg, Sheet, colorOf } from '@/components/ui'
import { api, today, useApi } from '@/components/client'
import { addMonths, cleanTagName, fmtDay, groupOf, inr, inr0, monthStart, summarize } from '@/lib/money'
import { DayList } from '@/components/DayList'

const RANGES = ['Week', 'Month', '3M', '6M', '1Y']

// One group (/g/travel: every travel-* tag) or, with ?tag, one tag (/g/travel-bike?tag).
export default function Page({ params }) { return <Suspense><Detail params={params} /></Suspense> }

function Detail({ params }) {
  const name = decodeURIComponent(use(params).name)
  const isTag = useSearchParams().has('tag')
  const day = today()
  const tags = useApi('/api/tags')
  const ex = useApi(`/api/expenses?from=${addMonths(monthStart(day), -11)}`) // covers 1Y (4 quarters) and the 6-month trend
  const [range, setRange] = useState('Month')
  const [confirm, setConfirm] = useState(false)
  const [newName, setNewName] = useState(null) // non-null while the rename sheet is open
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  if (tags.error || ex.error) return <div className="page"><Header title={name} back="/tags" /><p role="alert" className="error">{tags.error || ex.error}</p></div>
  if (!tags.data || !ex.data) return <div className="page" aria-busy="true"><Header title={name} back="/tags" /><div className="sk" style={{ height: 100 }} /><div className="sk" style={{ height: 180 }} /></div>

  const mine = tags.data.filter(t => (isTag ? t.name === name : groupOf(t.name) === name))
  if (!mine.length) return <div className="page"><Header title={name} back="/tags" /><p className="muted">No tag or group called {name}.</p></div>
  const ids = new Set(mine.map(t => t.id)), color = mine[0].color, c = colorOf(color)
  const own = ex.data.filter(e => ids.has(e.tagId))
  const s = summarize(own, mine, range, day)
  const trend = summarize(own, mine, '6M', day).bars
  const max = Math.max(1, ...trend.map(b => b.total))
  const inRange = own.filter(e => e.day >= s.from)
  // Only a single tag can be deleted here; a group page ("travel") shows several tags.
  const single = isTag || (mine.length === 1 && mine[0].name === name) ? mine[0] : null
  const moveTo = newName != null && cleanTagName(newName) && groupOf(cleanTagName(newName)) !== groupOf(single?.name || '') ? groupOf(cleanTagName(newName)) : null
  async function rename(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try { const t = await api(`/api/tags/${single.id}`, { method: 'PUT', body: { name: newName } }); setNewName(null); setBusy(false); tags.reload(); router.replace(`/g/${t.name}?tag`) }
    catch (x) { setError(x.message); setBusy(false) }
  }
  async function remove() {
    setBusy(true); setError('')
    try { await api(`/api/tags/${single.id}`, { method: 'DELETE' }); router.push('/tags') } catch (x) { setError(x.message); setBusy(false) }
  }

  return (
    <div className="page">
      <header className="head bar">
        <Link href="/tags" aria-label="Back" className="round"><Icon name="back" /></Link>
        <div className="row" style={{ gap: 8, minWidth: 0 }}><Dot color={color} size={12} /><h1 className="h1" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</h1></div>
      </header>
      <section className="card" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div><span className="label" style={{ display: 'block' }}>Total spent</span><p className="big" style={{ fontSize: 'clamp(24px, 7.5vw, 28px)', lineHeight: '32px', letterSpacing: '-.5px', marginTop: 4 }}>{inr0(s.total)}</p></div>
        <div style={{ textAlign: 'right' }}><span className="label" style={{ display: 'block' }}>Average</span><span className="num" style={{ fontSize: 18, fontWeight: 600, color: c.fg }}>{inr0(s.avg)}/day</span></div>
      </section>
      <Seg label="Date range" options={RANGES} value={range} onChange={setRange} />
      <section className="card">
        <div className="between"><h2 className="h2">Monthly trend</h2><span className="label num" style={{ color: c.fg }}>{trend.at(-1).label} · {inr0(trend.at(-1).total)}</span></div>
        <div className="bars" style={{ gridTemplateColumns: 'repeat(6, minmax(0,1fr))', columnGap: 8, height: 96 }}>
          {trend.map((b, i) => (
            <div key={b.from} className="col" style={{ alignItems: 'center', justifyContent: 'flex-end', gap: 8, height: 96 }} role="img" aria-label={`${b.full}: ${inr0(b.total)}`}>
              <div className="b" style={{ height: `${Math.max(4, (b.total / max) * 64)}px`, ...(i === 5 && { background: c.dot, boxShadow: '0 6px 12px -2px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.45)' }) }} />
              <span className="tiny" style={{ color: i === 5 ? 'var(--text)' : undefined }}>{b.label}</span>
            </div>
          ))}
        </div>
      </section>
      {!isTag && mine.length > 1 && <section className="card">
        <h2 className="h2">Tags in {name}</h2>
        <div className="col" style={{ gap: 8 }}>
          {mine.map(t => ({ ...t, total: s.tags.find(x => x.id === t.id)?.total || 0 })).sort((a, b) => b.total - a.total).map(t => (
            <Link key={t.id} href={`/g/${t.name}?tag`} className="between" style={{ minHeight: 48 }}>
              <Chip name={t.name} color={t.color} />
              <div style={{ textAlign: 'right', flex: 'none' }}><span className="num" style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>{inr0(t.total)}</span>
                <span className="tiny num">{s.total ? Math.round((t.total / s.total) * 100) : 0}%</span></div>
            </Link>
          ))}
        </div>
      </section>}
      {inRange.length ? <DayList expenses={inRange} tags={tags.data} cards />
        : <p className="muted" style={{ margin: 0, fontSize: 14, textAlign: 'center' }}>Nothing in {name} since {fmtDay(s.from, { day: 'numeric', month: 'short' })}.</p>}
      {single && <div className="row" style={{ gap: 8, marginTop: 8 }}>
        <button type="button" className="btn ghost" style={{ flex: 1 }} onClick={() => { setNewName(single.name); setError('') }}>Rename</button>
        <button type="button" className="btn ghost" style={{ flex: 1, color: 'var(--error)' }} onClick={() => { setConfirm(true); setError('') }}><Icon name="trash" />Delete tag</button>
      </div>}
      {newName != null && <Sheet title={`Rename ${single.name}`} onClose={() => setNewName(null)}>
        <form onSubmit={rename} className="col" style={{ gap: 16 }}>
          <label className="col" style={{ gap: 8 }}>
            <span className="label">New name</span>
            <input autoFocus value={newName} onChange={e => { setNewName(e.target.value); setError('') }} maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false}
              className={`field${error ? ' bad' : ''}`} style={{ background: 'var(--card)' }} />
            <span className="tiny">{moveTo ? `Moves to the ${moveTo} group` : 'Stays in this group'}. Its {single.count} {single.count === 1 ? 'expense keeps' : 'expenses keep'} this tag.</span>
          </label>
          {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save name'}</button>
        </form>
      </Sheet>}
      {confirm && <Sheet title={`Delete ${single.name}?`} onClose={() => setConfirm(false)}>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>
          {single.count ? `This also deletes its ${single.count} ${single.count === 1 ? 'expense' : 'expenses'} (${inr(single.total)} in total) from your history and dashboard. ` : 'It has no expenses. '}This can&apos;t be undone.
        </p>
        {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
        <button type="button" className="btn danger" disabled={busy} onClick={remove}><Icon name="trash" />{busy ? 'Deleting…' : single.count ? `Delete tag and ${single.count} ${single.count === 1 ? 'expense' : 'expenses'}` : 'Delete tag'}</button>
        <button type="button" className="btn ghost" onClick={() => setConfirm(false)}>Cancel</button>
      </Sheet>}
    </div>
  )
}

