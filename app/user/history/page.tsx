"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
    ArrowLeft,
    LogOut,
    Search,
    ChevronRight,
    Loader2,
    History,
    Pencil,
    CalendarDays,
    Car,
    Plus,
    X,
    Lock,
} from "lucide-react";
import { cache } from "@/lib/userCache";
import ReportForm from "@/components/users/ReportForm";

interface CarRef {
    _id: string;
    vehicleNumber: string;
    vehicleName: string;
}
interface Report {
    _id: string;
    date: string;
    car: CarRef;
    totalKm: number;
    earnings: number;
    offline: number;
    collectedOnline: number;
    cashCollected: number;
    cng: number;
    toll: number;
    petrol: number;
    advance: number;
    balance: number;
    gpay: number;
    cash: number;
    difference: number;
    screenshot?: string;
    canEdit?: boolean; // set by server based on 30hr edit window
}

export default function HistoryPage() {
    const router = useRouter();
    const [driverName, setDriverName] = useState("");
    const [driverId, setDriverId] = useState("");
    const [reports, setReports] = useState<Report[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [searching, setSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<Report[] | null>(null);
    const [selected, setSelected] = useState<Report | null>(null);
    const [editing, setEditing] = useState(false);

    useEffect(() => {
        const session = cache.getSession();
        if (session) {
            setDriverName(session.name);
            setDriverId(session.userId);
        } else {
            fetch("/api/user/session")
                .then((r) => r.json())
                .then((d) => {
                    if (!d.user) {
                        router.replace("/user");
                        return;
                    }
                    cache.setSession({ userId: d.user.userId, name: d.user.name });
                    setDriverName(d.user.name);
                    setDriverId(d.user.userId);
                });
        }
    }, [router]);

    const fetchPage = useCallback(async (pageNum: number, append = false) => {
        const cached = cache.getHistoryPage(pageNum);
        if (cached) {
            setReports((prev) => (append ? [...prev, ...(cached.reports as Report[])] : (cached.reports as Report[])));
            setHasMore(cached.hasMore);
            setLoading(false);
            setLoadingMore(false);
            if (cached.hasMore) prefetchPage(pageNum + 1);
            return;
        }
        try {
            const res = await fetch(`/api/user/report/history?page=${pageNum}`);
            const data = await res.json();
            if (!res.ok) return;
            const newReports = data.reports || [];
            cache.setHistoryPage(pageNum, newReports, data.hasMore);
            setReports((prev) => (append ? [...prev, ...newReports] : newReports));
            setHasMore(data.hasMore);
            if (data.hasMore) prefetchPage(pageNum + 1);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }, []);

    const prefetchPage = (p: number) => {
        if (cache.getHistoryPage(p)) return;
        fetch(`/api/user/report/history?page=${p}`)
            .then((r) => r.json())
            .then((d) => {
                if (d.reports) cache.setHistoryPage(p, d.reports, d.hasMore);
            })
            .catch(() => {});
    };

    useEffect(() => {
        fetchPage(1);
    }, [fetchPage]);

    useEffect(() => {
        if (!search.trim() || search.length < 2) {
            setSearchResults(null);
            return;
        }
        const t = setTimeout(async () => {
            setSearching(true);
            try {
                const res = await fetch(`/api/user/report/history?search=${encodeURIComponent(search)}&page=1`);
                const data = await res.json();
                setSearchResults(data.reports || []);
            } finally {
                setSearching(false);
            }
        }, 400);
        return () => clearTimeout(t);
    }, [search]);

    const handleLoadMore = () => {
        const next = page + 1;
        setPage(next);
        setLoadingMore(true);
        fetchPage(next, true);
    };

    const handleLogout = async () => {
        cache.clearSession();
        await fetch("/api/user/verify", { method: "DELETE" });
        router.replace("/user");
    };

    const handleBack = async () => {
        const session = cache.getSession();
        if (session) {
            router.push("/user");
            return;
        }
        const res = await fetch("/api/user/session");
        const data = await res.json();
        if (data.user) {
            cache.setSession({ userId: data.user.userId, name: data.user.name });
            router.push("/user");
        } else {
            cache.clearSession();
            router.replace("/user");
        }
    };

    const handleEditSuccess = () => {
        cache.invalidateHistory();
        setEditing(false);
        setSelected(null);
        setPage(1);
        setLoading(true);
        fetchPage(1);
    };

    const displayReports = searchResults !== null ? searchResults : reports;

    // Edit
    if (editing && selected) {
        return (
            <div className="min-h-screen bg-slate-50">
                <div className="bg-white border-b border-slate-200 shadow-sm px-4 py-3 flex items-center gap-3">
                    <button
                        onClick={() => setEditing(false)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                        <p className="text-slate-800 font-bold text-sm">Edit Report</p>
                        <p className="text-slate-500 text-xs">{format(new Date(selected.date), "dd MMM yyyy")}</p>
                    </div>
                </div>
                <div className="p-4">
                    <div className="max-w-sm mx-auto">
                        <ReportForm
                            driverName={driverName}
                            driverId={driverId}
                            onLogout={handleLogout}
                            editMode
                            editData={selected}
                            onEditSuccess={handleEditSuccess}
                        />
                    </div>
                </div>
            </div>
        );
    }

    // Detail
    if (selected) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col">
                <div className="bg-white border-b border-slate-200 shadow-sm px-4 py-3 flex items-center justify-between sticky top-0 z-10">
                    <button
                        onClick={() => setSelected(null)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="text-center">
                        <p className="text-slate-800 font-bold text-sm">{format(new Date(selected.date), "dd MMM yyyy")}</p>
                        <p className="text-blue-500 text-xs font-medium">{selected.car?.vehicleNumber}</p>
                    </div>

                    {/* Edit button — only shown within the 30hr edit window */}
                    {selected.canEdit ? (
                        <button
                            onClick={() => setEditing(true)}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                        >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                    ) : (
                        <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-400 text-xs font-semibold cursor-not-allowed select-none">
                            <Lock className="w-3.5 h-3.5" /> Locked
                        </div>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    <div className="max-w-sm mx-auto space-y-3">
                        {/* Locked notice */}
                        {!selected.canEdit && (
                            <div className="flex items-center gap-2.5 px-4 py-3 bg-amber-50 border border-amber-200 rounded-2xl">
                                <Lock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                                <p className="text-xs text-amber-700 font-medium leading-snug">
                                    This report can no longer be edited. Reports are locked 30 hours after submission.
                                </p>
                            </div>
                        )}

                        <DetSection title="Trip">
                            <DetRow label="Total KM" value={`${selected.totalKm} km`} />
                            <DetRow label="Earnings" value={`₹${selected.earnings}`} />
                        </DetSection>
                        <DetSection title="Collections">
                            <DetRow label="Uber Collected" value={`₹${selected.collectedOnline}`} />
                            <DetRow label="Offline Collection" value={`₹${selected.offline}`} />
                            <DetRow label="Cash Collected" value={`₹${selected.cashCollected}`} bold />
                        </DetSection>
                        <DetSection title="Expenses">
                            <DetRow label="CNG" value={`₹${selected.cng}`} />
                            <DetRow label="Toll" value={`₹${selected.toll}`} />
                            <DetRow label="Petrol" value={`₹${selected.petrol}`} />
                            <DetRow label="Advance" value={`₹${selected.advance}`} />
                        </DetSection>
                        <DetSection title="Settlement">
                            <DetRow
                                label="Balance"
                                value={`₹${selected.balance}`}
                                bold
                                color={selected.balance >= 0 ? "green" : "red"}
                            />
                            <DetRow label="GPay" value={`₹${selected.gpay}`} />
                            <DetRow label="Cash" value={`₹${selected.cash}`} />
                            <DetRow
                                label="Difference"
                                value={`${selected.difference > 0 ? "-" : selected.difference < 0 ? "+" : ""}₹${Math.abs(selected.difference)}`}
                                bold
                                color={selected.difference === 0 ? "green" : selected.difference > 0 ? "red" : "blue"}
                            />
                        </DetSection>

                        {selected.screenshot && (
                            <DetSection title="Payment Screenshot">
                                <div className="p-3">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={selected.screenshot}
                                        alt="Payment"
                                        className="w-full rounded-xl border border-slate-200 object-contain max-h-64"
                                    />
                                </div>
                            </DetSection>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // List
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Top bar */}
            <div className="bg-white border-b border-slate-200 shadow-sm px-4 py-3 flex items-center justify-between sticky top-0 z-10">
                <button
                    onClick={handleBack}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-blue-500" />
                    <p className="text-slate-800 font-bold text-sm">Report History</p>
                </div>
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 hover:text-red-500 hover:bg-red-50 transition-colors text-xs font-semibold border border-slate-200"
                >
                    <LogOut className="w-3.5 h-3.5" /> Logout
                </button>
            </div>

            {/* Search */}
            <div className="bg-white border-b border-slate-100 px-4 py-3">
                <div className="relative max-w-sm mx-auto">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        placeholder="Search by date (e.g. Jan 2025)..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-10 h-10 rounded-xl border border-slate-200 text-sm text-slate-700 bg-slate-50 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    />
                    {searching && (
                        <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-slate-400" />
                    )}
                    {search && !searching && (
                        <button
                            onClick={() => {
                                setSearch("");
                                setSearchResults(null);
                            }}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto">
                <div className="max-w-sm mx-auto">
                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                        </div>
                    ) : displayReports.length === 0 ? (
                        <div className="text-center py-20">
                            <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500 font-medium">No reports found</p>
                            <p className="text-slate-400 text-sm mt-1">Try a different search</p>
                        </div>
                    ) : (
                        <>
                            <div className="divide-y divide-slate-100">
                                {displayReports.map((r) => (
                                    <button
                                        key={r._id}
                                        onClick={() => setSelected(r)}
                                        className="w-full flex items-center justify-between px-4 py-4 hover:bg-blue-50/50 active:bg-blue-50 transition-colors text-left bg-white"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-11 h-11 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                                <CalendarDays className="w-5 h-5 text-blue-500" />
                                            </div>
                                            <div>
                                                <p className="text-slate-800 text-sm font-bold">
                                                    {format(new Date(r.date), "dd MMM yyyy")}
                                                </p>
                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                    <Car className="w-3 h-3 text-slate-400" />
                                                    <p className="text-slate-400 text-xs">{r.car?.vehicleNumber}</p>
                                                    <span className="text-slate-300">·</span>
                                                    <p className="text-slate-400 text-xs">₹{r.earnings}</p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="text-right">
                                                <p
                                                    className={`text-sm font-bold ${r.balance >= 0 ? "text-green-600" : "text-red-500"}`}
                                                >
                                                    ₹{r.balance}
                                                </p>
                                                <p className="text-slate-400 text-xs">balance</p>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-slate-300" />
                                        </div>
                                    </button>
                                ))}
                            </div>

                            {hasMore && !search && (
                                <div className="p-4 bg-white border-t border-slate-100">
                                    <button
                                        onClick={handleLoadMore}
                                        disabled={loadingMore}
                                        className="w-full h-11 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                                    >
                                        {loadingMore ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Loading...
                                            </>
                                        ) : (
                                            <>
                                                <Plus className="w-4 h-4" />
                                                Load more reports
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            <div className="bg-white border-t border-slate-100 px-4 py-2.5 text-center">
                <p className="text-xs text-slate-400 font-medium">
                    {displayReports.length} report{displayReports.length !== 1 ? "s" : ""}
                    {hasMore && !search ? " · more available" : ""}
                </p>
            </div>
        </div>
    );
}

function DetSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest px-4 py-2.5 border-b border-slate-100 bg-slate-50">
                {title}
            </p>
            <div className="divide-y divide-slate-50">{children}</div>
        </div>
    );
}

function DetRow({
    label,
    value,
    bold,
    color,
}: {
    label: string;
    value: string;
    bold?: boolean;
    color?: "green" | "red" | "blue";
}) {
    const c =
        color === "green"
            ? "text-green-600"
            : color === "red"
              ? "text-red-500"
              : color === "blue"
                ? "text-blue-500"
                : bold
                  ? "text-slate-800"
                  : "text-slate-600";
    return (
        <div className="flex items-center justify-between px-4 py-3">
            <span className="text-slate-500 text-sm">{label}</span>
            <span className={`text-sm ${bold ? "font-bold" : "font-semibold"} ${c}`}>{value}</span>
        </div>
    );
}
