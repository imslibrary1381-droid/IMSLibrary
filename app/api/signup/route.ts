import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

/**
 * Automatically generates a unique YouTube-style handle for a user
 * Example: "Muhammad Hassan" -> "@muhammadhassan"
 */
async function generateUniqueHandle(baseUsername: string): Promise<string> {
  // 1. Clean the name: lowercase and remove spaces or special symbols
  const cleanBase = baseUsername.toLowerCase().replace(/[^a-z0-9]/g, "");
  
  // 2. Prefix with the handle symbol '@'
  const handlePrefix = "@" + cleanBase;
  
  let uniqueHandle = handlePrefix;
  let isUnique = false;
  let suffix = 1;

  // 3. Keep looping and incrementing if the handle is already taken by someone else
  while (!isUnique) {
    const existingUser = await db.users.findUnique({
      where: { username_handle: uniqueHandle } // 🎯 Matches your schema property
    });

    if (!existingUser) {
      isUnique = true; // Totally unique and free to use!
    } else {
      // Collision found! Append incrementing number suffix (e.g., @muhammadhassan1)
      uniqueHandle = `${handlePrefix}${suffix}`;
      suffix++;
    }
  }

  return uniqueHandle;
}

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

    // 🎯 1. Automatically calculate the unique handle
    const uniqueHandle = await generateUniqueHandle(username);

    const hashedPassword = await bcrypt.hash(password, 10)

    // 🎯 2. Create the record inside your database table
    const newUser = await db.users.create({
      data: {
        username,
        email,
        password: hashedPassword,
        contact: contact || null,
        status: 'A',
        role: 'reader',
        username_handle: uniqueHandle, // 🎯 Saves perfectly as '@muhammadhassan' or '@muhammadhassan1'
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
        { error: 'Email or handle already exists' },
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