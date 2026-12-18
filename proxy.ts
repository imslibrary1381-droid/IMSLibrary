import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth'

const protectedPaths = ['/workspace', '/profile', '/createuser']

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  const isProtected = protectedPaths.some(
    (p) => path === p || path.startsWith(p + '/')
  )

  if (!isProtected) return NextResponse.next()

  const token = request.cookies.get('token')?.value
  const payload = token ? verifyToken(token) : null

  if (!payload) {
    const response = NextResponse.redirect(new URL('/login', request.url))
    if (token) response.cookies.delete('token') // remove the bad cookie
    return response
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/workspace/:path*', '/profile/:path*', '/createuser/:path*'],
}