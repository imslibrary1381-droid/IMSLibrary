import jwt from 'jsonwebtoken'

export type JwtPayload = {
  userId: number
  username: string
  role: string
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload
  } catch {
    return null
  }
}