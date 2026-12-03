/* Cliente Supabase con la configuración que llega en /env.js en tiempo de
   ejecución (nunca en el bundle): en el contenedor la escribe
   docker/40-mkys-env.sh desde las variables de Dokploy, en local
   scripts/env.mjs desde .env.

   La clave anon es publicable por diseño: viaja en el navegador y sólo
   sirve para lo que las RLS permiten (crear facturas y subir capturas).
   La service role jamás sale de las Edge Functions. */
import type { SupabaseClient } from '@supabase/supabase-js';

interface ConfigRuntime {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

declare global {
  interface Window {
    __MKYS?: ConfigRuntime;
  }
}

let cache: SupabaseClient | null | undefined;

/** Cliente para el navegador, o `null` si la página no trae configuración.
    supabase-js se importa de forma diferida para no cargarlo en el primer pintado. */
export async function supabase(): Promise<SupabaseClient | null> {
  if (cache !== undefined) return cache;

  const cfg = typeof window !== 'undefined' ? window.__MKYS : undefined;
  if (!cfg?.supabaseUrl || !cfg?.supabaseAnonKey) {
    cache = null;
    return null;
  }

  const { createClient } = await import('@supabase/supabase-js');
  cache = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cache;
}

/** Sólo para pruebas: olvida el cliente en cache. */
export function reiniciarSupabase(): void {
  cache = undefined;
}
