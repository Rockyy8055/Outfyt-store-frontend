import { readAsStringAsync } from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';

import { supabase } from '../lib/supabase';
import { env } from '../lib/env';
import type { Product, ProductStatus, StoreCategory } from '../types';

const PRODUCT_IMAGE_BUCKET = env.productImageBucket;

export interface UpsertProductPayload {
  id?: string;
  store_id: string;
  name: string;
  category: StoreCategory | null;
  price: number;
  offer_percentage?: number | null;
  stock_count: number;
  status: ProductStatus;
  imageUris: string[];
}

export async function fetchProducts(storeId: string): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('store_id', storeId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data as Product[]) ?? [];
}

async function uploadImage(basePath: string, uri: string): Promise<string> {
  const file = await readAsStringAsync(uri, { encoding: 'base64' });
  const fileExt = uri.split('.').pop()?.toLowerCase() ?? 'jpg';
  const normalizedBasePath = basePath.replace(/\\/g, '/');
  const fileName = `${normalizedBasePath}/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(fileName, decode(file), {
      contentType: `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}`,
      upsert: true
    });

  if (error) {
    throw error;
  }

  const { data: publicUrl } = supabase.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(fileName);
  return publicUrl.publicUrl;
}

export async function upsertProduct(payload: UpsertProductPayload): Promise<Product> {
  const { id, imageUris, ...rest } = payload;

  const uploadedImages: string[] = [];
  for (const uri of imageUris) {
    if (uri.startsWith('http')) {
      uploadedImages.push(uri);
    } else {
      const path = await uploadImage(rest.store_id, uri);
      uploadedImages.push(path);
    }
  }

  const { data, error } = await supabase
    .from('products')
    .upsert({
      id,
      ...rest,
      images: uploadedImages,
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Product;
}

export async function deleteProduct(productId: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', productId);

  if (error) {
    throw error;
  }
}

export async function toggleProductStatus(productId: string, nextStatus: ProductStatus): Promise<void> {
  const { error } = await supabase
    .from('products')
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq('id', productId);

  if (error) {
    throw error;
  }
}
