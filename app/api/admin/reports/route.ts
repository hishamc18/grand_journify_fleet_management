import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Report from '@/models/PerDayCollection';

const PAGE_SIZE = 20;

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = request.nextUrl;
    const page     = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const driverId = searchParams.get('driverId')?.trim();
    const carId    = searchParams.get('carId')?.trim();
    const fromDate = searchParams.get('fromDate')?.trim();
    const toDate   = searchParams.get('toDate')?.trim();
    const skip     = (page - 1) * PAGE_SIZE;

    const query: Record<string, unknown> = {};

    if (driverId && driverId.match(/^[0-9a-fA-F]{24}$/)) {
      query.driver = driverId;
    }
    if (carId && carId.match(/^[0-9a-fA-F]{24}$/)) {
      query.car = carId;
    }
    if (fromDate || toDate) {
      const dateFilter: Record<string, Date> = {};
      if (fromDate) {
        const from = new Date(fromDate); from.setHours(0, 0, 0, 0);
        if (!isNaN(from.getTime())) dateFilter.$gte = from;
      }
      if (toDate) {
        const to = new Date(toDate); to.setHours(23, 59, 59, 999);
        if (!isNaN(to.getTime())) dateFilter.$lte = to;
      }
      if (Object.keys(dateFilter).length > 0) query.date = dateFilter;
    }

    const [reports, total] = await Promise.all([
      Report.find(query)
        // Include deletedAt so the frontend knows if the driver is active or soft-deleted
        .populate('driver', 'name mobile deletedAt')
        .populate('car', 'vehicleNumber vehicleName')
        .sort({ date: -1 })
        .skip(skip)
        .limit(PAGE_SIZE)
        .lean(),
      Report.countDocuments(query),
    ]);

    return NextResponse.json({
      reports,
      total,
      page,
      totalPages: Math.ceil(total / PAGE_SIZE),
      hasMore: skip + reports.length < total,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
  }
}