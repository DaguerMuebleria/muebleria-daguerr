// Configuración pública del sitio. Es la ÚNICA parte del frontend con credenciales.
// La anon key es pública por diseño: la seguridad real está en las políticas RLS (backend/supabase/schema.sql).
// NUNCA pongas aquí la service_role key.
const APP_CONFIG = {
  SUPABASE_URL: 'https://sbuwwydygabgweegvzoi.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNidXd3eWR5Z2FiZ3dlZWd2em9pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3ODgxOTksImV4cCI6MjEwMTM2NDE5OX0.D3iSUhyNx4CpB5xTqsfn4R5CFvyghpfzVvi_CxdnXPI',
  BUCKET: 'fotos-productos',
  WHATSAPP: '528666504200'
};
