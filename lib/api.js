import mongoose from 'mongoose'
import { cookies } from 'next/headers'
import { db } from './db.js'
import { COOKIE, verifyToken } from './auth.js'

export const json = (data, status = 200) => Response.json(data, { status })
export const fail = (status, error) => json({ error }, status)

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

export const oid = v => {
  if (!mongoose.isValidObjectId(v)) throw new HttpError(404, 'Not found')
  return new mongoose.Types.ObjectId(String(v))
}

export async function body(req) {
  try { return await req.json() } catch { throw new HttpError(400, 'Invalid JSON') }
}

// Wraps a route handler: connects the DB, resolves the signed-in user id, maps errors to JSON.
export function route(handler, { auth = true } = {}) {
  return async (req, ctx) => {
    try {
      await db()
      let userId = null
      if (auth) {
        const sub = await verifyToken((await cookies()).get(COOKIE)?.value)
        if (!sub) return fail(401, 'Not signed in')
        userId = oid(sub)
      }
      return await handler(req, { userId, params: (await ctx?.params) || {} })
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.message)
      if (e?.name === 'ValidationError' || e?.name === 'CastError') return fail(400, e.message)
      console.error(e)
      return fail(500, 'Server error')
    }
  }
}

// Number in [min, max] or the fallback; used to sanitise client input.
export function num(v, min, max, fallback = 0) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}
