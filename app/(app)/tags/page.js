'use client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { Chip, Dot, Icon, Sheet } from '@/components/ui'
import { api, today, useApi } from '@/components/client'
import { COLORS, cleanTagName, groupOf, inr0, monthStart } from '@/lib/money'

function Tags() {
  const tags = useApi('/api/tags')
  const ex = useApi(`/api/expenses?from=${monthStart(today())}`)
  const params = useSearchParams(), router = useRouter()
  const [open, setOpen] = useState(params.get('new') === '1')

  const list = tags.data || []
  const sum = {}, count = {}
  for (const e of ex.data || []) { sum[e.tagId] = (sum[e.tagId] || 0) + e.amount; count[e.tagId] = (count[e.tagId] || 0) + 1 }
  const groups = {}
  for (const t of [...list].sort((a, b) => a.name.localeCompare(b.name))) {
    const g = groups[groupOf(t.name)] ||= { name: groupOf(t.name), color: t.color, total: 0, tags: [] }
    g.tags.push(t); g.total += sum[t.id] || 0
  }
  const sorted = Object.values(groups).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))

  return (
    <div className="page">
      <header className="head">
        <div><h1 className="h1">Tags</h1><p className="tiny" style={{ margin: 0 }}>Part before the last dash is the group · this month</p></div>
        <button type="button" className="btn sm" onClick={() => setOpen(true)}><Icon name="plus" />New tag</button>
      </header>
      {(tags.error || ex.error) && <p role="alert" className="error">{tags.error || ex.error}</p>}
      {!tags.data && !tags.error && <><div className="sk" style={{ height: 180 }} /><div className="sk" style={{ height: 130 }} /></>}
      {tags.data && !list.length && <section className="card" style={{ alignItems: 'center', textAlign: 'center', padding: 24 }}>
        <h2 className="h2">No tags yet</h2>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>Name tags as group-tag, like travel-bike or office-travel-uber. Everything before the last dash is the group, so tags that share it are grouped together.</p>
        <button type="button" className="btn" onClick={() => setOpen(true)}>Make your first tag</button>
      </section>}
      {sorted.map(g => (
        <section key={g.name} className="card" style={{ padding: 16, gap: 8 }}>
          <Link href={`/g/${g.name}`} className="between" style={{ minHeight: 44, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
            <div className="row" style={{ gap: 8 }}><Dot color={g.color} size={12} /><h2 className="h2">{g.name}</h2></div>
            <span className="num" style={{ fontSize: 16, fontWeight: 600 }}>{inr0(g.total)}</span>
          </Link>
          <div className="col divide">
            {g.tags.map(t => (
              <Link key={t.id} href={`/g/${t.name}?tag`} className="between" style={{ minHeight: 56, padding: '8px 0' }}>
                <div><span style={{ fontSize: 15 }}>{t.name.includes('-') ? t.name.slice(g.name.length + 1) : t.name}</span>
                  <span className="tiny num" style={{ display: 'block' }}>{count[t.id] || 0} {count[t.id] === 1 ? 'expense' : 'expenses'}</span></div>
                <div className="row" style={{ gap: 4 }}><span className="num" style={{ fontSize: 14, fontWeight: 600 }}>{inr0(sum[t.id] || 0)}</span><Icon name="right" size={16} style={{ color: 'var(--muted)' }} /></div>
              </Link>
            ))}
          </div>
        </section>
      ))}
      {open && <NewTag tags={list} onClose={() => setOpen(false)} onSaved={t => {
        tags.setData(d => [...(d || []).map(x => (groupOf(x.name) === groupOf(t.name) ? { ...x, color: t.color } : x)), t]); setOpen(false)
        if (params.get('back')) router.back() // came from Add expense: go straight back to it
      }} />}
    </div>
  )
}

// Name decides the group; colour belongs to the group, so an existing group's colour is preselected.
function NewTag({ tags, onClose, onSaved }) {
  const [name, setName] = useState('')
  const clean = cleanTagName(name), g = clean && groupOf(clean)
  const existing = tags.find(t => groupOf(t.name) === g)
  const [picked, setPicked] = useState(null)
  const color = picked || existing?.color || Object.keys(COLORS)[tags.length % 6]
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(e) {
    e.preventDefault()
    if (!clean) return setError('Give the tag a name, like food-office')
    setBusy(true); setError('')
    try { onSaved(await api('/api/tags', { method: 'POST', body: { name: clean, color } })) } catch (x) { setError(x.message); setBusy(false) }
  }
  return (
    <Sheet title="New tag" onClose={onClose}>
      <form onSubmit={save} className="col" style={{ gap: 16 }}>
        <label className="col" style={{ gap: 8 }}>
          <span className="label">Tag name</span>
          <input autoFocus value={name} onChange={e => { setName(e.target.value); setError('') }} placeholder="e.g. food-office" maxLength={40}
            autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`field${error ? ' bad' : ''}`} style={{ background: 'var(--card)' }} />
          <span className="tiny">Last part is the tag: office-travel-uber goes in office-travel</span>
        </label>
        {clean && <div className="between" style={{ background: 'var(--card)', borderRadius: 12, padding: '12px 16px', boxShadow: 'var(--sh-field)' }}>
          <span className="label">{existing ? 'Joins group' : 'Starts new group'}</span>
          <Chip name={g} color={color} />
        </div>}
        <div className="col" style={{ gap: 8 }}>
          <span className="label" id="gc">Group colour{existing ? ` (changes every ${g} tag)` : ''}</span>
          <div role="radiogroup" aria-labelledby="gc" className="between">
            {Object.entries(COLORS).map(([k, c]) => (
              <button key={k} type="button" role="radio" aria-checked={k === color} aria-label={c.name} onClick={() => setPicked(k)}
                style={{ width: 44, height: 44, borderRadius: 9999, background: c.dot, color: '#0B0E14', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `var(--sh-raised)${k === color ? ', 0 0 0 4px var(--raised), 0 0 0 6px var(--text)' : ''}` }}>
                {k === color && <Icon name="check" stroke={2.5} />}
              </button>
            ))}
          </div>
        </div>
        {error && <p role="alert" className="error" style={{ margin: 0 }}><Icon name="alert" size={16} />{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save tag'}</button>
      </form>
    </Sheet>
  )
}

export default function Page() { return <Suspense><Tags /></Suspense> }
