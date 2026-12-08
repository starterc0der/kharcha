'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Chip, Dot, Icon, Seg, colorOf } from '@/components/ui'
import { today, useApi } from '@/components/client'
import { fmtDay, inr0, rangeOf, summarize } from '@/lib/money'

const RANGES = ['Week', 'Month', '3M', '6M', '1Y']

export default function Home() {
  const day = today()
  // One fetch covers the widest range (1Y) and the year before it, for the "vs previous" figure.
  const ex = useApi(`/api/expenses?from=${rangeOf('1Y', day).prevFrom}`)
  const tags = useApi('/api/tags')
  const [range, setRange] = useState('Month')
  const [sel, setSel] = useState(null)

  const header = (
    <header className="head">
      <div className="row" style={{ gap: 12, minWidth: 0 }}>
        <img src="/logo.svg" alt="" width={40} height={40} style={{ borderRadius: 10, flex: 'none' }} />
        <div><p className="label">{fmtDay(day)}</p><h1 className="h1">kharcha</h1></div>
      </div>
      <button type="button" className="link" onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login' }}>Sign out</button>
    </header>
  )
  if (ex.error || tags.error) return <div className="page">{header}<p role="alert" className="error">{ex.error || tags.error}</p></div>
  if (!ex.data || !tags.data) return <div className="page" aria-busy="true">{header}<div className="sk" style={{ height: 100 }} /><div className="sk" style={{ height: 52 }} /><div className="sk" style={{ height: 200 }} /></div>

  if (!ex.data.length) return (
    <div className="page" style={{ minHeight: '100dvh' }}>
      {header}
      <section className="card" style={{ alignItems: 'center', textAlign: 'center', gap: 16, padding: 24, margin: 'auto 0' }}>
        <div className="round raised" style={{ width: 48, height: 48, color: 'var(--muted)' }}><Icon name="wallet" size={24} /></div>
        <div><h2 className="h2" style={{ fontSize: 18 }}>No spends logged yet</h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>Add your first ₹ expense or back-fill a past week.</p></div>
        <div className="col" style={{ gap: 8, width: '100%', marginTop: 4 }}>
          <Link href="/add" className="btn">Add first expense</Link>
          <Link href="/bulk" className="btn ghost">Bulk add past week</Link>
        </div>
      </section>
    </div>
  )

  const s = summarize(ex.data, tags.data, range, day)
  const sumOf = from => ex.data.reduce((a, e) => a + (e.day >= from && e.day <= day ? e.amount : 0), 0)
  const max = Math.max(1, ...s.bars.map(b => b.total))
  const pick = sel != null && sel < s.bars.length ? sel : s.bars.length - 1
  const many = s.bars.length > 12
  const lower = s.change != null && s.change <= 0

  return (
    <div className="page">
      {header}
      <section className="card" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', rowGap: 16 }}>
        <div><span className="label">Spent today</span><p className="big" style={{ fontSize: 'clamp(26px, 8.5vw, 32px)', lineHeight: '36px', letterSpacing: '-.75px', marginTop: 4 }}>{inr0(sumOf(day))}</p></div>
        <div className="row" style={{ gap: 16, textAlign: 'right', alignItems: 'flex-start' }}>
          {[['This week', rangeOf('Week', day).from], ['This month', rangeOf('Month', day).from]].map(([k, from]) => (
            <div key={k}><span className="tiny" style={{ display: 'block' }}>{k}</span><span className="num" style={{ fontSize: 16, fontWeight: 600 }}>{inr0(sumOf(from))}</span></div>
          ))}
        </div>
      </section>

      <Seg label="Date range" options={RANGES} value={range} onChange={r => { setRange(r); setSel(null) }} />

      <section className="card" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div><span className="label">Daily average</span>
          <p className="big" style={{ fontSize: 'clamp(24px, 7.5vw, 28px)', lineHeight: '32px', letterSpacing: '-.5px', marginTop: 4 }}>{inr0(s.avg)}<span className="muted" style={{ fontFamily: 'var(--body)', fontSize: 14, fontWeight: 400, letterSpacing: 0 }}>/day</span></p></div>
        {s.change != null && <span className="chip num" style={{ minHeight: 32, background: lower ? 'var(--ok-bg)' : '#3A1E12', color: lower ? '#6EE7B7' : '#FDBA8C' }}>
          <Icon name={lower ? 'down' : 'up'} size={14} stroke={2.4} />{Math.abs(Math.round(s.change * 100))}% vs prev</span>}
      </section>

      <section className="card">
        <h2 className="h2">Cash vs online</h2>
        <div className="row" style={{ gap: 16 }}>
          {[['Cash', s.modes.cash, 'var(--ok)'], ['Online', s.modes.online, 'var(--accent)']].map(([k, v, c]) => (
            <div key={k} style={{ flex: 1 }}><span className="label" style={{ color: c }}>{k}</span>
              <p className="num" style={{ margin: '4px 0 0', fontSize: 18, fontWeight: 600 }}>{inr0(v)}</p>
              <span className="tiny num">{s.total ? Math.round((v / s.total) * 100) : 0}% · {inr0(v / s.days)}/day</span></div>
          ))}
        </div>
        <div className="meter" style={{ display: 'flex' }}><div style={{ width: `${s.total ? (s.modes.cash / s.total) * 100 : 0}%`, background: 'var(--ok)' }} /><div style={{ width: `${s.total ? (s.modes.online / s.total) * 100 : 0}%`, background: 'var(--accent)' }} /></div>
        {s.total > s.modes.cash + s.modes.online && <span className="tiny num">{inr0(s.total - s.modes.cash - s.modes.online)} older spends not marked cash or online</span>}
      </section>

      <section className="card">
        <div className="between">
          <h2 className="h2">{range === 'Week' || range === 'Month' ? 'Daily spend' : 'Monthly spend'}</h2>
          <span className="label num" style={{ color: 'var(--accent)' }}>{s.bars[pick].full} · {inr0(s.bars[pick].total)}</span>
        </div>
        <div className="bars" style={{ gridTemplateColumns: `repeat(${s.bars.length}, minmax(0, 1fr))`, columnGap: many ? 3 : 8, height: 112 }}>
          {s.bars.map((b, i) => (
            <button key={b.from} type="button" onClick={() => setSel(i)} aria-label={`${b.full}: ${inr0(b.total)}`} aria-pressed={i === pick} style={{ height: 112 }}>
              <div className="b" style={{ height: `${Math.max(4, (b.total / max) * 80)}px`, ...(i === pick && { background: 'var(--accent)', boxShadow: '0 6px 12px -2px rgba(80,143,248,.4), inset 0 1px 0 rgba(255,255,255,.45)' }) }} />
              <span className="tiny" style={{ color: i === pick ? 'var(--text)' : undefined, visibility: !many || i % 5 === 0 || i === pick ? 'visible' : 'hidden' }}>{b.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="between"><h2 className="h2">By group</h2><span className="label num">{inr0(s.total)}</span></div>
        {s.groups.length ? <div className="col" style={{ gap: 8 }}>
          {s.groups.map(g => (
            <Link key={g.name} href={`/g/${g.name}`} className="col" style={{ gap: 8, padding: '4px 0', minHeight: 44 }}>
              <div className="between">
                <div className="row" style={{ gap: '0 8px', flexWrap: 'wrap', minWidth: 0 }}><Dot color={g.color} /><span style={{ fontSize: 14, fontWeight: 600 }}>{g.name}</span>
                  <span className="tiny num" style={{ whiteSpace: 'nowrap' }}>{Math.round(g.share * 100)}% · {inr0(g.perDay)}/day</span></div>
                <span className="num" style={{ fontSize: 14, fontWeight: 600, flex: 'none' }}>{inr0(g.total)}</span>
              </div>
              <div className="meter"><div style={{ width: `${g.share * 100}%`, background: colorOf(g.color).dot }} /></div>
            </Link>
          ))}
        </div> : <p className="muted" style={{ margin: 0, fontSize: 14 }}>Nothing spent in this range.</p>}
      </section>

      {s.tags.length > 0 && <section className="card">
        <h2 className="h2">Top tags</h2>
        <div className="col divide">
          {s.tags.slice(0, 3).map(t => (
            <Link key={t.id} href={`/g/${t.name}?tag`} className="between" style={{ minHeight: 52 }}>
              <Chip name={t.name} color={t.color} />
              <div style={{ textAlign: 'right', flex: 'none' }}><span className="num" style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>{inr0(t.total)}</span><span className="tiny num">{inr0(t.perDay)}/day</span></div>
            </Link>
          ))}
        </div>
        <Link href="/history" className="link" style={{ justifyContent: 'center', gap: 4 }}>View all in History<Icon name="right" size={16} /></Link>
      </section>}
    </div>
  )
}
