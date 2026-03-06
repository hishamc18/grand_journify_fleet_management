import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/mongodb';
import Report from '@/models/PerDayCollection';
import User from '@/models/User';
import { validateReport } from '@/lib/validateReport';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('user_session')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const driverId = payload.userId as string;

    const body = await request.json();

    let fields;
    try {
      fields = validateReport(body);
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : 'Invalid data' },
        { status: 400 }
      );
    }

    const screenshot = typeof body.screenshotUrl === 'string' && body.screenshotUrl.startsWith('https://')
      ? body.screenshotUrl
      : null;

    await connectDB();

    // deletedAt: null — soft-deleted drivers cannot submit reports
    const userExists = await User.exists({ _id: driverId, deletedAt: null });
    if (!userExists) {
      return NextResponse.json(
        { error: 'Your account has been removed by admin. Please contact admin.' },
        { status: 403 }
      );
    }

    const { date, carId, totalKm, earnings, offline, collectedOnline,
            cng, toll, petrol, advance, gpay, cash } = fields;

    const cashCollected = collectedOnline + offline;
    const balance       = cashCollected - (cng + toll + petrol + advance);
    const difference    = balance - (gpay + cash);

    const report = await Report.create({
      date, driver: driverId, car: carId,
      totalKm, earnings, offline, collectedOnline,
      cashCollected, cng, toll, petrol, advance,
      balance, gpay, cash, difference,
      screenshot,
    });

    return NextResponse.json({ success: true, report }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('E11000')) {
      return NextResponse.json({ error: 'Report for this date already submitted' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to submit report' }, { status: 500 });
  }
}