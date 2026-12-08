import { SignJWT, jwtVerify } from 'jose'

export const COOKIE = 'kharcha_token'
const MAX_AGE = 7 * 24 * 3600

function key() {
  const s = process.env.JWT_SECRET
  if (!s || s.length < 32) throw new Error('JWT_SECRET must be at least 32 characters')
  return new TextEncoder().encode(s)
}

export async function signToken(userId) {
  return new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(String(userId))
    .setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(key())
}

// Returns the user id, or null for a missing/invalid/expired token.
export async function verifyToken(token) {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] })
    return payload.sub || null
  } catch {
    return null
  }
}

export const cookieOptions = {
  httpOnly: true, sameSite: 'lax', path: '/', maxAge: MAX_AGE,
  secure: process.env.NODE_ENV === 'production',
}
