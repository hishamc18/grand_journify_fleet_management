import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Car from '@/models/Car';

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    await connectDB();
    const car = await Car.findByIdAndDelete(id);
    if (!car) return NextResponse.json({ error: 'Car not found' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete car' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const { vehicleNumber, vehicleName, ownerName } = await request.json();
    await connectDB();

    const updateData: Record<string, string> = {};
    if (vehicleNumber) updateData.vehicleNumber = vehicleNumber.toUpperCase();
    if (vehicleName)   updateData.vehicleName   = vehicleName;
    if (ownerName)     updateData.ownerName     = ownerName;

    const car = await Car.findByIdAndUpdate(id, updateData, { new: true });
    if (!car) return NextResponse.json({ error: 'Car not found' }, { status: 404 });

    return NextResponse.json({ success: true, car });
  } catch {
    return NextResponse.json({ error: 'Failed to update car' }, { status: 500 });
  }
}