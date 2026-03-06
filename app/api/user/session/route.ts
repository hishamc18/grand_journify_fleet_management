import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('user_session')?.value;
    if (!token) {
      return NextResponse.json({ user: null }, { headers: { 'Cache-Control': 'no-store' } });
    }

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const userId = payload.userId as string;

    await connectDB();
    // deletedAt: null — soft-deleted drivers are treated as non-existent
    const exists = await User.exists({ _id: userId, deletedAt: null });

    if (!exists) {
      const res = NextResponse.json(
        { user: null, deleted: true },
        { headers: { 'Cache-Control': 'no-store' } }
      );
      res.cookies.delete('user_session');
      return res;
    }

    return NextResponse.json(
      { user: { userId, name: payload.name } },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { user: null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }
}