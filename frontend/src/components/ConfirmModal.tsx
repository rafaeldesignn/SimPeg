import React from 'react';
import { AlertTriangle, Trash2, AlertCircle, CheckCircle2, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  mode?: 'confirm' | 'alert';
  variant?: 'danger' | 'warning' | 'info';
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm?: () => void;
  onClose: () => void;
}

/**
 * Dialog konfirmasi & notifikasi internal SimPeg UPITRA
 * sebagai pengganti popup bawaan browser (window.confirm / window.alert).
 */
export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  mode = 'confirm',
  variant = 'danger',
  title,
  message,
  confirmLabel = 'Hapus Data',
  cancelLabel = 'Batal',
  loading = false,
  onConfirm,
  onClose,
}) => {
  if (!isOpen) return null;

  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning';

  const iconBoxClass = isDanger
    ? 'bg-red-50 text-red-600 border-red-200'
    : isWarning
    ? 'bg-amber-50 text-amber-600 border-amber-200'
    : 'bg-blue-50 text-blue-600 border-blue-200';

  const confirmBtnClass = isDanger
    ? 'bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-600/20'
    : isWarning
    ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm shadow-amber-600/20'
    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20';

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => !loading && onClose()}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 flex items-start space-x-3.5">
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBoxClass}`}>
            {isDanger ? (
              <Trash2 className="w-5 h-5" />
            ) : isWarning ? (
              <AlertTriangle className="w-5 h-5" />
            ) : mode === 'alert' ? (
              <AlertCircle className="w-5 h-5" />
            ) : (
              <CheckCircle2 className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              <button
                type="button"
                disabled={loading}
                onClick={onClose}
                className="p-1 -mt-1 -mr-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{message}</p>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-2">
          {mode === 'confirm' && (
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 text-xs font-semibold transition disabled:opacity-50"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => (mode === 'confirm' && onConfirm ? onConfirm() : onClose())}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition disabled:opacity-50 ${confirmBtnClass}`}
          >
            {loading ? 'Memproses...' : mode === 'alert' ? 'Tutup' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
