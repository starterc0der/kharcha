'use client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Chip, Icon, Sheet, TagGrid } from '@/components/ui'
import { api, today, useApi } from '@/components/client'
import { addDays, fmtDay, inr } from '@/lib/money'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back']

// Typed keypad text -> "₹1,240.5" as the user types it.
const show = a => { const [w, d] = (a || '0').split('.'); return '₹' + Number(w || 0).toLocaleString('en-IN') + (d !== undefined ? '.' + d : '') }

function AddExpense() {
  const router = useRouter()
  const editId = useSearchParams().get('id')
  const tags = useApi('/api/tags')
  const [amount, setAmount] = useState('')
  const [tagId, setTagId] = useState(null)
  const [day, setDay] = useState(today())
  const [note, setNote] = useState('')
  const [mode, setMode] = useState('online')
  const [sheet, setSheet] = useState(false)
  const [saved, setSaved] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDel, setConfirmDel] = useState(false)
  const picker = useRef(null)

  useEffect(() => {
    if (!editId) return
    api(`/api/expenses/${editId}`).then(e => { setAmount(String(e.amount / 100)); setTagId(e.tagId); setDay(e.day); setNote(e.note); setMode(e.mode || 'online') }, e => setError(e.message))
  }, [editId])
  useEffect(() => { if (!editId && !tagId && tags.data?.length) setTagId(tags.data[0].id) }, [tags.data, tagId, editId])

  function press(k) {
    setError('')
    setAmount(a => {
      if (k === 'back') return a.slice(0, -1)
      if (k === '.') return a.includes('.') ? a : (a || '0') + '.'
      if (a.includes('.') && a.split('.')[1].length >= 2) return a // paise: two decimals at most
      if (a === '0') return k
      return a.replace('.', '').length < 8 ? a + k : a
    })
  }

  async function save() {
    if (!(Number(amount) > 0)) return setError('Enter an amount above ₹0')
    if (!tagId) return setError('Pick a tag')
    setBusy(true); setError('')
    try {
      const body = { amount, tagId, day, note, mode }
      const [e] = editId ? [await api(`/api/expenses/${editId}`, { method: 'PUT', body })] : await api('/api/expenses', { method: 'POST', body })
      if (editId) return router.back()
      setSaved(e)
    } catch (x) { setError(x.message) } finally { setBusy(false) }
  }
  async function remove() {
    setBusy(true)
    try { await api(`/api/expenses/${editId}`, { method: 'DELETE' }); router.back() } catch (x) { setError(x.message); setBusy(false); setConfirmDel(false) }
  }

  const y = addDays(today(), -1), isToday = day === today(), isYday = day === y
  const dayLabel = isToday ? 'Today' : isYday ? 'Yesterday' : fmtDay(day)
  const list = tags.data || []
  const tag = list.find(x => x.id === tagId)
  const recent = [tag, ...list.filter(x => x.id !== tagId)].filter(Boolean).slice(0, 3)

  if (saved) {
    const st = list.find(x => x.id === saved.tagId)
    return (
      <div className="page full" style={{ minHeight: '100dvh', justifyContent: 'center' }}>
        <section className="card" role="status" style={{ alignItems: 'center', textAlign: 'center', gap: 16, padding: 24 }}>
          <div className="round" style={{ width: 56, height: 56, background: 'var(--ok-bg)', color: 'var(--ok)' }}><Icon name="check" size={28} /></div>
          <div><span className="label" style={{ color: 'var(--ok)' }}>Saved</span>
            <p className="big" style={{ fontSize: 28, lineHeight: '32px', marginTop: 4 }}>{inr(saved.amount)}</p>
            <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>{st?.name} · {saved.mode} · {dayLabel}</p></div>
          <div className="col" style={{ gap: 8, width: '100%', marginTop: 8 }}>
            <button type="button" className="btn" onClick={() => { setSaved(null); setAmount(''); setNote('') }}>Add another</button>
            <Link href="/" className="btn ghost">Back to Home</Link>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="page full" style={{ gap: 'clamp(8px, 1.8dvh, 20px)' }}>
      <header style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto minmax(0,1fr)', alignItems: 'center', gap: 8 }}>
        <button type="button" aria-label="Close" className="round" onClick={() => router.back()}><Icon name="close" /></button>
        <h1 className="h2" style={{ fontSize: 18 }}>{editId ? 'Edit expense' : 'Add expense'}</h1>
        {editId ? <button type="button" className="link" style={{ justifySelf: 'end', color: 'var(--error)' }} onClick={() => setConfirmDel(true)}>Delete</button>
          : <Link href="/bulk" className="link" style={{ justifySelf: 'end' }}>Bulk add</Link>}
      </header>

      <section className="col" style={{ alignItems: 'center', textAlign: 'center' }} aria-live="polite">
        <span className="label">Amount</span>
        <p className="big" style={{ fontSize: 44, lineHeight: '48px', letterSpacing: '-1px', marginTop: 4, color: amount ? 'var(--text)' : 'var(--hint)' }}>{show(amount)}</p>
      </section>

      <section className="col" style={{ gap: 8 }}>
        <span className="label">{list.length ? 'Recent tags' : 'Tags'}</span>
        <div className="row noscroll" style={{ gap: 8, overflowX: 'auto' }}>
          {recent.map(x => <Chip key={x.id} name={x.name} color={x.color} on={x.id === tagId} onClick={() => { setTagId(x.id); setError('') }} />)}
          {list.length ? <button type="button" className="chip tap" onClick={() => setSheet(true)} style={{ background: 'var(--raised)', color: 'var(--text)', boxShadow: 'var(--sh-raised)', padding: '0 16px 0 12px', gap: 4 }}>
            <Icon name="right" size={16} />All tags</button>
            : tags.data && <Link href="/tags?new=1&back=1" className="chip tap" style={{ background: 'var(--raised)', color: 'var(--text)', boxShadow: 'var(--sh-raised)', gap: 4 }}><Icon name="plus" size={16} />Make your first tag</Link>}
        </div>
      </section>

      <section className="col" style={{ gap: 'clamp(8px, 1.5dvh, 12px)' }}>
        <div className="row noscroll" style={{ gap: 8, overflowX: 'auto' }}>
          <button type="button" className="pill" aria-pressed={isToday} onClick={() => setDay(today())}>Today</button>
          <button type="button" className="pill" aria-pressed={isYday} onClick={() => setDay(y)}>Yesterday</button>
          <button type="button" className="pill" aria-pressed={!isToday && !isYday} onClick={() => { try { picker.current.showPicker() } catch { picker.current.focus() } }}>
            <Icon name="calendar" size={16} />{!isToday && !isYday ? fmtDay(day) : 'Pick a date'}</button>
          <input ref={picker} type="date" aria-label="Pick a date" max={today()} value={day} onChange={e => e.target.value && setDay(e.target.value)}
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }} />
        </div>
        <div className="row" style={{ gap: 8 }}>
          <label style={{ flex: 1, minWidth: 0 }}><span className="sr">Note</span>
            <input type="text" value={note} onChange={e => setNote(e.target.value)} maxLength={120} placeholder="Add a note" className="field" style={{ borderRadius: 16, background: 'var(--card)' }} /></label>
          <div role="group" aria-label="Paid by" className="row" style={{ gap: 8 }}>
            {['cash', 'online'].map(m => <button key={m} type="button" className="pill" aria-pressed={mode === m} onClick={() => setMode(m)}>{m === 'cash' ? 'Cash' : 'Online'}</button>)}
          </div>
        </div>
      </section>

      <section aria-label="Numeric keypad" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
        {KEYS.map(k => (
          <button key={k} type="button" aria-label={k === 'back' ? 'Delete' : k} onClick={() => press(k)} className="big"
            style={{ minHeight: 'clamp(40px, 6.5dvh, 52px)', borderRadius: 16, background: 'var(--card)', boxShadow: 'var(--sh-raised)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 600 }}>
            {k === 'back' ? <Icon name="backspace" size={24} /> : k}
          </button>
        ))}
      </section>

      {error && <p role="alert" className="error" style={{ margin: 0, justifyContent: 'center' }}><Icon name="alert" size={16} />{error}</p>}
      <button type="button" className="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : editId ? 'Save changes' : 'Save expense'}</button>

      {sheet && <Sheet title="All tags" onClose={() => setSheet(false)}>
        <TagGrid tags={list} value={tagId} onPick={x => { setTagId(x.id); setSheet(false); setError('') }} />
        <Link href="/tags?new=1&back=1" className="btn ghost"><Icon name="plus" />New tag</Link>
      </Sheet>}
      {confirmDel && <Sheet title="Delete this expense?" onClose={() => setConfirmDel(false)}>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>{show(amount)} · {tag?.name} · {dayLabel}. This can&apos;t be undone.</p>
        <button type="button" className="btn danger" disabled={busy} onClick={remove}><Icon name="trash" />Delete</button>
        <button type="button" className="btn ghost" onClick={() => setConfirmDel(false)}>Cancel</button>
      </Sheet>}
    </div>
  )
}

export default function Page() { return <Suspense><AddExpense /></Suspense> }
