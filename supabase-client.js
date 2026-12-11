(() => {
  const ready = () => window.supabase &&
    window.POCKETLAB_SUPABASE_URL &&
    !window.POCKETLAB_SUPABASE_URL.includes("TON-PROJET") &&
    window.POCKETLAB_SUPABASE_ANON_KEY &&
    !window.POCKETLAB_SUPABASE_ANON_KEY.includes("TA_CLE");
  window.pocketDbConfigured = ready;
  window.pocketDb = () => ready()
    ? window.supabase.createClient(window.POCKETLAB_SUPABASE_URL, window.POCKETLAB_SUPABASE_ANON_KEY)
    : null;
})();