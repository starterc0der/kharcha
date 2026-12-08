import { NextResponse } from 'next/server'
import { COOKIE, verifyToken } from './lib/auth.js'

// Page guard: signed-out visitors go to /login, signed-in ones skip it.
// API routes check the token themselves (lib/api.js), so they are not matched here.
export async function proxy(req) {
  const signedIn = !!(await verifyToken(req.cookies.get(COOKIE)?.value))
  const onLogin = req.nextUrl.pathname === '/login'
  if (!signedIn && !onLogin) return NextResponse.redirect(new URL('/login', req.url))
  if (signedIn && onLogin) return NextResponse.redirect(new URL('/', req.url))
  return NextResponse.next()
}

// paths with a dot are public files (logo, icons, manifest.webmanifest): never redirect them to /login
export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] }
