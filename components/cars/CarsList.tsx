'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Car, Trash2, Loader2, Hash } from 'lucide-react';

interface CarItem {
  _id: string;
  vehicleNumber: string;
  vehicleName: string;
  ownerName: string;
}

export default function CarsList() {
  const [cars, setCars] = useState<CarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchCars = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/cars');
      const data = await res.json();
      if (res.ok) setCars(data.cars);
    } catch { toast.error('Failed to load cars'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchCars();
    window.addEventListener('cars-updated', fetchCars);
    return () => window.removeEventListener('cars-updated', fetchCars);
  }, [fetchCars]);

  const handleDelete = async (id: string, num: string) => {
    if (!confirm(`Delete car "${num}"?`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/cars/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast.success(`Car "${num}" deleted`);
      setCars((prev) => prev.filter((c) => c._id !== id));
    } catch { toast.error('Failed to delete car'); }
    finally { setDeletingId(null); }
  };

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
              <Car className="w-4 h-4 text-slate-600" />
            </div>
            <CardTitle className="text-base text-slate-800">All Cars</CardTitle>
          </div>
          <Badge variant="secondary">{cars.length} total</Badge>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
          </div>
        ) : cars.length === 0 ? (
          <div className="text-center py-12">
            <Car className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No cars yet</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {cars.map((car) => (
              <div
                key={car._id}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Car className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Hash className="w-3 h-3 text-slate-400" />
                      <p className="font-bold text-slate-800 text-sm">{car.vehicleNumber}</p>
                    </div>
                    <p className="text-slate-600 text-xs">{car.vehicleName}</p>
                    <p className="text-slate-400 text-xs">Owner: {car.ownerName}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(car._id, car.vehicleNumber)}
                  disabled={deletingId === car._id}
                  className="w-8 h-8 text-slate-400 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  {deletingId === car._id
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <Trash2 className="w-4 h-4" />}
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}