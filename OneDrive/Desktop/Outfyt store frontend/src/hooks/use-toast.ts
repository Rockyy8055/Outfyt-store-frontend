import { useCallback, useState } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  type: ToastType;
  title: string;
  description?: string;
}

export function useToast(timeout = 4000) {
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const hide = useCallback(() => setToast(null), []);

  const show = useCallback(
    (message: Omit<ToastMessage, 'id'>) => {
      const id = Date.now();
      setToast({ id, ...message });
      setTimeout(hide, timeout);
    },
    [hide, timeout]
  );

  return { toast, show, hide };
}
