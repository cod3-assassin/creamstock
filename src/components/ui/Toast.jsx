import { Toaster, toast as hotToast } from 'react-hot-toast';

export function ToastProvider({ children }) {
  return (
    <>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3200,
          style: {
            background: 'var(--glass-bg-strong)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            color: 'var(--color-cocoa-900)',
            border: '1px solid var(--glass-outline)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-float)',
            fontFamily: 'var(--font-sans)',
            fontSize: '13px',
            fontWeight: 500,
            padding: '12px 16px',
          },
          success: {
            iconTheme: {
              primary: 'var(--color-mint-500)',
              secondary: 'var(--color-mint-100)',
            },
          },
          error: {
            iconTheme: {
              primary: 'var(--color-chili-500)',
              secondary: 'var(--color-chili-100)',
            },
          },
        }}
      />
    </>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return {
    success: (msg) => hotToast.success(msg),
    error: (msg) => hotToast.error(msg),
    info: (msg) => hotToast(msg),
  };
}
