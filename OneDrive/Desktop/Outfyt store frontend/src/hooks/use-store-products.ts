import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchProducts, toggleProductStatus, deleteProduct, upsertProduct, UpsertProductPayload } from '../services/product-service';
import type { Product, ProductStatus } from '../types';

export function useStoreProducts(storeId?: string) {
  return useQuery<Product[]>({
    queryKey: ['store-products', storeId],
    enabled: Boolean(storeId),
    queryFn: async () => {
      if (!storeId) return [];
      return fetchProducts(storeId);
    }
  });
}

export function useProductMutations(storeId?: string) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    if (storeId) {
      queryClient.invalidateQueries({ queryKey: ['store-products', storeId] });
    }
  };

  const toggleStatus = useMutation({
    mutationFn: ({ productId, status }: { productId: string; status: ProductStatus }) =>
      toggleProductStatus(productId, status),
    onSuccess: invalidate
  });

  const remove = useMutation({
    mutationFn: (productId: string) => deleteProduct(productId),
    onSuccess: invalidate
  });

  const upsert = useMutation({
    mutationFn: (payload: UpsertProductPayload) => upsertProduct(payload),
    onSuccess: invalidate
  });

  return {
    toggleStatus,
    remove,
    upsert
  };
}
