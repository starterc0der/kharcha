'use client'
import { useState } from 'react'
import { Icon } from '@/components/ui'
import { api } from '@/components/client'

export default function Login() {
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError('')
    try {
      await api('/api/auth/login', { method: 'POST', body: { email: f.get('email'), password: f.get('password') } })
      window.location.href = '/'
    } catch (err) { setError(err.message); setBusy(false) }
  }

  return (
    <div className="page full" style={{ minHeight: '100dvh', justifyContent: 'center' }}>
      <form onSubmit={submit} className="card" style={{ borderRadius: 36, padding: 24, gap: 24 }}>
        <header className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 8 }}>
          <div className="big" style={{ width: 48, height: 48, borderRadius: 16, background: 'var(--raised2)', boxShadow: 'var(--sh-raised)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', fontSize: 22, fontWeight: 600 }}>₹</div>
          <h1 className="big" style={{ fontSize: 28, lineHeight: '32px', letterSpacing: '-.5px' }}>kharcha</h1>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>Personal daily spend tracker</p>
        </header>
        <div className="col" style={{ gap: 16 }}>
          <label className="col" style={{ gap: 8 }}>
            <span className="label">Email</span>
            <input name="email" type="email" autoComplete="username" required placeholder="you@domain.com" className="field" />
          </label>
          <label className="col" style={{ gap: 8 }}>
            <span className="label">Password</span>
            <span style={{ position: 'relative', display: 'block' }}>
              <input name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required placeholder="Enter your password"
                className={`field${error ? ' bad' : ''}`} style={{ paddingRight: 48 }} aria-invalid={!!error} aria-describedby={error ? 'err' : undefined} />
              <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(s => !s)}
                style={{ position: 'absolute', right: 0, top: 0, width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
                <Icon name={show ? 'eyeOff' : 'eye'} />
              </button>
            </span>
            {error && <span id="err" role="alert" className="error"><Icon name="alert" size={16} />{error}</span>}
          </label>
          <button className="btn" disabled={busy} style={{ marginTop: 8 }}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </div>
      </form>
      <p className="tiny" style={{ textAlign: 'center', margin: 0 }}>Single-user · Private to you</p>
    </div>
  )
}
