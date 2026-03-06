import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { encrypt, decrypt } from '@/lib/crypto';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }
    await connectDB();
    const user = await User.findById(id).lean();
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    return NextResponse.json({
      user: { ...user, rawPassword: decrypt(user.rawPassword) },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }
    await connectDB();

    // Soft delete — sets deletedAt so user is hidden from lists but name stays for reports
    const user = await User.findByIdAndUpdate(
      id,
      { deletedAt: new Date() },
      { returnDocument: 'after' }
    );
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }
    const { name, mobile, password, restore } = await request.json();
    await connectDB();

    const updateData: Record<string, unknown> = {};
    if (name)             updateData.name      = String(name).trim().slice(0, 100);
    if (mobile)           updateData.mobile    = String(mobile).trim().slice(0, 20);
    if (restore === true) updateData.deletedAt = null;

    if (password) {
      if (typeof password !== 'string' || password.length < 4 || password.length > 128) {
        return NextResponse.json({ error: 'Password must be 4-128 characters' }, { status: 400 });
      }
      const [hashed, encrypted] = await Promise.all([
        bcrypt.hash(password, 12),
        Promise.resolve(encrypt(password)),
      ]);
      updateData.password    = hashed;
      updateData.rawPassword = encrypted;
    }

    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { returnDocument: 'after' }
    ).lean();
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    return NextResponse.json({
      success: true,
      user: { ...user, rawPassword: decrypt(user.rawPassword) },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}