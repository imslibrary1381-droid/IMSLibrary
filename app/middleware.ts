import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth'

const protectedPaths = ['/createuser', '/createbook', '/profile', '/add-chapter']

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname

  const isProtected = protectedPaths.some((p) => path.startsWith(p))

  if (!isProtected) return NextResponse.next()

  const token = request.cookies.get('token')?.value

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const payload = verifyToken(token)

  if (!payload) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/createuser/:path*', '/createbook/:path*', '/profile/:path*', '/add-chapter/:path*'],
}