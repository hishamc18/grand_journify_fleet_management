'use client';

import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { X, Search, ChevronRight, Loader2, History, Pencil, Calendar, Car, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ReportForm from './ReportForm';
import { cache } from '@/lib/userCache';

interface CarRef { _id: string; vehicleNumber: string; vehicleName: string; }
interface Report {
  _id: string; date: string; car: CarRef;
  totalKm: number; earnings: number; offline: number;
  collectedOnline: number; cashCollected: number;
  cng: number; toll: number; petrol: number; advance: number;
  balance: number; gpay: number; cash: number; difference: number;
}
interface Props { driverName: string; driverId: string; onClose: () => void; }

export default function ReportHistory({ driverName, driverId, onClose }: Props) {
  const [reports, setReports]     = useState<Report[]>([]);
  const [loading, setLoading]     = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore]     = useState(false);
  const [page, setPage]           = useState(1);
  const [search, setSearch]       = useState('');
  const [selected, setSelected]   = useState<Report | null>(null);
  const [editing, setEditing]     = useState(false);

  const fetchPage = useCallback(async (pageNum: number, append = false) => {
    // Check cache first
    const cached = cache.getHistoryPage(pageNum);
    if (cached) {
      setReports((prev) => append ? [...prev, ...(cached.reports as Report[])] : cached.reports as Report[]);
      setHasMore(cached.hasMore);
      setLoading(false);
      setLoadingMore(false);

      // Prefetch next page in background
      if (cached.hasMore) prefetchPage(pageNum + 1);
      return;
    }

    try {
      const res = await fetch(`/api/user/report/history?page=${pageNum}`);
      const data = await res.json();
      if (!res.ok) return;

      const newReports = data.reports || [];
      cache.setHistoryPage(pageNum, newReports, data.hasMore);

      setReports((prev) => append ? [...prev, ...newReports] : newReports);
      setHasMore(data.hasMore);

      // Prefetch next page silently
      if (data.hasMore) prefetchPage(pageNum + 1);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // Silent background prefetch
  const prefetchPage = (pageNum: number) => {
    if (cache.getHistoryPage(pageNum)) return; // already cached
    fetch(`/api/user/report/history?page=${pageNum}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.reports) {
          cache.setHistoryPage(pageNum, data.reports, data.hasMore);
        }
      })
      .catch(() => {});
  };

  useEffect(() => { fetchPage(1); }, [fetchPage]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    setLoadingMore(true);
    fetchPage(nextPage, true);
  };

  const handleEditSuccess = () => {
    cache.invalidateHistory();
    setEditing(false);
    setSelected(null);
    setPage(1);
    setLoading(true);
    fetchPage(1);
  };

  const filtered = reports.filter((r) => {
    if (!search) return true;
    return format(new Date(r.date), 'dd MMM yyyy').toLowerCase().includes(search.toLowerCase());
  });

  if (editing && selected) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/95 overflow-y-auto">
        <div className="min-h-screen p-4 flex flex-col items-center justify-start py-8">
          <div className="w-full max-w-sm">
            <div className="flex items-center gap-3 mb-4">
              <button onClick={() => setEditing(false)}
                className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white transition-colors">
                <X className="w-4 h-4" />
              </button>
              <div>
                <p className="text-white font-semibold text-sm">Edit Report</p>
                <p className="text-slate-400 text-xs">{format(new Date(selected.date), 'dd MMM yyyy')}</p>
              </div>
            </div>
            <ReportForm
              driverName={driverName} driverId={driverId} onLogout={() => {}}
              editMode editData={selected} onEditSuccess={handleEditSuccess}
            />
          </div>
        </div>
      </div>
    );
  }

  if (selected) {
    return (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="w-full sm:max-w-sm bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-700 max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-white font-semibold">{format(new Date(selected.date), 'dd MMM yyyy')}</p>
              <p className="text-slate-400 text-xs">{selected.car?.vehicleNumber} — {selected.car?.vehicleName}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => setEditing(true)}
                className="bg-blue-600 hover:bg-blue-700 h-8 text-xs gap-1.5">
                <Pencil className="w-3 h-3" /> Edit
              </Button>
              <button onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="p-4 space-y-3">
            <DetailSection title="Trip">
              <DetailRow label="Total KM"  value={`${selected.totalKm} km`} />
              <DetailRow label="Earnings"  value={`₹${selected.earnings}`} />
            </DetailSection>
            <DetailSection title="Collections">
              <DetailRow label="Online"        value={`₹${selected.collectedOnline}`} />
              <DetailRow label="Offline"       value={`₹${selected.offline}`} />
              <DetailRow label="Cash Collected" value={`₹${selected.cashCollected}`} highlight />
            </DetailSection>
            <DetailSection title="Expenses">
              <DetailRow label="CNG"     value={`₹${selected.cng}`} />
              <DetailRow label="Toll"    value={`₹${selected.toll}`} />
              <DetailRow label="Petrol"  value={`₹${selected.petrol}`} />
              <DetailRow label="Advance" value={`₹${selected.advance}`} />
            </DetailSection>
            <DetailSection title="Settlement">
              <DetailRow label="Balance"    value={`₹${selected.balance}`} highlight />
              <DetailRow label="GPay"       value={`₹${selected.gpay}`} />
              <DetailRow label="Cash"       value={`₹${selected.cash}`} />
              <DetailRow label="Difference" value={`₹${selected.difference}`} highlight
                valueColor={selected.difference === 0 ? 'green' : selected.difference > 0 ? 'red' : 'blue'} />
            </DetailSection>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-sm bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-700 max-h-[85vh] flex flex-col">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-blue-400" />
            <p className="text-white font-semibold">Report History</p>
          </div>
          <button onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-slate-800 flex-shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <Input placeholder="Search by date..." value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9 text-sm bg-slate-800 border-slate-700 text-white placeholder:text-slate-500" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <History className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No reports found</p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-800">
                {filtered.map((r) => (
                  <button key={r._id} onClick={() => setSelected(r)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-800/60 transition-colors text-left active:bg-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-slate-800 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Calendar className="w-4 h-4 text-blue-400" />
                      </div>
                      <div>
                        <p className="text-white text-sm font-medium">
                          {format(new Date(r.date), 'dd MMM yyyy')}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Car className="w-3 h-3 text-slate-500" />
                          <p className="text-slate-400 text-xs">{r.car?.vehicleNumber}</p>
                          <span className="text-slate-600">·</span>
                          <p className="text-slate-400 text-xs">₹{r.earnings}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <p className="text-green-400 text-sm font-semibold">₹{r.balance}</p>
                        <p className="text-slate-500 text-xs">balance</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-600" />
                    </div>
                  </button>
                ))}
              </div>

              {/* Load More */}
              {hasMore && !search && (
                <div className="p-4">
                  <Button
                    variant="ghost"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="w-full h-9 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-700 text-sm gap-2"
                  >
                    {loadingMore
                      ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Loading...</>
                      : <><Plus className="w-3.5 h-3.5" />Load more reports</>}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-800 flex-shrink-0">
          <p className="text-xs text-slate-500 text-center">
            {filtered.length} report{filtered.length !== 1 ? 's' : ''} {hasMore && !search ? '(more available)' : ''}
          </p>
        </div>
      </div>
    </div>
  );
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-slate-800/60 rounded-xl overflow-hidden">
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide px-3 py-2 border-b border-slate-700/50">{title}</p>
      <div className="divide-y divide-slate-700/30">{children}</div>
    </div>
  );
}

function DetailRow({ label, value, highlight, valueColor }: {
  label: string; value: string; highlight?: boolean;
  valueColor?: 'green' | 'red' | 'blue';
}) {
  const color = valueColor === 'green' ? 'text-green-400'
    : valueColor === 'red'   ? 'text-red-400'
    : valueColor === 'blue'  ? 'text-blue-400'
    : highlight              ? 'text-white'
    : 'text-slate-300';
  return (
    <div className="flex items-center justify-between px-3 py-2">
      <span className="text-slate-400 text-sm">{label}</span>
      <span className={`text-sm font-medium ${color}`}>{value}</span>
    </div>
  );
}