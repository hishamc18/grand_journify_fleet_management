export interface ReportFields {
  date: string; carId: string; totalKm: unknown; earnings: unknown;
  offline: unknown; collectedOnline: unknown; cng: unknown;
  toll: unknown; petrol: unknown; advance: unknown;
  gpay: unknown; cash: unknown;
}

export interface ValidatedReport {
  date: Date; carId: string; totalKm: number; earnings: number;
  offline: number; collectedOnline: number; cng: number;
  toll: number; petrol: number; advance: number;
  gpay: number; cash: number;
}

function safeNum(v: unknown, field: string): number {
  const n = parseFloat(String(v));
  if (!isFinite(n) || isNaN(n)) throw new Error(`${field} must be a valid number`);
  if (n < 0) throw new Error(`${field} cannot be negative`);
  if (n > 9_999_999) throw new Error(`${field} value too large`);
  return Math.round(n * 100) / 100; // max 2 decimal places
}

export function validateReport(body: ReportFields): ValidatedReport {
  if (!body.date || typeof body.date !== 'string') throw new Error('Date is required');

  const date = new Date(body.date);
  if (isNaN(date.getTime())) throw new Error('Invalid date');

  // Prevent future dates
  const today = new Date(); today.setHours(23, 59, 59, 999);
  if (date > today) throw new Error('Future dates not allowed');

  if (!body.carId || typeof body.carId !== 'string' || !body.carId.match(/^[0-9a-fA-F]{24}$/)) {
    throw new Error('Invalid vehicle');
  }

  return {
    date,
    carId:           body.carId,
    totalKm:         safeNum(body.totalKm,         'Total KM'),
    earnings:        safeNum(body.earnings,         'Earnings'),
    offline:         safeNum(body.offline,          'Offline'),
    collectedOnline: safeNum(body.collectedOnline,  'Online collected'),
    cng:             safeNum(body.cng,              'CNG'),
    toll:            safeNum(body.toll,             'Toll'),
    petrol:          safeNum(body.petrol,           'Petrol'),
    advance:         safeNum(body.advance,          'Advance'),
    gpay:            safeNum(body.gpay,             'GPay'),
    cash:            safeNum(body.cash,             'Cash'),
  };
}