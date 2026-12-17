import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyToken } from '@/lib/auth'

// GET: fetch current logged-in user's info
export async function GET(req: NextRequest) {
  const token = req.cookies.get('token')?.value
  if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const payload = verifyToken(token)
  if (!payload) return NextResponse.json({ error: 'Invalid token' }, { status: 401 })

  const user = await db.users.findUnique({
    where: { id: payload.userId },
    select: { id: true, username: true, email: true, contact: true, role: true },
  })

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  return NextResponse.json({ user })
}

// PUT: update username, email, contact
export async function PUT(req: NextRequest) {
  const token = req.cookies.get('token')?.value
  if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const payload = verifyToken(token)
  if (!payload) return NextResponse.json({ error: 'Invalid token' }, { status: 401 })

  try {
    const { username, email, contact } = await req.json()

    if (!username || !email) {
      return NextResponse.json({ error: 'Username and email are required' }, { status: 400 })
    }

    const updatedUser = await db.users.update({
      where: { id: payload.userId },
      data: {
        username,
        email,
        contact: contact || null,
        updated_at: new Date(),
      },
      select: { id: true, username: true, email: true, contact: true, role: true },
    })

    return NextResponse.json({ message: 'Profile updated successfully', user: updatedUser })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Username or email already taken' }, { status: 409 })
    }
    console.error('Profile update error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}