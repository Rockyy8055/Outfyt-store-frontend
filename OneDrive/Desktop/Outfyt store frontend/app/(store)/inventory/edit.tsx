import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as ImagePicker from 'expo-image-picker';

import { useAuth } from '../../../src/providers/auth-provider';
import { useStoreProfile } from '../../../src/hooks/use-store-profile';
import { useStoreProducts, useProductMutations } from '../../../src/hooks/use-store-products';
import { STORE_CATEGORIES } from '../../../src/constants/store';
import type { Product } from '../../../src/types';

const productSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  price: z.preprocess((val) => Number(val ?? 0), z.number().min(0, 'Price must be positive')),
  offer_percentage: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().min(0, 'Offer must be positive').max(100, 'Offer cannot exceed 100%').nullable()
  ),
  stock_count: z.preprocess((val) => Number(val ?? 0), z.number().min(0, 'Stock must be positive')),
  category: z.enum(['MEN', 'WOMEN', 'KIDS', 'ALL']).nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE'])
});

type ProductForm = z.infer<typeof productSchema>;

type ExistingProduct = Product | undefined;

export default function EditProductScreen() {
  const router = useRouter();
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const { user } = useAuth();

  const { data: store } = useStoreProfile({ enabled: Boolean(user), refetchOnMount: true });
  const { data: products, isLoading: loadingProducts } = useStoreProducts(store?.id);
  const { upsert } = useProductMutations(store?.id);

  const existingProduct = useMemo<ExistingProduct>(
    () => products?.find((product) => product.id === productId),
    [products, productId]
  );

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      price: 0,
      offer_percentage: null,
      stock_count: 0,
      category: 'ALL',
      status: 'ACTIVE'
    }
  });

  const [images, setImages] = useState<string[]>(existingProduct?.images ?? []);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existingProduct) {
      reset({
        name: existingProduct.name,
        price: existingProduct.price,
        offer_percentage: existingProduct.offer_percentage,
        stock_count: existingProduct.stock_count,
        category: existingProduct.category ?? 'ALL',
        status: existingProduct.status
      });
      setImages(existingProduct.images ?? []);
    }
  }, [existingProduct, reset]);

  const pickImages = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo library access to upload product images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7
    });

    if (!result.canceled) {
      const newUris = result.assets.map((asset) => asset.uri).slice(0, 4);
      setImages((prev) => [...prev, ...newUris].slice(0, 4));
    }
  };

  const removeImage = (uri: string) => {
    setImages((prev) => prev.filter((image) => image !== uri));
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!store?.id) {
      Alert.alert('Unable to save', 'Store details are missing. Try logging in again.');
      return;
    }

    if (images.length === 0) {
      Alert.alert('Images required', 'Add at least one image to showcase the product.');
      return;
    }

    try {
      setSaving(true);
      await upsert.mutateAsync({
        id: existingProduct?.id,
        store_id: store.id,
        name: values.name.trim(),
        category: values.category,
        price: values.price,
        offer_percentage: values.offer_percentage,
        stock_count: values.stock_count,
        status: values.status,
        imageUris: images
      });
      Alert.alert('Saved', `Product ${existingProduct ? 'updated' : 'created'} successfully.`);
      router.back();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  });

  if (loadingProducts && !existingProduct) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: 'padding', android: undefined })}
      style={styles.wrapper}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.heading}>{existingProduct ? 'Edit product' : 'Add new product'}</Text>
        <Text style={styles.subheading}>
          Upload images, pricing, and inventory details to keep your catalogue up to date.
        </Text>

        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <View style={styles.field}>
              <Text style={styles.label}>Product name</Text>
              <TextInput
                style={[styles.input, errors.name && styles.inputError]}
                placeholder="Velvet bomber jacket"
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                value={field.value}
              />
              {errors.name ? <Text style={styles.error}>{errors.name.message}</Text> : null}
            </View>
          )}
        />

        <View style={styles.row}>
          <Controller
            control={control}
            name="price"
            render={({ field }) => (
              <View style={[styles.field, styles.rowField]}>
                <Text style={styles.label}>Price (₹)</Text>
                <TextInput
                  style={[styles.input, errors.price && styles.inputError]}
                  keyboardType="numeric"
                  placeholder="2999"
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  value={String(field.value)}
                />
                {errors.price ? <Text style={styles.error}>{errors.price.message}</Text> : null}
              </View>
            )}
          />

          <Controller
            control={control}
            name="offer_percentage"
            render={({ field }) => (
              <View style={[styles.field, styles.rowField]}>
                <Text style={styles.label}>Offer (%)</Text>
                <TextInput
                  style={[styles.input, errors.offer_percentage && styles.inputError]}
                  keyboardType="numeric"
                  placeholder="10"
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  value={field.value !== null ? String(field.value) : ''}
                />
                {errors.offer_percentage ? <Text style={styles.error}>{errors.offer_percentage.message}</Text> : null}
              </View>
            )}
          />
        </View>

        <View style={styles.row}>
          <Controller
            control={control}
            name="stock_count"
            render={({ field }) => (
              <View style={[styles.field, styles.rowField]}>
                <Text style={styles.label}>Stock count</Text>
                <TextInput
                  style={[styles.input, errors.stock_count && styles.inputError]}
                  keyboardType="numeric"
                  placeholder="20"
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  value={String(field.value)}
                />
                {errors.stock_count ? <Text style={styles.error}>{errors.stock_count.message}</Text> : null}
              </View>
            )}
          />

          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <View style={[styles.field, styles.rowField]}>
                <Text style={styles.label}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                  {STORE_CATEGORIES.map((category) => {
                    const isActive = field.value === category.value;
                    return (
                      <TouchableOpacity
                        key={category.value}
                        style={[styles.chip, isActive && styles.chipActive]}
                        onPress={() => field.onChange(category.value)}
                      >
                        <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{category.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          />
        </View>

        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <View style={styles.field}>
              <Text style={styles.label}>Status</Text>
              <View style={styles.segmentedControl}>
                {['ACTIVE', 'INACTIVE'].map((status) => {
                  const isActive = field.value === status;
                  return (
                    <TouchableOpacity
                      key={status}
                      style={[styles.segment, isActive && styles.segmentActive]}
                      onPress={() => field.onChange(status)}
                    >
                      <Text style={[styles.segmentLabel, isActive && styles.segmentLabelActive]}>
                        {status === 'ACTIVE' ? 'Active' : 'Inactive'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
        />

        <View style={styles.field}>
          <Text style={styles.label}>Images</Text>
          <ScrollView horizontal contentContainerStyle={styles.imagesRow} showsHorizontalScrollIndicator={false}>
            {images.map((uri) => (
              <TouchableOpacity key={uri} style={styles.imagePreview} onPress={() => removeImage(uri)}>
                <ImagePickerPreview uri={uri} />
                <Text style={styles.imageRemove}>Remove</Text>
              </TouchableOpacity>
            ))}
            {images.length < 4 ? (
              <TouchableOpacity style={styles.imageAdd} onPress={pickImages}>
                <Text style={styles.imageAddText}>Add image</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={saving ? undefined : onSubmit}
        >
          {saving ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.saveButtonText}>Save product</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type ImagePickerPreviewProps = {
  uri: string;
};

function ImagePickerPreview({ uri }: ImagePickerPreviewProps) {
  return <Image source={{ uri }} style={styles.previewImage} />;
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  container: {
    padding: 24
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1f36'
  },
  subheading: {
    marginTop: 8,
    fontSize: 14,
    color: '#4c5c77'
  },
  field: {
    marginTop: 20
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1f36',
    marginBottom: 8
  },
  input: {
    borderWidth: 1,
    borderColor: '#d6deeb',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#ffffff'
  },
  inputError: {
    borderColor: '#f87171'
  },
  error: {
    marginTop: 6,
    color: '#b91c1c',
    fontSize: 13
  },
  row: {
    flexDirection: 'row',
    gap: 16
  },
  rowField: {
    flex: 1
  },
  chipScroll: {
    gap: 10
  },
  chip: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#f8fafc'
  },
  chipActive: {
    backgroundColor: '#1a73e8',
    borderColor: '#1a73e8'
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569'
  },
  chipLabelActive: {
    color: '#ffffff'
  },
  segmentedControl: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#d6deeb',
    borderRadius: 12,
    overflow: 'hidden'
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center'
  },
  segmentActive: {
    backgroundColor: '#1a73e8'
  },
  segmentLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b'
  },
  segmentLabelActive: {
    color: '#ffffff'
  },
  imagesRow: {
    gap: 12
  },
  imagePreview: {
    alignItems: 'center'
  },
  previewImage: {
    width: 90,
    height: 90,
    borderRadius: 12,
    backgroundColor: '#e2e8f0'
  },
  imageRemove: {
    marginTop: 6,
    fontSize: 12,
    color: '#b91c1c'
  },
  imageAdd: {
    width: 90,
    height: 90,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d6deeb',
    alignItems: 'center',
    justifyContent: 'center'
  },
  imageAddText: {
    fontSize: 13,
    color: '#1a73e8',
    textAlign: 'center'
  },
  saveButton: {
    marginTop: 28,
    backgroundColor: '#1a73e8',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center'
  },
  saveButtonDisabled: {
    opacity: 0.7
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700'
  },
  cancelButton: {
    marginTop: 16,
    alignItems: 'center'
  },
  cancelButtonText: {
    color: '#64748b',
    fontSize: 15,
    fontWeight: '600'
  },
  bottomSpacer: {
    height: 80
  }
});
