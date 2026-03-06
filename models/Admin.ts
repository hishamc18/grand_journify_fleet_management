import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAdminDocument extends Document {
  username: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

const AdminSchema = new Schema<IAdminDocument>(
  {
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
  },
  { timestamps: true }
);

const Admin = (
  mongoose.models.Admin as Model<IAdminDocument> | undefined
) ?? mongoose.model<IAdminDocument>('Admin', AdminSchema);

export default Admin;