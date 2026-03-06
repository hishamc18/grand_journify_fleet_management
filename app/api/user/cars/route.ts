import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Car from '@/models/Car';

export async function GET() {
  try {
    await connectDB();
    const cars = await Car.find({}, { vehicleNumber: 1, vehicleName: 1 })
      .sort({ vehicleNumber: 1 })
      .lean();  // lean for speed

    return NextResponse.json(
      { cars },
      {
        headers: {
          // Cars rarely change — cache 5 mins in browser
          'Cache-Control': 'private, max-age=300, stale-while-revalidate=600',
        },
      }
    );
  } catch {
    return NextResponse.json({ error: 'Failed to fetch cars' }, { status: 500 });
  }
}