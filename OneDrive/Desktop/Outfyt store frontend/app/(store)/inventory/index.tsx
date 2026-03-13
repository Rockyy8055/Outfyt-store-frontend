import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  ListRenderItem,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Modal
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../../../src/providers/auth-provider';
import { useStoreProfile } from '../../../src/hooks/use-store-profile';
import { useStoreProducts, useProductMutations } from '../../../src/hooks/use-store-products';
import { formatCurrency } from '../../../src/utils/format';
import type { Product } from '../../../src/types';
import { STORE_CATEGORIES } from '../../../src/constants/store';
import { env } from '../../../src/lib/env';
import { supabase } from '../../../src/lib/supabase';

const HTTP_SCHEME = /^https?:\/\//i;

function resolveProductImageUri(imageUri?: string | null) {
  if (!imageUri) {
    return undefined;
  }

  if (HTTP_SCHEME.test(imageUri)) {
    return imageUri;
  }

  const { data } = supabase.storage.from(env.productImageBucket).getPublicUrl(imageUri);
  return data?.publicUrl;
}

export default function InventoryScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    data: store,
    isLoading: loadingStore
  } = useStoreProfile({ enabled: Boolean(user), refetchOnMount: true });

  const {
    data: products,
    isLoading,
    isRefetching,
    refetch
  } = useStoreProducts(store?.id);

  const { toggleStatus, remove } = useProductMutations(store?.id);

  const [selectedCategory, setSelectedCategory] = useState<(typeof STORE_CATEGORIES)[number]['value'] | 'ALL'>('ALL');

  const filteredProducts = useMemo<Product[]>(() => {
    if (!products) return [];
    if (selectedCategory === 'ALL') return products;
    return products.filter((product) => product.category === selectedCategory);
  }, [products, selectedCategory]);

  const handleToggleStatus = (product: Product) => {
    const nextStatus = product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    toggleStatus.mutate({ productId: product.id, status: nextStatus });
  };

  const handleDelete = (product: Product) => {
    Alert.alert('Delete product', `Are you sure you want to remove ${product.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => remove.mutate(product.id)
      }
    ]);
  };

  const [fabOpen, setFabOpen] = useState(false);

  const handleEdit = (product?: Product) => {
    if (!store?.id) return;
    setFabOpen(false);
    router.push({ pathname: '/(store)/inventory/edit', params: product ? { productId: product.id } : {} });
  };

  const openBulkUpload = () => {
    setFabOpen(false);
    router.push('/(store)/inventory/bulk-upload');
  };

  const isLoadingState = loadingStore || isLoading;
  const actionLoading = toggleStatus.isPending || remove.isPending;

  const renderProduct: ListRenderItem<Product> = ({ item }: { item: Product }) => (
    <ProductCard
      product={item}
      onToggleStatus={() => handleToggleStatus(item)}
      onEdit={() => handleEdit(item)}
      onDelete={() => handleDelete(item)}
      loading={actionLoading}
    />
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.wrapper}>
        <View style={styles.chipRow}>
          <TouchableOpacity
            style={[styles.chip, selectedCategory === 'ALL' && styles.chipActive]}
            onPress={() => setSelectedCategory('ALL')}
          >
            <Text style={[styles.chipLabel, selectedCategory === 'ALL' && styles.chipLabelActive]}>All</Text>
          </TouchableOpacity>
          {STORE_CATEGORIES.map((category) => {
            const active = selectedCategory === category.value;
            return (
              <TouchableOpacity
                key={category.value}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedCategory(category.value)}
              >
                <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{category.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isLoadingState ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" />
          </View>
        ) : filteredProducts.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No products yet</Text>
            <Text style={styles.emptySubtitle}>Add your first product to start selling on Outfyt.</Text>
          </View>
        ) : (
          <FlatList<Product>
            data={filteredProducts}
            keyExtractor={(item) => item.id}
            renderItem={renderProduct}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
          />
        )}

        <TouchableOpacity style={styles.fab} onPress={() => setFabOpen(true)}>
          <Text style={styles.fabIcon}>＋</Text>
        </TouchableOpacity>

        <Modal visible={fabOpen} transparent animationType="fade" onRequestClose={() => setFabOpen(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Add products</Text>
              <Text style={styles.modalSubtitle}>Choose how you want to bring new items into your store.</Text>

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalButtonPrimary} onPress={() => handleEdit()}>
                  <Text style={styles.modalButtonPrimaryTitle}>Add single product</Text>
                  <Text style={styles.modalButtonPrimarySubtitle}>Manual entry with images, pricing, and stock.</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.modalButton} onPress={openBulkUpload}>
                  <Text style={styles.modalButtonTitle}>Bulk upload</Text>
                  <Text style={styles.modalButtonSubtitle}>Import from Excel template with image ZIP.</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.modalClose} onPress={() => setFabOpen(false)}>
                <Text style={styles.modalCloseText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

type ProductCardProps = {
  product: Product;
  loading: boolean;
  onToggleStatus: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

function ProductCard({ product, loading, onToggleStatus, onEdit, onDelete }: ProductCardProps) {
  const previewImage = useMemo(() => resolveProductImageUri(product.images?.[0]), [product.images]);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.productName}>{product.name}</Text>
        <TouchableOpacity
          style={[styles.statusPill, product.status === 'ACTIVE' ? styles.statusActive : styles.statusInactive]}
          onPress={onToggleStatus}
          disabled={loading}
        >
          <Text style={styles.statusLabel}>{product.status === 'ACTIVE' ? 'Active' : 'Inactive'}</Text>
        </TouchableOpacity>
      </View>

      {previewImage ? (
        <Image source={{ uri: previewImage }} style={styles.productImage} />
      ) : (
        <View style={[styles.productImage, styles.productImagePlaceholder]}>
          <Text style={styles.productImagePlaceholderText}>No image</Text>
        </View>
      )}

      <Text style={styles.price}>{formatCurrency(product.price)}</Text>
      <Text style={styles.meta}>
        Stock: {product.stock_count}{' '}
        {product.offer_percentage ? `· Offer ${product.offer_percentage}%` : ''}
      </Text>
      <Text style={styles.meta}>Category: {product.category ? product.category : 'Not set'}</Text>

      <View style={styles.cardActions}>
        <TouchableOpacity style={[styles.cardButton, styles.cardButtonSecondary]} onPress={onEdit}>
          <Text style={styles.cardButtonSecondaryText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.cardButton, styles.cardButtonDanger]}
          onPress={onDelete}
          disabled={loading}
        >
          <Text style={styles.cardButtonDangerText}>{loading ? 'Please wait…' : 'Delete'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  wrapper: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10
  },
  chip: {
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc'
  },
  chipActive: {
    backgroundColor: '#1a73e8',
    borderColor: '#1a73e8'
  },
  chipLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569'
  },
  chipLabelActive: {
    color: '#ffffff'
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1f36'
  },
  emptySubtitle: {
    marginTop: 8,
    fontSize: 15,
    textAlign: 'center',
    color: '#4c5c77'
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
    gap: 16
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8f9fb',
    padding: 18
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  productName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1f36',
    flex: 1,
    marginRight: 12
  },
  statusPill: {
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 14
  },
  statusActive: {
    backgroundColor: '#DCF9EC'
  },
  statusInactive: {
    backgroundColor: '#FFE4E6'
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b'
  },
  productImage: {
    marginTop: 14,
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: '#e2e8f0'
  },
  productImagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center'
  },
  productImagePlaceholderText: {
    color: '#64748b'
  },
  price: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1f36'
  },
  meta: {
    marginTop: 4,
    fontSize: 14,
    color: '#475569'
  },
  cardActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18
  },
  cardButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center'
  },
  cardButtonSecondary: {
    backgroundColor: '#e2e8f0'
  },
  cardButtonSecondaryText: {
    color: '#1e293b',
    fontSize: 14,
    fontWeight: '600'
  },
  cardButtonDanger: {
    backgroundColor: '#fee2e2'
  },
  cardButtonDangerText: {
    color: '#b91c1c',
    fontSize: 14,
    fontWeight: '600'
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1a73e8',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1a1f36',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8
  },
  fabIcon: {
    color: '#ffffff',
    fontSize: 30,
    marginTop: -4
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'flex-end'
  },
  modalCard: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: 16
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a'
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#475569'
  },
  modalActions: {
    gap: 12
  },
  modalButtonPrimary: {
    backgroundColor: '#1a73e8',
    borderRadius: 16,
    padding: 16
  },
  modalButtonPrimaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff'
  },
  modalButtonPrimarySubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: '#e2e8f0'
  },
  modalButton: {
    borderWidth: 1,
    borderColor: '#dbe4f0',
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#f8fafc'
  },
  modalButtonTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a'
  },
  modalButtonSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: '#475569'
  },
  modalClose: {
    alignItems: 'center',
    marginTop: 8
  },
  modalCloseText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a73e8'
  }
});
