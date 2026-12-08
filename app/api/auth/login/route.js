import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'
import { Users } from '@/lib/models'
import { route, body, json, fail } from '@/lib/api'
import { signToken, COOKIE, cookieOptions } from '@/lib/auth'

const MAX_FAILS = 5, LOCK_MS = 15 * 60e3
// Burns the same bcrypt time for unknown emails so response time doesn't reveal which exist.
const DUMMY = bcrypt.hashSync('not-a-real-password', 10)

export const POST = route(async req => {
  const { email, password } = await body(req)
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) return fail(400, 'Email and password are required')
  const user = await Users.findOne({ email: email.trim().toLowerCase() })
  if (user?.lockedUntil > new Date()) return fail(429, 'Too many attempts. Try again in 15 minutes.')
  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY)
  if (!user || !ok) {
    if (user) {
      user.failedLogins += 1
      if (user.failedLogins >= MAX_FAILS) { user.failedLogins = 0; user.lockedUntil = new Date(Date.now() + LOCK_MS) }
      await user.save()
    }
    return fail(401, 'Wrong email or password')
  }
  user.failedLogins = 0
  user.lockedUntil = null
  await user.save()
  ;(await cookies()).set(COOKIE, await signToken(user._id), cookieOptions)
  return json({ ok: true })
}, { auth: false })
