import { PropsWithChildren, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useStoreProfile } from '../hooks/use-store-profile';
import { updateStoreOnlineStatus } from '../services/store-presence-service';
import { StoreProfile } from '../types';
import { useAuth } from './auth-provider';

type UpdateArgs = {
  storeId: string;
  isOnline: boolean;
};

type StorePresenceContextValue = {
  isToggleOn: boolean;
  isOnline: boolean;
  isUpdating: boolean;
  enableToggle: () => Promise<void>;
  disableToggle: () => Promise<void>;
};

const StorePresenceContext = createContext<StorePresenceContextValue | undefined>(undefined);

export function StorePresenceProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: store } = useStoreProfile({ enabled: Boolean(user?.id), refetchOnMount: true });

  const storeId = store?.id ?? null;
  const storeProfileKey = useMemo(() => ['store-profile', user?.id] as const, [user?.id]);

  const [isToggleOn, setIsToggleOn] = useState(Boolean(store?.is_online));
  const toggleRef = useRef(Boolean(store?.is_online));
  const hasHydratedToggle = useRef(false);

  useEffect(() => {
    if (!storeId) {
      setIsToggleOn(false);
      toggleRef.current = false;
      hasHydratedToggle.current = false;
      return;
    }

    if (!hasHydratedToggle.current && typeof store?.is_online === 'boolean') {
      const nextToggle = Boolean(store?.is_online);
      setIsToggleOn(nextToggle);
      toggleRef.current = nextToggle;
      hasHydratedToggle.current = true;
    }
  }, [storeId, store?.is_online]);

  const { mutateAsync, isPending } = useMutation({
    mutationFn: async ({ storeId: targetStoreId, isOnline }: UpdateArgs) => {
      await updateStoreOnlineStatus(targetStoreId, isOnline);
      return isOnline;
    },
    onMutate: async ({ isOnline }) => {
      await queryClient.cancelQueries({ queryKey: storeProfileKey });
      const previousStore = queryClient.getQueryData<StoreProfile | null>(storeProfileKey);
      if (previousStore) {
        queryClient.setQueryData<StoreProfile | null>(storeProfileKey, {
          ...previousStore,
          is_online: isOnline
        });
      }
      return { previousStore };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousStore) {
        queryClient.setQueryData(storeProfileKey, context.previousStore);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: storeProfileKey });
    }
  });

  useEffect(() => {
    if (!storeId || !hasHydratedToggle.current) {
      return;
    }

    toggleRef.current = Boolean(store?.is_online);
    setIsToggleOn(Boolean(store?.is_online));
  }, [store?.is_online, storeId]);

  const enableToggle = useCallback(async () => {
    if (!storeId) {
      throw new Error('Store profile is not ready.');
    }

    setIsToggleOn(true);
    toggleRef.current = true;

    try {
      await mutateAsync({ storeId, isOnline: true });
    } catch (error) {
      setIsToggleOn(false);
      toggleRef.current = false;
      throw error;
    }
  }, [mutateAsync, storeId]);

  const disableToggle = useCallback(async () => {
    if (!storeId) {
      throw new Error('Store profile is not ready.');
    }

    setIsToggleOn(false);
    toggleRef.current = false;

    try {
      await mutateAsync({ storeId, isOnline: false });
    } catch (error) {
      setIsToggleOn(true);
      toggleRef.current = true;
      throw error;
    }
  }, [mutateAsync, storeId]);

  const contextValue = useMemo<StorePresenceContextValue>(
    () => ({
      isToggleOn,
      isOnline: Boolean(store?.is_online),
      isUpdating: isPending,
      enableToggle,
      disableToggle
    }),
    [enableToggle, disableToggle, isToggleOn, store?.is_online, isPending]
  );

  return <StorePresenceContext.Provider value={contextValue}>{children}</StorePresenceContext.Provider>;
}

export function useStorePresence() {
  const context = useContext(StorePresenceContext);
  if (!context) {
    throw new Error('useStorePresence must be used within a StorePresenceProvider');
  }
  return context;
}
