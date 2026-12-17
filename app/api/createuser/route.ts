import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { username, email, password, contact } = body

    if (!username || !email || !password) {
      return NextResponse.json(
        { error: 'username, email, and password are required' },
        { status: 400 }
      )
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const newUser = await db.users.create({
      data: {
        username,
        email,
        password: hashedPassword,
        contact: contact || null,
        status: 'A',
        role: 'reader',
      },
    })

    const { password: _, ...userWithoutPassword } = newUser

    return NextResponse.json(
      { message: 'User created successfully', user: userWithoutPassword },
      { status: 201 }
    )
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Username or email already exists' },
        { status: 409 }
      )
    }
    console.error('Create user error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}