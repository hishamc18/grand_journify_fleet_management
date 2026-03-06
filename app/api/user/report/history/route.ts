import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/mongodb';
import Report from '@/models/PerDayCollection';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET!);
const PAGE_SIZE = 12;

// ─── Edit window config ────────────────────────────────────────────────────────
const EDIT_WINDOW_HOURS = 30;

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('user_session')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const driverId = payload.userId as string;

    const { searchParams } = request.nextUrl;
    const page   = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const search = searchParams.get('search')?.trim();
    const skip   = (page - 1) * PAGE_SIZE;

    await connectDB();

    const query: Record<string, unknown> = { driver: driverId };

    if (search) {
      const parsed = new Date(search);
      if (!isNaN(parsed.getTime())) {
        const start = new Date(parsed); start.setHours(0, 0, 0, 0);
        const end   = new Date(parsed); end.setHours(23, 59, 59, 999);
        query.date  = { $gte: start, $lte: end };
      } else {
        const monthMatch = search.match(/(\w+)\s*(\d{4})/);
        if (monthMatch) {
          const monthDate = new Date(`${monthMatch[1]} 1 ${monthMatch[2]}`);
          if (!isNaN(monthDate.getTime())) {
            const start = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
            const end   = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59);
            query.date  = { $gte: start, $lte: end };
          }
        }
      }
    }

    const [reports, total] = await Promise.all([
      Report.find(query)
        .select('date car earnings balance difference totalKm gpay cash cng toll petrol advance offline collectedOnline cashCollected createdAt') // createdAt needed for canEdit
        .populate('car', 'vehicleNumber vehicleName')
        .sort({ date: -1 })
        .skip(skip)
        .limit(PAGE_SIZE)
        .lean(),
      page === 1 ? Report.countDocuments(query) : Promise.resolve(-1),
    ]);

    const windowMs = EDIT_WINDOW_HOURS * 60 * 60 * 1000;
    const now      = Date.now();

    // Attach canEdit to each report based on submission time
    const reportsWithEditFlag = reports.map((r) => ({
      ...r,
      canEdit: now - new Date(r.createdAt as Date).getTime() <= windowMs,
    }));

    return NextResponse.json(
      { reports: reportsWithEditFlag, total, page, hasMore: reports.length === PAGE_SIZE },
      { headers: { 'Cache-Control': 'private, max-age=30' } }
    );
  } catch {
    return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 });
  }
}