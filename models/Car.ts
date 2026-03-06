import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICarDocument extends Document {
  vehicleNumber: string;
  vehicleName: string;
  ownerName: string;
  createdAt: Date;
  updatedAt: Date;
}

const CarSchema = new Schema<ICarDocument>(
  {
    vehicleNumber: { type: String, required: true, unique: true, trim: true },
    vehicleName:   { type: String, required: true, trim: true },
    ownerName:     { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

const Car: Model<ICarDocument> =
  mongoose.models.Car || mongoose.model<ICarDocument>('Car', CarSchema);

export default Car;