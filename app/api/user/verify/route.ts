import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { rateLimit } from '@/lib/rateLimit';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);
const USER_COOKIE = 'user_session';
const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;

export async function GET() {
  try {
    await connectDB();

    // Only list active (non-deleted) drivers
    const users = await User.find({ deletedAt: null }, { _id: 1, name: 1 })
      .sort({ name: 1 })
      .lean();

    return NextResponse.json(
      { users },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const { allowed, retryAfter } = rateLimit(`user-login:${ip}`, 15, 15 * 60 * 1000);

  if (!allowed) {
    return NextResponse.json({ error: `Too many attempts. Try again in ${retryAfter}s` }, { status: 429 });
  }

  try {
    const { userId, password } = await request.json();

    if (!userId || !password) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }
    if (typeof password !== 'string' || password.length > 128) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }
    if (!userId.match(/^[0-9a-fA-F]{24}$/)) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    await connectDB();

    // Exclude soft-deleted drivers — they cannot log in
    const user = await User.findOne({ _id: userId, deletedAt: null })
      .select('name password')
      .lean();

    const dummyHash = '$2b$12$invalidhashfortimingprotectiononly000000000000000000000';
    const isMatch = await bcrypt.compare(password, user?.password ?? dummyHash);

    if (!user || !isMatch) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const token = await new SignJWT({ userId: user._id.toString(), name: user.name })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('30d')
      .sign(JWT_SECRET);

    const response = NextResponse.json({ success: true, name: user.name });
    response.cookies.set(USER_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: THIRTY_DAYS_SECONDS,
      path: '/',
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(USER_COOKIE);
  return response;
}