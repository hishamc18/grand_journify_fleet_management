'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import {
  Search, ChevronLeft, ChevronRight, Loader2,
  Trash2, X, FileText, Filter, ExternalLink, ChevronDown,
} from 'lucide-react';
import { toast } from 'sonner';

interface Driver { _id: string; name: string; deletedAt?: string | null; }
interface Car    { _id: string; vehicleNumber: string; vehicleName: string; }
interface Report {
  _id: string; date: string; createdAt: string;
  driver: Driver | null; car: Car | null;
  totalKm: number; earnings: number; offline: number; collectedOnline: number;
  cashCollected: number; cng: number; toll: number; petrol: number; advance: number;
  balance: number; gpay: number; cash: number; difference: number;
  screenshot?: string;
}

// Returns true if driver is soft-deleted
const isDeleted = (driver: Driver | null) => !!driver?.deletedAt;

export default function AdminReportsPage() {
  const [reports,    setReports]    = useState<Report[]>([]);
  const [loading,    setLoading]    = useState(false);
  const [total,      setTotal]      = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page,       setPage]       = useState(1);
  const [selected,   setSelected]   = useState<Report | null>(null);
  const [deleting,   setDeleting]   = useState(false);
  const [drivers,    setDrivers]    = useState<Driver[]>([]);
  const [cars,       setCars]       = useState<Car[]>([]);

  const [filters, setFilters] = useState({ driverId: '', carId: '', fromDate: '', toDate: '' });
  const [applied, setApplied] = useState({ driverId: '', carId: '', fromDate: '', toDate: '' });

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/users').then((r) => r.json()),
      fetch('/api/admin/cars').then((r) => r.json()),
    ]).then(([ud, cd]) => {
      setDrivers(ud.users || []);
      setCars(cd.cars || []);
    });
  }, []);

  const fetchReports = async (p: number, f = applied) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p) });
      if (f.driverId) params.set('driverId', f.driverId);
      if (f.carId)    params.set('carId',    f.carId);
      if (f.fromDate) params.set('fromDate', f.fromDate);
      if (f.toDate)   params.set('toDate',   f.toDate);

      const res  = await fetch(`/api/admin/reports?${params}`);
      const data = await res.json();
      if (!res.ok) { toast.error(data.error); return; }
      setReports(data.reports || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
      setPage(p);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReports(1); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleApply = () => { setApplied(filters); fetchReports(1, filters); };
  const handleReset = () => {
    const empty = { driverId: '', carId: '', fromDate: '', toDate: '' };
    setFilters(empty); setApplied(empty); fetchReports(1, empty);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this report? This cannot be undone.')) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/reports/${id}`, { method: 'DELETE' });
      if (!res.ok) { toast.error('Delete failed'); return; }
      toast.success('Report deleted');
      setSelected(null);
      fetchReports(page);
    } finally { setDeleting(false); }
  };

  const hasActiveFilters = applied.driverId || applied.carId || applied.fromDate || applied.toDate;

  // Driver name — always available now because soft-deleted users stay in DB
  const driverName = (driver: Driver | null) => driver?.name ?? '—';

  // Status badge component
  const StatusBadge = ({ driver }: { driver: Driver | null }) => {
    if (!driver) return <span className="text-slate-400 text-xs">—</span>;
    return isDeleted(driver) ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-500 text-xs font-semibold">
        <span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block" />
        Inactive
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 border border-green-200 text-green-600 text-xs font-semibold">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
        Active
      </span>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-sm">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Daily Reports</h1>
            <p className="text-slate-500 text-sm">{total} total reports</p>
          </div>
        </div>
        {hasActiveFilters && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border border-blue-200 text-blue-600 text-xs font-semibold rounded-full">
            <Filter className="w-3 h-3" /> Filters active
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4 mb-5">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-slate-400" />
          <p className="text-sm font-bold text-slate-600">Filter Reports</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1.5">Driver</p>
            <div className="relative">
              <select value={filters.driverId}
                onChange={(e) => setFilters((f) => ({ ...f, driverId: e.target.value }))}
                className="w-full h-9 px-3 pr-8 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none hover:border-slate-300 transition-colors">
                <option value="">All Drivers</option>
                {drivers.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}{d.deletedAt ? ' (Inactive)' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1.5">Vehicle</p>
            <div className="relative">
              <select value={filters.carId}
                onChange={(e) => setFilters((f) => ({ ...f, carId: e.target.value }))}
                className="w-full h-9 px-3 pr-8 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none hover:border-slate-300 transition-colors">
                <option value="">All Vehicles</option>
                {cars.map((c) => <option key={c._id} value={c._id}>{c.vehicleNumber} — {c.vehicleName}</option>)}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1.5">From Date</p>
            <input type="date" value={filters.fromDate}
              onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 hover:border-slate-300 transition-colors"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1.5">To Date</p>
            <input type="date" value={filters.toDate}
              onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 hover:border-slate-300 transition-colors"
            />
          </div>
        </div>

        <div className="flex gap-2 mt-4 pt-3 border-t border-slate-100">
          <button onClick={handleApply}
            className="flex items-center gap-1.5 px-5 h-9 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm">
            <Search className="w-3.5 h-3.5" /> Apply Filters
          </button>
          {hasActiveFilters && (
            <button onClick={handleReset}
              className="flex items-center gap-1.5 px-4 h-9 bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-semibold rounded-xl transition-colors border border-slate-200">
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
          </div>
        ) : reports.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <FileText className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-slate-600 font-semibold">No reports found</p>
            {hasActiveFilters && <p className="text-slate-400 text-sm mt-1">Try adjusting your filters</p>}
          </div>
        ) : (
          <>
            {/* Table header — 7 columns now */}
            <div className="hidden md:grid grid-cols-7 px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
              <span>Date</span>
              <span>Driver</span>
              <span>Status</span>
              <span>Vehicle</span>
              <span className="text-right">Earnings</span>
              <span className="text-right">Balance</span>
              <span className="text-right">Diff</span>
            </div>

            <div className="divide-y divide-slate-100">
              {reports.map((r) => (
                <button key={r._id} onClick={() => setSelected(r)}
                  className="w-full grid grid-cols-2 md:grid-cols-7 px-5 py-4 hover:bg-blue-50/50 active:bg-blue-50 transition-colors text-left">
                  <span className="text-slate-800 text-sm font-semibold">
                    {format(new Date(r.date), 'dd MMM yyyy')}
                  </span>
                  <span className="text-slate-700 text-sm font-medium">
                    {driverName(r.driver)}
                  </span>
                  <span className="hidden md:flex items-center">
                    <StatusBadge driver={r.driver} />
                  </span>
                  <span className="text-slate-600 text-sm hidden md:block">
                    {r.car?.vehicleNumber ?? '—'}
                  </span>
                  <span className="text-slate-600 text-sm text-right hidden md:block">
                    ₹{r.earnings}
                  </span>
                  <span className={`text-sm text-right font-bold hidden md:block ${r.balance >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    ₹{r.balance}
                  </span>
                  <span className={`text-sm text-right font-bold hidden md:block ${r.difference === 0 ? 'text-green-600' : r.difference > 0 ? 'text-red-500' : 'text-blue-500'}`}>
                    {r.difference > 0 ? '-' : r.difference < 0 ? '+' : ''}₹{Math.abs(r.difference)}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-slate-500 font-medium">
            Page {page} of {totalPages} · {total} reports
          </p>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1 || loading} onClick={() => fetchReports(page - 1)}
              className="flex items-center gap-1 px-4 h-9 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm">
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            <button disabled={page >= totalPages || loading} onClick={() => fetchReports(page + 1)}
              className="flex items-center gap-1 px-4 h-9 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm">
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Report Detail Dialog */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelected(null)}>
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}>

            <div className="sticky top-0 bg-white border-b border-slate-100 px-5 py-4 flex items-center justify-between rounded-t-2xl">
              <div>
                <p className="text-slate-800 font-bold text-base">
                  {format(new Date(selected.date), 'dd MMM yyyy')}
                </p>
                <p className="text-slate-500 text-xs mt-0.5">
                  {driverName(selected.driver)} · {selected.car?.vehicleNumber ?? '—'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleDelete(selected._id)} disabled={deleting}
                  className="flex items-center gap-1.5 px-3 h-8 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-500 hover:text-red-600 text-xs font-semibold transition-all disabled:opacity-50">
                  {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  Delete
                </button>
                <button onClick={() => setSelected(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-3">
              {/* Driver + Status summary */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-slate-50 rounded-xl px-3 py-2.5 border border-slate-200">
                  <p className="text-xs text-slate-400 font-medium mb-0.5">Driver</p>
                  <p className="text-sm font-bold text-slate-700">{driverName(selected.driver)}</p>
                </div>
                <div className="bg-slate-50 rounded-xl px-3 py-2.5 border border-slate-200">
                  <p className="text-xs text-slate-400 font-medium mb-1">Driver Status</p>
                  <StatusBadge driver={selected.driver} />
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl px-3 py-2.5 border border-slate-200">
                <p className="text-xs text-slate-400 font-medium mb-0.5">Vehicle</p>
                <p className="text-sm font-bold text-slate-700">{selected.car?.vehicleNumber ?? '—'}</p>
                {selected.car?.vehicleName && <p className="text-xs text-slate-400 truncate">{selected.car.vehicleName}</p>}
              </div>

              <DSec title="Trip">
                <DRow label="Total KM" value={`${selected.totalKm} km`} />
                <DRow label="Earnings"  value={`₹${selected.earnings}`} />
              </DSec>

              <DSec title="Collections">
                <DRow label="Uber Collected"     value={`₹${selected.collectedOnline}`} />
                <DRow label="Offline Collection" value={`₹${selected.offline}`} />
                <DRow label="Cash Collected"     value={`₹${selected.cashCollected}`} bold />
              </DSec>

              <DSec title="Expenses">
                <DRow label="CNG"     value={`₹${selected.cng}`} />
                <DRow label="Toll"    value={`₹${selected.toll}`} />
                <DRow label="Petrol"  value={`₹${selected.petrol}`} />
                <DRow label="Advance" value={`₹${selected.advance}`} />
              </DSec>

              <DSec title="Settlement">
                <DRow label="Balance" value={`₹${selected.balance}`} bold
                  color={selected.balance >= 0 ? 'green' : 'red'} />
                <DRow label="GPay" value={`₹${selected.gpay}`} />
                <DRow label="Cash" value={`₹${selected.cash}`} />
                <DRow label="Difference"
                  value={`${selected.difference > 0 ? '-' : selected.difference < 0 ? '+' : ''}₹${Math.abs(selected.difference)}`}
                  bold color={selected.difference === 0 ? 'green' : selected.difference > 0 ? 'red' : 'blue'} />
              </DSec>

              {selected.screenshot && (
                <DSec title="Payment Screenshot">
                  <div className="p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={selected.screenshot} alt="Payment screenshot"
                      className="w-full rounded-xl border border-slate-200 object-contain max-h-64 bg-slate-50" />
                    <a href={selected.screenshot} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs text-blue-500 hover:text-blue-700 mt-2 font-semibold">
                      <ExternalLink className="w-3 h-3" /> View full image
                    </a>
                  </div>
                </DSec>
              )}

              <p className="text-xs text-slate-400 pt-1">
                Submitted: {format(new Date(selected.createdAt), 'dd MMM yyyy, hh:mm a')}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DSec({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl overflow-hidden border border-slate-200">
      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest px-3 py-2 border-b border-slate-100 bg-slate-50">
        {title}
      </p>
      <div className="divide-y divide-slate-50">{children}</div>
    </div>
  );
}

function DRow({ label, value, bold, color }: {
  label: string; value: string; bold?: boolean;
  color?: 'green' | 'red' | 'blue';
}) {
  const c = color === 'green' ? 'text-green-600'
    : color === 'red'   ? 'text-red-500'
    : color === 'blue'  ? 'text-blue-500'
    : bold              ? 'text-slate-800'
    : 'text-slate-600';
  return (
    <div className="flex items-center justify-between px-3 py-2.5">
      <span className="text-slate-500 text-sm">{label}</span>
      <span className={`text-sm ${bold ? 'font-bold' : 'font-semibold'} ${c}`}>{value}</span>
    </div>
  );
}