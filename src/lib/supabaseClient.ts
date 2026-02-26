import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ecashfmhzwaixswcvlua.supabase.co';
const SUPABASE_ANON_KEY =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjYXNoZm1oendhaXhzd2N2bHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0MjM4NDQsImV4cCI6MjA4Njk5OTg0NH0.DNWu50sfTqL2jMzXjuuHaZ8scLE8a-08hQqfi4xHbMM';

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
