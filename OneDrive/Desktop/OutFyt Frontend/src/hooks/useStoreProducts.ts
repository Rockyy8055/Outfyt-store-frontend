import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../services/supabase';

export type StoreProduct = {
  id: string;
  name?: string;
  product_name?: string;
  price?: number;
  offer?: string | null;
  images?: string[] | null;
  image_url?: string | null;
  category?: string | null;
  stock_count?: number | null;
  status?: string | null;
  thumbnail_url?: string | null;
  thumbnail?: string | null;
  primary_image?: string | null;
  primaryImage?: string | null;
  resolvedImage?: string;
  resolvedStatus?: string | null;
  [key: string]: any;
};

export type StoreProductsState = {
  products: StoreProduct[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  refresh: () => Promise<void>;
};

const formatErrorMessage = (error: unknown) => {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: string }).message);
  }
  return 'Unable to load products right now. Please try again.';
};

const resolveImageUrl = (product: StoreProduct): string | undefined => {
  const candidates = [
    product.image_url,
    product.images?.[0],
    product.thumbnail_url,
    product.thumbnail,
    product.primary_image,
    product.primaryImage,
  ];
  return candidates.find((item) => typeof item === 'string' && item.trim().length > 0) ?? undefined;
};

const resolveStatus = (product: StoreProduct): string | null => {
  const raw = product.status;
  if (!raw) return null;
  const normalized = String(raw).toLowerCase();
  if (['active', 'enabled', 'published'].includes(normalized)) return 'ACTIVE';
  if (['inactive', 'disabled', 'unpublished'].includes(normalized)) return 'INACTIVE';
  return raw;
};

export const useStoreProducts = (
  storeId?: string,
  options: { pageSize?: number } = {}
): StoreProductsState => {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storeIdColumn, setStoreIdColumn] = useState<string | null>(null);

  const pageSize = options.pageSize ?? 40;

  const fetchProducts = useCallback(
    async (asRefresh = false) => {
      if (!storeId) {
        setProducts([]);
        return;
      }

      if (asRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const candidateColumns = storeIdColumn
          ? [storeIdColumn]
          : ['store_id', 'storeId', 'storeID', 'owner_id', 'store_owner_id'];

        let fetched: StoreProduct[] | null = null;
        let resolvedColumn = storeIdColumn;
        let lastError: Error | null = null;

        for (const column of candidateColumns) {
          try {
            const productsTable = supabase.from('products') as any;
            const { data, error: fetchError } = await productsTable
              .select('*')
              .eq(column, storeId)
              .limit(pageSize);

            if (fetchError) {
              // If column does not exist, try next candidate
              const message = String(fetchError.message || '').toLowerCase();
              if (message.includes('column') && message.includes('does not exist')) {
                lastError = fetchError as Error;
                continue;
              }

              throw fetchError;
            }

            if (Array.isArray(data)) {
              fetched = data as StoreProduct[];
              resolvedColumn = column;
              break;
            }

            fetched = [];
            resolvedColumn = column;
            break;
          } catch (candidateError: any) {
            const message = String(candidateError?.message || '').toLowerCase();
            if (message.includes('column') && message.includes('does not exist')) {
              lastError = candidateError as Error;
              continue;
            }
            throw candidateError;
          }
        }

        if (resolvedColumn && resolvedColumn !== storeIdColumn) {
          setStoreIdColumn(resolvedColumn);
        }

        if (!fetched) {
          if (lastError) {
            throw lastError;
          }
          fetched = [];
        }

        const normalized = fetched
          .map((product) => {
            const status = resolveStatus(product);
            return {
              ...product,
              resolvedStatus: status,
              resolvedImage: resolveImageUrl(product),
            } as StoreProduct;
          })
          .filter((product) => {
            if (!product.resolvedStatus) return true;
            return product.resolvedStatus === 'ACTIVE';
          });

        setProducts(normalized);
      } catch (err) {
        console.error('useStoreProducts.fetchProducts', err);
        setError(formatErrorMessage(err));
        setProducts([]);
      } finally {
        if (asRefresh) {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    },
    [storeId, pageSize]
  );

  const refetch = useCallback(async () => {
    await fetchProducts(false);
  }, [fetchProducts]);

  const refresh = useCallback(async () => {
    await fetchProducts(true);
  }, [fetchProducts]);

  useEffect(() => {
    fetchProducts(false);
  }, [fetchProducts]);

  return useMemo(
    () => ({
      products,
      loading,
      refreshing,
      error,
      refetch,
      refresh,
    }),
    [products, loading, refreshing, error, refetch, refresh]
  );
};
