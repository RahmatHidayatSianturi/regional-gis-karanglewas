import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { CATEGORY_META, type DataSourceType, type FacilityCategory } from '@/types/gis';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'soft';
  size?: 'xs' | 'sm' | 'md' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-[#315B72] text-white hover:bg-[#274A5D] active:bg-[#1F3C4C] border border-transparent shadow-sm',
      secondary:
        'bg-[#6B91A5] text-white hover:bg-[#5A7F93] active:bg-[#4C6D7F] border border-transparent shadow-sm',
      soft:
        'bg-[#EAF1F5] text-[#315B72] hover:bg-[#DCE8EF] border border-[#D4E2EA]',
      outline:
        'bg-white text-[#263445] hover:bg-[#F5F7FA] border border-[#E5EAF0] shadow-sm',
      ghost:
        'bg-transparent text-[#718096] hover:bg-[#EAF1F5]/70 hover:text-[#263445] border border-transparent',
      danger:
        'bg-[#D98282] text-white hover:bg-[#C76C6C] border border-transparent shadow-sm',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      xs: 'h-7 px-2.5 text-xs rounded-[10px]',
      sm: 'h-8 px-3 text-xs rounded-[10px]',
      md: 'h-9 px-4 text-sm rounded-[11px]',
      icon: 'h-8 w-8 p-0 rounded-[10px]',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315B72]/35 disabled:pointer-events-none disabled:opacity-50',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'bg-white border border-[#E5EAF0] rounded-[12px] shadow-card',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Badge({
  variant = 'default',
  className,
  children,
}: {
  variant?: 'default' | 'primary' | 'secondary' | 'green' | 'amber' | 'rose' | 'slate';
  className?: string;
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    default: 'bg-[#F5F7FA] text-[#263445] border-[#E5EAF0]',
    primary: 'bg-[#EAF1F5] text-[#315B72] border-[#C9DBE5]',
    secondary: 'bg-[#EEF4F7] text-[#4E7287] border-[#D3E0E8]',
    green: 'bg-[#EFF6F2] text-[#4B7563] border-[#C9DED4]',
    amber: 'bg-[#FCF6EE] text-[#9B6D34] border-[#EED9BD]',
    rose: 'bg-[#FDF1F1] text-[#A24E4E] border-[#F0CACA]',
    slate: 'bg-[#F5F7FA] text-[#718096] border-[#E5EAF0]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-medium rounded-full border whitespace-nowrap',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function CategoryBadge({ category }: { category: FacilityCategory }) {
  const meta = CATEGORY_META[category] || CATEGORY_META.Pemerintahan;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full border whitespace-nowrap',
        meta.textClass,
        meta.borderClass
      )}
      style={{ backgroundColor: meta.bgLight }}
    >
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: meta.color }}
      />
      {meta.label}
    </span>
  );
}

export function DataSourceBadge({ source }: { source: DataSourceType }) {
  if (source === 'Verified Data') {
    return <Badge variant="green">Data Terverifikasi</Badge>;
  }
  if (source === 'Sample Data') {
    return <Badge variant="amber">Data Sampel</Badge>;
  }
  if (source === 'Imported Data') {
    return <Badge variant="primary">Data Impor</Badge>;
  }
  return <Badge variant="secondary">Data Eksternal</Badge>;
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-9 w-full rounded-[10px] border border-[#E5EAF0] bg-white px-3 text-sm text-[#263445] placeholder:text-[#718096]/70 focus:border-[#315B72] focus:outline-none focus:ring-2 focus:ring-[#315B72]/15 disabled:bg-[#F5F7FA] disabled:text-[#718096]',
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-[10px] border border-[#E5EAF0] bg-white p-3 text-sm text-[#263445] placeholder:text-[#718096]/70 focus:border-[#315B72] focus:outline-none focus:ring-2 focus:ring-[#315B72]/15 disabled:bg-[#F5F7FA]',
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-9 rounded-[10px] border border-[#E5EAF0] bg-white px-3 text-sm text-[#263445] focus:border-[#315B72] focus:outline-none focus:ring-2 focus:ring-[#315B72]/15 disabled:bg-[#F5F7FA]',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315B72]/40',
        checked ? 'bg-[#315B72]' : 'bg-[#CBD5E1]'
      )}
    >
      <span
        className={cn(
          'pointer-events-none block h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-4' : 'translate-x-0'
        )}
      />
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] bg-[#263445]/45 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={cn(
          'bg-white border border-[#E5EAF0] rounded-[14px] shadow-panel w-full overflow-hidden my-auto',
          maxWidth
        )}
      >
        <div className="px-5 py-4 border-b border-[#E5EAF0] flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#263445]">{title}</h3>
            {subtitle && <p className="text-xs text-[#718096] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[10px] text-[#718096] hover:text-[#263445] hover:bg-[#F5F7FA]"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Hapus',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1100] bg-[#263445]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white border border-[#E5EAF0] rounded-[14px] shadow-panel max-w-md w-full p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-[11px] bg-[#FDF1F1] text-[#D98282] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[#263445]">{title}</h4>
            <p className="text-xs text-[#718096] mt-1 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5EAF0]">
          <Button variant="outline" size="sm" onClick={onCancel}>
            Batal
          </Button>
          <Button variant="danger" size="sm" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center justify-center gap-2.5">
      <div className="h-12 w-12 rounded-[12px] bg-[#EAF1F5] text-[#315B72] flex items-center justify-center">
        <Icon className="w-6 h-6" />
      </div>
      <div className="text-sm font-semibold text-[#263445]">{title}</div>
      <div className="text-xs text-[#718096] max-w-sm leading-relaxed">{description}</div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
