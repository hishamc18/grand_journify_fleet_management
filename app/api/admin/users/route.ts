import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { encrypt, decrypt } from '@/lib/crypto';

export async function GET() {
  try {
    await connectDB();

    // Only return active (non-deleted) users
    const users = await User.find({ deletedAt: null }).sort({ createdAt: -1 }).lean();

    const decrypted = users.map((u) => ({
      ...u,
      rawPassword: u.rawPassword ? (() => {
        try { return decrypt(u.rawPassword); } catch { return '—'; }
      })() : '—',
    }));

    return NextResponse.json({ users: decrypted });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, mobile, password } = await request.json();

    if (!name || !mobile || !password) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }
    if (typeof password !== 'string' || password.length < 4 || password.length > 128) {
      return NextResponse.json({ error: 'Password must be 4–128 characters' }, { status: 400 });
    }

    await connectDB();

    const existing = await User.findOne({ mobile }).lean();
    if (existing) {
      return NextResponse.json({ error: 'Mobile number already exists' }, { status: 409 });
    }

    const [hashedPassword, encryptedRaw] = await Promise.all([
      bcrypt.hash(password, 12),
      Promise.resolve(encrypt(password)),
    ]);

    const user = await User.create({
      name, mobile,
      password:    hashedPassword,
      rawPassword: encryptedRaw,
    });

    return NextResponse.json({
      success: true,
      user: { ...user.toObject(), rawPassword: password },
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}