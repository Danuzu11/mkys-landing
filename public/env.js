/* Configuración en runtime.
   En el contenedor este archivo lo genera docker/40-mkys-env.sh con las
   variables del entorno (Dokploy); fuera de él queda vacío.
   No guardar secretos acá: los valores llegan del entorno. */
window.__MKYS = { supabaseUrl: '', supabaseAnonKey: '' };
