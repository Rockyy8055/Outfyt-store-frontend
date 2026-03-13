import type { PostgrestError } from '@supabase/supabase-js';

import { supabase } from './supabase';

type ProfileRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string | null;
  [key: string]: any;
};

const isUniqueViolation = (error: unknown) => {
  const pgError = error as PostgrestError | undefined;
  return pgError?.code === '23505';
};

export const getOrCreateUserProfile = async (userId: string): Promise<ProfileRow> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, avatar_url, created_at')
    .eq('id', userId)
    .maybeSingle<ProfileRow>();

  if (error) {
    throw error;
  }

  if (data) {
    return data;
  }

  try {
    const { data: inserted, error: insertError } = await supabase
      .from('profiles')
      .insert({ id: userId })
      .select('id, full_name, phone, avatar_url, created_at')
      .single<ProfileRow>();

    if (insertError) {
      throw insertError;
    }

    if (!inserted) {
      throw new Error('Profile insert succeeded but no data was returned.');
    }

    return inserted;
  } catch (insertErr) {
    if (!isUniqueViolation(insertErr)) {
      throw insertErr;
    }

    const { data: existing, error: refetchError } = await supabase
      .from('profiles')
      .select('id, full_name, phone, avatar_url, created_at')
      .eq('id', userId)
      .maybeSingle<ProfileRow>();

    if (refetchError) {
      throw refetchError;
    }

    if (!existing) {
      throw new Error('Profile could not be created or retrieved.');
    }

    return existing;
  }
};

export type { ProfileRow };
