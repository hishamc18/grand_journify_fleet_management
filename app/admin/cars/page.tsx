import CreateCarForm from '@/components/cars/CreateForm';
import CarsList from '@/components/cars/CarsList';

export default function CarsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Cars</h1>
        <p className="text-slate-500 mt-1">Manage your fleet vehicles</p>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-2">
          <CreateCarForm />
        </div>
        <div className="xl:col-span-3">
          <CarsList />
        </div>
      </div>
    </div>
  );
}