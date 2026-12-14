import React from 'react';
import { ConfirmDialogState } from '../types';
import { ShieldAlert, CheckCircle2, X } from 'lucide-react';

interface Props {
  dialog: ConfirmDialogState | null;
  busy?: boolean;
  onClose: () => void;
}

export const ConfirmModal: React.FC<Props> = ({ dialog, busy, onClose }) => {
  if (!dialog || !dialog.open) return null;
  const isDanger = dialog.tone === 'danger';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            {isDanger ? (
              <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-indigo-700 shrink-0" />
            )}
            <h3 className="text-base font-bold text-slate-900">{dialog.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-md cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <p className="text-sm text-slate-700 leading-relaxed">{dialog.message}</p>
          {dialog.details.length > 0 && (
            <ul className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs text-slate-700">
              {dialog.details.map((d, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-indigo-700 font-bold">•</span>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            रद्द करा
          </button>
          <button
            type="button"
            onClick={dialog.onConfirm}
            disabled={busy}
            className={`px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer disabled:opacity-60 ${
              isDanger
                ? 'bg-red-700 hover:bg-red-800'
                : 'bg-indigo-900 hover:bg-indigo-950'
            }`}
          >
            {busy ? 'प्रक्रिया सुरू आहे...' : dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
