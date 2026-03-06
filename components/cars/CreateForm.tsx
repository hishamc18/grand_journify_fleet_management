'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Car } from 'lucide-react';

export default function CreateCarForm() {
  const [form, setForm] = useState({ vehicleNumber: '', vehicleName: '', ownerName: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/admin/cars', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Failed to add car'); return; }
      toast.success(`Car "${form.vehicleNumber}" added!`);
      setForm({ vehicleNumber: '', vehicleName: '', ownerName: '' });
      window.dispatchEvent(new CustomEvent('cars-updated'));
    } catch {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
            <Car className="w-4 h-4 text-blue-600" />
          </div>
          <CardTitle className="text-base text-slate-800">Add New Car</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm text-slate-700">Vehicle Number</Label>
            <Input
              placeholder="e.g. KL 07 AB 1234"
              value={form.vehicleNumber}
              onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm text-slate-700">Vehicle Name</Label>
            <Input
              placeholder="e.g. Toyota Camry"
              value={form.vehicleName}
              onChange={(e) => setForm({ ...form, vehicleName: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm text-slate-700">Owner Name</Label>
            <Input
              placeholder="Owner's full name"
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              required
            />
          </div>
          <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={loading}>
            {loading ? 'Adding...' : 'Add Car'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}