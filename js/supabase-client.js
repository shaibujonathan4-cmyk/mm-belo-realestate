// Supabase connection setup
const SUPABASE_URL = "https://phfnpfkcxikljlnfivkz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_F_4Eet2pdHOkb1B2E45ePg_QWahjQma";

// Load Supabase client from CDN in your HTML files:
// <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);