'use client'
import { useCallback, useEffect, useState } from 'react'

// fetch wrapper: JSON in/out, throws Error(message) on failure, bounces to /login on 401.
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (res.status === 401 && !path.startsWith('/api/auth/login')) { window.location.href = '/login'; throw new Error('Not signed in') }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`)
  return data
}

export function useApi(path) {
  const [state, setState] = useState({ data: undefined, error: null })
  const load = useCallback(() => {
    if (!path) return
    api(path).then(data => setState({ data, error: null }), e => setState(s => ({ ...s, error: e.message })))
  }, [path])
  useEffect(load, [load])
  return { ...state, reload: load, setData: d => setState(s => ({ ...s, data: typeof d === 'function' ? d(s.data) : d })) }
}

// Today on this phone, as YYYY-MM-DD.
export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
