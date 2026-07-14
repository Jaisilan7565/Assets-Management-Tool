import { createContext, useContext, useState, useCallback } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  X,
} from "lucide-react";

const ToastContext = createContext(null);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback(
    (title, message, type = "success", duration = 4000) => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, title, message, type }]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    },
    [],
  );

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const typeConfig = {
    success: {
      bg: "bg-success-light border-success/30 text-success shadow-success-light/20",
      icon: <CheckCircle2 size={18} className="text-success shrink-0 mt-0.5" />,
      titleColor: "text-success font-bold",
    },
    error: {
      bg: "bg-danger-light border-danger/30 text-danger shadow-danger-light/20",
      icon: <AlertCircle size={18} className="text-danger shrink-0 mt-0.5" />,
      titleColor: "text-danger font-bold",
    },
    warning: {
      bg: "bg-warning-light border-warning/30 text-warning shadow-warning-light/20",
      icon: (
        <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" />
      ),
      titleColor: "text-warning font-bold",
    },
    info: {
      bg: "bg-primary-light border-primary/30 text-primary shadow-primary-light/20",
      icon: <Info size={18} className="text-primary shrink-0 mt-0.5" />,
      titleColor: "text-primary font-bold",
    },
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Toast Container - Top Right of the Screen */}
      <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 w-full max-w-sm pointer-events-none">
        {toasts.map((toast) => {
          const config = typeConfig[toast.type] || typeConfig.info;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 p-4 bg-white border rounded-xl shadow-xl backdrop-blur-md animate-in slide-in-from-left-4 fade-in duration-200 transition-all ${config.bg}`}
            >
              {config.icon}
              <div className="flex-1 min-w-0">
                <h4 className={`text-xs ${config.titleColor} leading-tight`}>
                  {toast.title}
                </h4>
                {toast.message && (
                  <p className="text-[10px] text-text-muted mt-1 font-semibold leading-normal">
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="p-0.5 hover:bg-black/5 rounded-md text-text-muted hover:text-text-main transition-colors shrink-0 cursor-pointer self-start"
              >
                <X size={12} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};
