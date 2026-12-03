import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserProfile, UserRole } from '../lib/database.types';

export interface SignUpPayload {
  email: string;
  password: string;
  fullName: string;
  preferredLanguage: 'en' | 'hi' | 'pa';
  state: string;
  district: string;
  blockTehsil?: string;
  role: 'farmer' | 'buyer';
  majorCrops?: string[];
}

export const DEMO_PROFILE: UserProfile = {
  id: 'demo-farmer-001',
  full_name: 'Gurpreet Singh (Demo)',
  preferred_language: 'pa',
  state: 'Punjab',
  district: 'Ludhiana',
  block_tehsil: 'Jagraon',
  roles: ['farmer', 'buyer'],
  major_crops: ['Wheat', 'Paddy', 'Mustard'],
  is_demo: true,
};

export async function getCurrentSessionUser() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, preferred_language, state, district, block_tehsil, roles, avatar_url, major_crops, is_demo, created_at')
    .eq('id', userId)
    .single();
  if (error || !data) return null;
  return data as UserProfile;
}

export async function signUpWithEmail(payload: SignUpPayload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  const { data, error } = await supabase.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: {
      data: {
        full_name: payload.fullName,
        preferred_language: payload.preferredLanguage,
        state: payload.state,
        district: payload.district,
        role: payload.role,
      },
    },
  });

  if (error) throw error;

  if (data.user) {
    const safeRoles: UserRole[] = payload.role === 'buyer' ? ['buyer'] : ['farmer'];
    await supabase.from('profiles').upsert({
      id: data.user.id,
      full_name: payload.fullName,
      preferred_language: payload.preferredLanguage,
      state: payload.state,
      district: payload.district,
      block_tehsil: payload.blockTehsil || null,
      roles: safeRoles,
      major_crops: payload.majorCrops ?? [],
      is_demo: false,
    });
  }

  return data;
}

export async function signInWithEmail(email: string, password: string) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function sendPasswordReset(email: string) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth`,
  });
  if (error) throw error;
}

export async function signOutUser() {
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.auth.signOut();
}

export async function updateOwnProfile(
  userId: string,
  updates: Partial<Pick<UserProfile, 'full_name' | 'preferred_language' | 'state' | 'district' | 'block_tehsil' | 'major_crops' | 'avatar_url'>> & {
    roles?: Array<'farmer' | 'buyer'>;
  }
) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  // Enforce client-side guard too: never allow admin/moderator self-assignment
  const sanitized = { ...updates };
  if (sanitized.roles) {
    sanitized.roles = sanitized.roles.filter((r) => r === 'farmer' || r === 'buyer');
    if (sanitized.roles.length === 0) sanitized.roles = ['farmer'];
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(sanitized)
    .eq('id', userId)
    .select('id, full_name, preferred_language, state, district, block_tehsil, roles, avatar_url, major_crops, is_demo, created_at')
    .single();
  if (error) throw error;
  return data as UserProfile;
}
