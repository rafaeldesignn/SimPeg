import React, { useRef, useState } from 'react';
import { Upload, FileText, CheckCircle2, ExternalLink, Loader2, X } from 'lucide-react';
import * as api from '../services/api';

interface FileUploadFieldProps {
  label: string;
  folder: 'sk' | 'ijazah' | 'transkrip' | 'foto' | 'izin' | 'dokumen';
  value: string;
  onChange: (url: string) => void;
  accept?: string;
  helperText?: string;
}

export const FileUploadField: React.FC<FileUploadFieldProps> = ({
  label,
  folder,
  value,
  onChange,
  accept = '.pdf,.png,.jpg,.jpeg',
  helperText = 'Format PDF, JPG, PNG (Maks. 2 MB)',
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'png', 'jpg', 'jpeg'].includes(ext)) {
      setError('Format file tidak didukung. Gunakan PDF, JPG, atau PNG.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran file melebihi batas maksimal 2 MB.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const result = await api.uploadFile(file, folder);
      onChange(result.url);
    } catch (err: any) {
      setError(err.message || 'Gagal mengunggah berkas');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5 text-xs">
      <label className="block font-semibold text-slate-700">{label}</label>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleFileSelected}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-semibold transition disabled:opacity-50 shrink-0"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          <span>{uploading ? 'Mengunggah...' : 'Pilih & Unggah Berkas'}</span>
        </button>

        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="URL berkas otomatis terisi setelah unggah..."
          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-mono text-[11px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Hapus tautan berkas"
            className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {value && (
        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5 text-[11px] text-emerald-800">
          <span className="inline-flex items-center space-x-1.5 font-medium truncate">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">Berkas tersimpan di server</span>
          </span>
          <a
            href={value}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center space-x-1 font-bold text-emerald-700 hover:underline shrink-0 ml-2"
          >
            <FileText className="w-3 h-3" />
            <span>Buka PDF/File</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {error && (
        <p className="text-[11px] text-red-600 font-medium">{error}</p>
      )}
      {!value && !error && (
        <p className="text-[10px] text-slate-400">{helperText}</p>
      )}
    </div>
  );
};
