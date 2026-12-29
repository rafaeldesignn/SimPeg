import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  badge?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: () => void;
  children: React.ReactNode;
}

/**
 * Panel pengelompokan form berbentuk dropdown/accordion agar formulir
 * tetap ringkas dan field utama serta unggah berkas berada di bagian atas.
 */
export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  subtitle,
  badge,
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  children,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const handleClick = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalOpen((prev) => !prev);
    }
  };

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/70">
      <button
        type="button"
        onClick={handleClick}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-100/80 transition"
      >
        <div className="min-w-0 pr-2">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-800">{title}</span>
            {badge && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white text-slate-600 border border-slate-200">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
        <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-slate-500">
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-blue-600" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="p-3.5 pt-3 border-t border-slate-200 bg-white space-y-3">
          {children}
        </div>
      )}
    </div>
  );
};
