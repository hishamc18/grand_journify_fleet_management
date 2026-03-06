import mongoose, { Schema, Document, Model, SchemaDefinitionProperty } from 'mongoose';

export interface IReportDocument extends Document {
  date:            Date;
  driver:          mongoose.Types.ObjectId;
  car:             mongoose.Types.ObjectId;
  totalKm:         number;
  earnings:        number;
  offline:         number;
  collectedOnline: number;
  cashCollected:   number;
  cng:             number;
  toll:            number;
  petrol:          number;
  advance:         number;
  balance:         number;
  gpay:            number;
  cash:            number;
  difference:      number;
  screenshot?:     string;
  createdAt:       Date;
  updatedAt:       Date;
}

const numField = (required = false): SchemaDefinitionProperty<number> => ({
  type:     Number,
  required,
  default:  required ? undefined : 0,
  min:      [0, 'Value cannot be negative'],
  max:      [9_999_999, 'Value too large'],
});

const ReportSchema = new Schema<IReportDocument>(
  {
    date:            { type: Date, required: true },
    driver:          { type: Schema.Types.ObjectId, ref: 'User', required: true },
    car:             { type: Schema.Types.ObjectId, ref: 'Car',  required: true },
    totalKm:         numField(true),
    earnings:        numField(true),
    cashCollected:   numField(true),
    balance:         { type: Number, required: true },
    offline:         numField(),
    collectedOnline: numField(),
    cng:             numField(),
    toll:            numField(),
    petrol:          numField(),
    advance:         numField(),
    gpay:            numField(),
    cash:            numField(),
    difference:      { type: Number, default: 0 },
    screenshot:      { type: String, default: null },
  },
  { timestamps: true }
);

ReportSchema.pre('save', async function () {
  if (this.isModified('date')) {
    const d = new Date(this.date);
    d.setHours(0, 0, 0, 0);
    this.date = d;
  }
});

ReportSchema.pre('findOneAndUpdate', async function () {
  const update = this.getUpdate() as Record<string, unknown>;
  if (update?.date) {
    const d = new Date(update.date as string);
    d.setHours(0, 0, 0, 0);
    update.date = d;
  }
});

ReportSchema.index({ driver: 1, date: 1 }, { unique: true });
ReportSchema.index({ driver: 1, date: -1, _id: -1 });
ReportSchema.index({ car: 1, date: -1 });   // for admin vehicle filter
ReportSchema.index({ date: -1 });            // for admin date range filter

const Report = (
  mongoose.models.PerDayCollection as Model<IReportDocument> | undefined
) ?? mongoose.model<IReportDocument>('PerDayCollection', ReportSchema);

export default Report;