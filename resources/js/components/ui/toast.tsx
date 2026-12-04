import { createContext, useContext, useCallback, useState, useRef, useEffect, type ReactNode } from 'react';

type Toast = {
  id: string;
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive' | 'success';
  duration?: number;
};

type ToastContextType = {
  toast: (toast: Omit<Toast, 'id'>) => void;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastContextType | undefined>(undefined);

let toastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback(
    ({ title, description, variant = 'default', duration = 4000 }: Omit<Toast, 'id'>) => {
      const id = String(++toastId);
      setToasts((prev) => [...prev, { id, title, description, variant, duration }]);
      return id;
    },
    []
  );

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = { toast, dismiss };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

type ToastItemProps = { toast: Toast; onDismiss: (id: string) => void };

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    timerRef.current = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss(toast.id), 300);
    }, toast.duration);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [toast.duration, toast.id, onDismiss]);

  const variantClasses: Record<string, string> = {
    default: 'bg-border text-foreground border border-border/50',
    destructive: 'bg-destructive text-destructive-foreground border border-destructive/30',
    success: 'bg-green-600 text-white border border-green-500/30',
  };

  if (!visible) return null;

  return (
    <div
      className={`pointer-events-auto flex items-center gap-3 rounded-lg border p-4 shadow-lg animate-in slide-in-from-right-2 duration-200 min-w-[320px] max-w-xs ${variantClasses[toast.variant || 'default']}`}
      role="alert"
    >
      {toast.variant === 'success' && (
        <svg className="size-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      )}
      <div className="flex flex-col leading-none">
        {toast.title && <h4 className="font-semibold text-sm">{toast.title}</h4>}
        {toast.description && (
          <p className="text-xs opacity-90">{toast.description}</p>
        )}
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="ml-auto size-5 rounded hover:opacity-70 transition-opacity"
        aria-label="Tutup notifikasi"
      >
        <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
