import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Car from '@/models/Car';

export async function GET() {
  try {
    await connectDB();
    const cars = await Car.find({}).sort({ createdAt: -1 });
    return NextResponse.json({ cars });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch cars' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { vehicleNumber, vehicleName, ownerName } = await request.json();

    if (!vehicleNumber || !vehicleName || !ownerName) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    await connectDB();

    const existing = await Car.findOne({ vehicleNumber: vehicleNumber.toUpperCase() });
    if (existing) {
      return NextResponse.json({ error: 'Vehicle number already exists' }, { status: 409 });
    }

    const car = await Car.create({
      vehicleNumber: vehicleNumber.toUpperCase(),
      vehicleName,
      ownerName,
    });

    return NextResponse.json({ success: true, car }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to create car' }, { status: 500 });
  }
}