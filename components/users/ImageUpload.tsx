'use client';

import { useRef, useState } from 'react';
import imageCompression from 'browser-image-compression';
import { ImagePlus, X, Loader2, ZoomIn, CheckCircle2 } from 'lucide-react';

interface Props {
  value:             string | null;
  onChange:          (url: string | null) => void;
  onUploadingChange: (uploading: boolean) => void;
}

export default function ImageUpload({ value, onChange, onUploadingChange }: Props) {
  const inputRef              = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [preview,   setPreview]   = useState<string | null>(value);
  const [error,     setError]     = useState('');
  const [lightbox,  setLightbox]  = useState(false);

  const handleFile = async (file: File) => {
    setError('');
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic'];
    if (!allowed.includes(file.type)) { setError('Only JPG, PNG, WEBP images allowed.'); return; }

    setUploading(true); onUploadingChange(true);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true,
        fileType: 'image/jpeg', initialQuality: 0.8,
      });

      const localUrl = URL.createObjectURL(compressed);
      setPreview(localUrl);

      const formData = new FormData();
      formData.append('file', compressed, `screenshot-${Date.now()}.jpg`);

      const res  = await fetch('/api/user/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) { setError(data.error || 'Upload failed'); setPreview(value); onChange(value); return; }
      setPreview(data.url);
      onChange(data.url);
    } catch {
      setError('Upload failed. Please try again.');
      setPreview(value);
    } finally {
      setUploading(false);
      onUploadingChange(false);
    }
  };

  const handleRemove = () => {
    setPreview(null); onChange(null); setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-1.5">
      <input ref={inputRef} type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp,image/heic"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />

      {preview ? (
        <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm">
          <div className="relative cursor-pointer group" onClick={() => setLightbox(true)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Payment screenshot"
              className="w-full max-h-44 object-contain bg-slate-50" />
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <ZoomIn className="w-7 h-7 text-white" />
            </div>
          </div>
          <div className="flex items-center justify-between px-3 py-2 bg-white border-t border-slate-100">
            <p className="text-xs font-semibold flex items-center gap-1.5 text-green-600">
              {uploading
                ? <><Loader2 className="w-3 h-3 animate-spin text-blue-500" /><span className="text-blue-500">Uploading...</span></>
                : <><CheckCircle2 className="w-3.5 h-3.5" />Uploaded</>}
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
                className="text-xs font-semibold text-blue-500 hover:text-blue-700 disabled:opacity-40">
                Replace
              </button>
              <button type="button" onClick={handleRemove} disabled={uploading}
                className="text-xs font-semibold text-red-400 hover:text-red-600 disabled:opacity-40">
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
          className="w-full border-2 border-dashed border-slate-200 hover:border-blue-300 rounded-xl py-5 flex flex-col items-center gap-2 text-slate-400 hover:text-blue-500 transition-all bg-slate-50 hover:bg-blue-50 disabled:opacity-50">
          {uploading
            ? <><Loader2 className="w-5 h-5 animate-spin text-blue-500" /><span className="text-sm font-medium text-blue-500">Uploading...</span></>
            : <><ImagePlus className="w-5 h-5" /><span className="text-sm font-medium">Add Payment Screenshot</span><span className="text-xs text-slate-400">JPG, PNG, WEBP · Max 5MB</span></>}
        </button>
      )}

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-red-500 px-1">
          <X className="w-3 h-3 flex-shrink-0" />{error}
        </div>
      )}

      {lightbox && preview && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightbox(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Full screenshot"
            className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()} />
          <button onClick={() => setLightbox(false)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}