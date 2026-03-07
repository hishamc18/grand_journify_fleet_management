import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/mongodb';
import Report from '@/models/PerDayCollection';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('user_session')?.value;
    if (!token) return NextResponse.json({ exists: false });

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const driverId = payload.userId as string;

    const date = request.nextUrl.searchParams.get('date');
    if (!date) return NextResponse.json({ exists: false });

    await connectDB();

    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end   = new Date(date); end.setHours(23, 59, 59, 999);

    const exists = await Report.exists({
      driver: driverId,
      date: { $gte: start, $lte: end },
    });

    // no-store — must never be cached; a submit between two checks must be visible immediately
    return NextResponse.json(
      { exists: !!exists },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ exists: false }, { headers: { 'Cache-Control': 'no-store' } });
  }
}