// Datos de tu proyecto Supabase (Project Settings > API)
// La anon key es pública por diseño; la seguridad la dan las políticas RLS de schema.sql
const CONFIG = {
  SUPABASE_URL: 'https://rsadjawmuwwtdmqbfbhq.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJzYWRqYXdtdXd3dGRtcWJmYmhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MTg2OTksImV4cCI6MjExMTE5NDY5OX0.A39ozcsfgMWsqL_TzJsnppKHt9R96GEQ7BQrCin1i4k'
,
  // Suscripción mensual
  SUB_PRICE: 199, SUB_OLD_PRICE: 350, SUB_CURRENCY: 'MXN',   // SUB_OLD_PRICE se muestra tachado (precio anterior)
  STRIPE_LINK: 'https://buy.stripe.com/3cIeVf65ke8E7sU9C5aAw00',
  WHATSAPP: '525658042238'    // 5658042238 con lada de México (52)
};
