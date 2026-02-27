import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/** Read one key from app_data */
export async function dbGet<T>(key: string): Promise<T | null> {
    const { data, error } = await supabase
        .from('app_data')
        .select('value')
        .eq('key', key)
        .maybeSingle();
    if (error) { console.error(`dbGet(${key})`, error); return null; }
    return data?.value as T ?? null;
}

/** Upsert one key into app_data */
export async function dbSet<T>(key: string, value: T): Promise<void> {
    const { error } = await supabase
        .from('app_data')
        .upsert({ key, value: value as never }, { onConflict: 'key' });
    if (error) console.error(`dbSet(${key})`, error);
}
