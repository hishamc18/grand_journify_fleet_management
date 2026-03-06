"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LogOut, Loader2, ChevronDown, History, AlertCircle } from "lucide-react";
import { cache } from "@/lib/userCache";
import ImageUpload from "./ImageUpload";

interface Car {
    _id: string;
    vehicleNumber: string;
    vehicleName: string;
}
interface EditData {
    _id: string;
    date: string;
    car: { _id: string; vehicleNumber: string; vehicleName: string };
    totalKm: number;
    earnings: number;
    offline: number;
    collectedOnline: number;
    cng: number;
    toll: number;
    petrol: number;
    advance: number;
    gpay: number;
    cash: number;
    screenshot?: string;
}
interface Props {
    driverName: string;
    driverId: string;
    onLogout: () => void;
    editMode?: boolean;
    editData?: EditData;
    onEditSuccess?: () => void;
}

const toNum = (v: string | number) => parseFloat(String(v)) || 0;
const toStr = (v: number) => String(v);
const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function ReportForm({ driverName, driverId, onLogout, editMode, editData, onEditSuccess }: Props) {
    const router = useRouter();
    const [cars, setCars] = useState<Car[]>(cache.getCars() || []);
    const [loadingCars, setLoadingCars] = useState(!cache.getCars());
    const [submitting, setSubmitting] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [dateWarning, setDateWarning] = useState("");
    const [checkingDate, setCheckingDate] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [screenshotUrl, setScreenshotUrl] = useState<string | null>(editData?.screenshot || null);
    const dateCheckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [form, setForm] = useState({
        date: editMode ? editData!.date.split("T")[0] : todayStr(),
        carId: editMode ? editData!.car._id : cache.getLastCarId() || "",
        totalKm: editMode ? toStr(editData!.totalKm) : "",
        earnings: editMode ? toStr(editData!.earnings) : "",
        offline: editMode ? toStr(editData!.offline) : "",
        collectedOnline: editMode ? toStr(editData!.collectedOnline) : "",
        cng: editMode ? toStr(editData!.cng) : "",
        toll: editMode ? toStr(editData!.toll) : "",
        petrol: editMode ? toStr(editData!.petrol) : "",
        advance: editMode ? toStr(editData!.advance) : "",
        gpay: editMode ? toStr(editData!.gpay) : "",
        cash: editMode ? toStr(editData!.cash) : "",
    });

    const cashCollected = toNum(form.collectedOnline) + toNum(form.offline);
    const totalExpenses = toNum(form.cng) + toNum(form.toll) + toNum(form.petrol) + toNum(form.advance);
    const balance = cashCollected - totalExpenses;
    const settlement = toNum(form.gpay) + toNum(form.cash);
    const difference = balance - settlement;

    useEffect(() => {
        const cached = cache.getCars();

        // Always fetch last used car from history (non-edit mode)
        if (!editMode) {
            fetch("/api/user/report/history?page=1&limit=1")
                .then((r) => r.json())
                .then((historyData) => {
                    if (historyData?.reports?.length > 0) {
                        const lastCar = historyData.reports[0].car?._id;
                        if (lastCar) {
                            cache.setLastCarId(lastCar);
                            // Always override with latest — driver may have switched cars
                            setForm((f) => ({ ...f, carId: lastCar }));
                        }
                    }
                })
                .catch(() => {});
        }

        if (cached) {
            setCars(cached);
            setLoadingCars(false);
            return;
        }

        fetch("/api/user/cars")
            .then((r) => r.json())
            .then((carsData) => {
                const list = carsData.cars || [];
                cache.setCars(list);
                setCars(list);
                setLoadingCars(false);
            });
    }, [editMode]);

    const checkDate = useCallback(
        async (date: string) => {
            if (editMode || !date) return;
            setCheckingDate(true);
            setDateWarning("");
            try {
                const res = await fetch(`/api/user/report/check?date=${date}`);
                const data = await res.json();
                setDateWarning(data.exists ? "Report already submitted for this date." : "");
            } finally {
                setCheckingDate(false);
            }
        },
        [editMode],
    );

    useEffect(() => {
        checkDate(form.date);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (dateCheckTimer.current) clearTimeout(dateCheckTimer.current);
        dateCheckTimer.current = setTimeout(() => checkDate(form.date), 400);
        return () => {
            if (dateCheckTimer.current) clearTimeout(dateCheckTimer.current);
        };
    }, [form.date, checkDate]);

    useEffect(() => {
        if (form.carId && !editMode) cache.setLastCarId(form.carId);
    }, [form.carId, editMode]);

    const set = (k: string, v: string) => {
        setForm((f) => ({ ...f, [k]: v }));
        setErrors((e) => {
            const n = { ...e };
            delete n[k];
            return n;
        });
    };

    const validate = () => {
        const e: Record<string, string> = {};
        if (!form.date) e.date = "Required";
        if (dateWarning && !editMode) e.date = dateWarning;
        if (!form.carId) e.carId = "Required";
        if (!form.earnings) e.earnings = "Required";
        if (!form.collectedOnline && !form.offline) e.collectedOnline = "Required";
        return e;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const errs = validate();
        if (Object.keys(errs).length > 0) {
            setErrors(errs);
            return;
        }
        setSubmitting(true);
        try {
            const url = editMode ? `/api/user/report/${editData!._id}` : "/api/user/report";
            const method = editMode ? "PATCH" : "POST";
            // Non-mandatory fields default to "0" if left empty
            const payload = { ...form };
            const nonMandatory = ["totalKm", "offline", "cng", "toll", "petrol", "advance", "gpay", "cash"] as const;
            nonMandatory.forEach((k) => { if (!payload[k]) payload[k] = "0"; });

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...payload, driverId, screenshotUrl }),
            });
            const data = await res.json();
            if (!res.ok) {
                toast.error(data.error || "Submit failed");
                if (res.status === 403) cache.clearSession();
                return;
            }
            if (editMode) {
                toast.success("Report updated!");
                onEditSuccess?.();
            } else {
                router.push(`/user/success?date=${encodeURIComponent(form.date)}`);
            }
        } catch {
            toast.error("Something went wrong");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-3 pb-6">
            {/* Top bar */}
            {!editMode && (
                <div className="bg-white rounded-2xl border border-slate-300 shadow-sm px-4 py-3 flex items-center justify-between">
                    <div>
                        <p className="text-slate-900 font-bold text-base leading-tight">{driverName}</p>
                        <p className="text-blue-500 text-xs font-medium mt-0.5">Daily Report</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => router.push("/user/history")}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors text-xs font-semibold border border-blue-200"
                        >
                            <History className="w-3.5 h-3.5" /> History
                        </button>
                        <button
                            type="button"
                            onClick={onLogout}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-red-500 transition-colors text-xs font-semibold border border-slate-300"
                        >
                            <LogOut className="w-3.5 h-3.5" /> Logout
                        </button>
                    </div>
                </div>
            )}

            {/* Trip Details */}
            <Card label="Trip Details">
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <FieldLabel>Date *</FieldLabel>
                        <div className="relative">
                            <input
                                type="date"
                                max={todayStr()}
                                value={form.date}
                                onChange={(e) => set("date", e.target.value)}
                                className={`w-full h-11 px-3 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all
                  ${errors.date || dateWarning ? "border-red-400 bg-red-50" : "border-slate-300 hover:border-slate-400"}`}
                            />
                            {checkingDate && (
                                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 animate-spin text-slate-400" />
                            )}
                        </div>
                        {dateWarning && (
                            <div className="flex items-start gap-1.5 mt-1.5 px-2.5 py-2 bg-red-50 border border-red-300 rounded-lg">
                                <AlertCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0 mt-0.5" />
                                <p className="text-xs text-red-500 leading-snug font-medium">{dateWarning}</p>
                            </div>
                        )}
                        {errors.date && !dateWarning && <p className="text-xs text-red-500 mt-1 pl-1">{errors.date}</p>}
                    </div>

                    <div>
                        <FieldLabel>Vehicle *</FieldLabel>
                        {loadingCars ? (
                            <div className="h-11 rounded-xl border border-slate-300 bg-white flex items-center px-3">
                                <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                            </div>
                        ) : (
                            <div className="relative">
                                <select
                                    value={form.carId}
                                    onChange={(e) => set("carId", e.target.value)}
                                    className={`w-full h-11 px-3 pr-8 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none transition-all
                    ${errors.carId ? "border-red-400 bg-red-50" : "border-slate-300 hover:border-slate-400"}`}
                                >
                                    <option value="">Select...</option>
                                    {cars.map((c) => (
                                        <option key={c._id} value={c._id}>
                                            {c.vehicleNumber}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            </div>
                        )}
                        {form.carId &&
                            (() => {
                                const car = cars.find((c) => c._id === form.carId);
                                return car ? (
                                    <p className="text-xs text-blue-500 font-medium mt-1 pl-1 truncate">
                                        {car.vehicleName}
                                    </p>
                                ) : null;
                            })()}
                        {errors.carId && <p className="text-xs text-red-500 mt-1 pl-1">{errors.carId}</p>}
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-3">
                    <NumField
                        label="Total KM"
                        value={form.totalKm}
                        onChange={(v) => set("totalKm", v)}
                        error={errors.totalKm}
                    />
                    <NumField
                        label="Earnings (₹)"
                        value={form.earnings}
                        onChange={(v) => set("earnings", v)}
                        error={errors.earnings}
                        required
                    />
                </div>
            </Card>

            {/* Collections */}
            <Card label="Collections">
                <div className="grid grid-cols-2 gap-3">
                    <NumField
                        label="Uber Collection (₹)"
                        value={form.collectedOnline}
                        onChange={(v) => set("collectedOnline", v)}
                        error={errors.collectedOnline}
                        required
                    />
                    <NumField
                        label="Offline Collection (₹)"
                        value={form.offline}
                        onChange={(v) => set("offline", v)}
                    />
                </div>
                <CalcRow label="Cash Collected" value={cashCollected} color="blue" />
            </Card>

            {/* Expenses */}
            <Card label="Expenses">
                <div className="grid grid-cols-2 gap-3">
                    <NumField label="CNG (₹)"     value={form.cng}     onChange={(v) => set("cng", v)} />
                    <NumField label="Toll (₹)"    value={form.toll}    onChange={(v) => set("toll", v)} />
                    <NumField label="Petrol (₹)"  value={form.petrol}  onChange={(v) => set("petrol", v)} />
                    <NumField label="Advance (₹)" value={form.advance} onChange={(v) => set("advance", v)} />
                </div>
                <CalcRow label="Balance" value={balance} color={balance >= 0 ? "green" : "red"} large />
            </Card>

            {/* Settlement */}
            <Card label="Settlement">
                <div className="grid grid-cols-2 gap-3">
                    <NumField label="GPay (₹)" value={form.gpay} onChange={(v) => set("gpay", v)} />
                    <NumField label="Cash (₹)" value={form.cash} onChange={(v) => set("cash", v)} />
                </div>
                <div
                    className={`flex items-center justify-between px-4 py-3 rounded-xl border-2 mt-1 ${
                        Math.abs(difference) < 0.01
                            ? "bg-green-50 border-green-300 text-green-700"
                            : difference > 0
                              ? "bg-red-50 border-red-300 text-red-600"
                              : "bg-blue-50 border-blue-300 text-blue-600"
                    }`}
                >
                    <span className="text-sm font-semibold">Remaining</span>
                    <span className="text-lg font-bold">
                        {difference > 0 ? "-" : difference < 0 ? "+" : ""}₹{Math.abs(difference).toFixed(2)}
                    </span>
                </div>

                {/* Screenshot — only visible when GPay has a value */}
                {toNum(form.gpay) > 0 && (
                    <div className="mt-3">
                        <FieldLabel>Payment Screenshot</FieldLabel>
                        <ImageUpload
                            value={screenshotUrl}
                            onChange={setScreenshotUrl}
                            onUploadingChange={setUploading}
                        />
                    </div>
                )}
            </Card>

            {/* Submit */}
            <button
                type="submit"
                disabled={submitting || uploading || (!!dateWarning && !editMode)}
                className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-300 text-white font-bold text-base rounded-2xl shadow-md shadow-blue-200 transition-all flex items-center justify-center gap-2"
                style={{ height: 52 }}
            >
                {submitting ? (
                    <><Loader2 className="w-5 h-5 animate-spin" />Submitting...</>
                ) : uploading ? (
                    <><Loader2 className="w-5 h-5 animate-spin" />Waiting for upload...</>
                ) : editMode ? (
                    "Save Changes"
                ) : (
                    "Submit Report"
                )}
            </button>
        </form>
    );
}

function Card({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="bg-white rounded-2xl border border-slate-300 shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-100">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">{label}</p>
            </div>
            <div className="p-4 space-y-3">{children}</div>
        </div>
    );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
    return <p className="text-xs font-semibold text-slate-600 mb-1.5">{children}</p>;
}

function NumField({
    label,
    value,
    onChange,
    error,
    required,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    error?: string;
    required?: boolean;
}) {
    return (
        <div>
            <FieldLabel>
                {label}
                {required && " *"}
            </FieldLabel>
            <input
                type="text"
                inputMode="decimal"
                min="0"
                step="any"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="0"
                className={`w-full h-11 px-3 rounded-xl border text-sm text-slate-900 bg-white placeholder:text-slate-400
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all
          ${error ? "border-red-400 bg-red-50" : "border-slate-300 hover:border-slate-400"}`}
            />
            {error && <p className="text-xs text-red-500 mt-1 pl-1">{error}</p>}
        </div>
    );
}

function CalcRow({
    label,
    value,
    color,
    large,
}: {
    label: string;
    value: number;
    color: "blue" | "green" | "red";
    large?: boolean;
}) {
    const cls = {
        blue:  "bg-blue-50 border-blue-300 text-blue-700",
        green: "bg-green-50 border-green-300 text-green-700",
        red:   "bg-red-50 border-red-300 text-red-600",
    }[color];
    return (
        <div className={`flex items-center justify-between px-4 rounded-xl border mt-1 ${cls} ${large ? "py-3" : "py-2"}`}>
            <span className={`font-semibold ${large ? "text-sm" : "text-xs"}`}>{label}</span>
            <span className={`font-bold ${large ? "text-xl" : "text-base"}`}>₹{value.toFixed(2)}</span>
        </div>
    );
}