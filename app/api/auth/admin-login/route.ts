import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { signAdminToken, COOKIE_NAME } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import Admin from '@/models/Admin';
import { rateLimit } from '@/lib/rateLimit';

const FIFTEEN_DAYS_SECONDS = 60 * 60 * 24 * 15;

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const { allowed, retryAfter } = rateLimit(`admin-login:${ip}`, 10, 15 * 60 * 1000);

  if (!allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${retryAfter}s` },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    );
  }

  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password required' }, { status: 400 });
    }
    if (
      typeof username !== 'string' || typeof password !== 'string' ||
      username.length > 50 || password.length > 128
    ) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }

    await connectDB();

    // Fetch from DB
    const admin = await Admin.findOne({ username }).select('password').lean();

    // Always run bcrypt even if admin not found — prevents timing attacks
    const dummyHash = '$2b$12$invalidhashfortimingprotectiononly000000000000000000000';
    const isMatch = await bcrypt.compare(password, admin?.password ?? dummyHash);

    if (!admin || !isMatch) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const token = await signAdminToken({ username, role: 'admin' });

    const response = NextResponse.json({ success: true });
    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: FIFTEEN_DAYS_SECONDS,
      path: '/',
    });

    return response;
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}