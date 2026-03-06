import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/mongodb';
import Report from '@/models/PerDayCollection';
import User from '@/models/User';
import { validateReport } from '@/lib/validateReport';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);

// ─── Edit window config ────────────────────────────────────────────────────────
const EDIT_WINDOW_HOURS = 30;

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('user_session')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const driverId = payload.userId as string;

    const { id } = await params;
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    await connectDB();

    // deletedAt: null — soft-deleted drivers cannot edit reports
    const userExists = await User.exists({ _id: driverId, deletedAt: null });
    if (!userExists) {
      return NextResponse.json(
        { error: 'Your account has been removed by admin. Please contact admin.' },
        { status: 403 }
      );
    }

    // ── Time window check ───────────────────────────────────────────────────
    const existing = await Report.findOne({ _id: id, driver: driverId }).select('createdAt').lean();
    if (!existing) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    const submittedAt = new Date(existing.createdAt as Date).getTime();
    const windowMs    = EDIT_WINDOW_HOURS * 60 * 60 * 1000;
    const elapsedMs   = Date.now() - submittedAt;

    if (elapsedMs > windowMs) {
      const hoursAgo = Math.floor(elapsedMs / (60 * 60 * 1000));
      return NextResponse.json(
        { error: `Reports can only be edited within ${EDIT_WINDOW_HOURS} hours of submission. This report was submitted ${hoursAgo} hours ago.` },
        { status: 403 }
      );
    }
    // ────────────────────────────────────────────────────────────────────────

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

    const screenshot =
      typeof body.screenshotUrl === 'string' && body.screenshotUrl.startsWith('https://')
        ? body.screenshotUrl
        : body.screenshotUrl === null
          ? null
          : undefined;

    const { date, carId, totalKm, earnings, offline, collectedOnline,
            cng, toll, petrol, advance, gpay, cash } = fields;

    const cashCollected = collectedOnline + offline;
    const balance       = cashCollected - (cng + toll + petrol + advance);
    const difference    = balance - (gpay + cash);

    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end   = new Date(date); end.setHours(23, 59, 59, 999);
    const conflict = await Report.exists({
      driver: driverId,
      date:   { $gte: start, $lte: end },
      _id:    { $ne: id },
    });
    if (conflict) {
      return NextResponse.json({ error: 'Another report exists for that date' }, { status: 409 });
    }

    const updateData: Record<string, unknown> = {
      date, car: carId, totalKm, earnings, offline, collectedOnline,
      cashCollected, cng, toll, petrol, advance, balance, gpay, cash, difference,
    };
    if (screenshot !== undefined) updateData.screenshot = screenshot;

    const report = await Report.findOneAndUpdate(
      { _id: id, driver: driverId },
      updateData,
      { returnDocument: 'after' }
    );

    if (!report) return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    return NextResponse.json({ success: true, report });
  } catch {
    return NextResponse.json({ error: 'Failed to update report' }, { status: 500 });
  }
}