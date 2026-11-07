/**
 * ============================================================================
 * CAMPUS LOST & FOUND MATCHING ENGINE - CONFIGURATION
 * Phase 3: Supabase Credentials & Client Initialization
 * ============================================================================
 *
 * HOW TO CONNECT YOUR REAL SUPABASE DATABASE:
 * 1. Log in to https://supabase.com and create a free project.
 * 2. In the Supabase dashboard, go to: Project Settings (gear icon) -> API.
 * 3. Copy your "Project URL" and paste it into SUPABASE_URL below.
 * 4. Copy your "anon public" API Key and paste it into SUPABASE_ANON_KEY below.
 * 5. Run the SQL script from `supabase_schema.sql` in the Supabase SQL Editor.
 *
 * NOTE: If credentials remain as placeholders, this app automatically runs in
 * "Local Sandbox / Mock Mode" so you can test all features offline without crashing!
 */

const SUPABASE_CONFIG = {
    // Project URL (SDK expects root URL without /rest/v1)
    SUPABASE_URL: "https://ywmpasdwqyxnlmajedla.supabase.co",

    // Supabase Anon/Public API Key
    SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl3bXBhc2R3cXl4bmxtYWplZGxhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQwNTI2NjEsImV4cCI6MjEwOTYyODY2MX0.AJOWsbGA-BwHdgCmBN0T8fEAMdz6dDYkIxiFU8pRHTg"
};

/**
 * Checks whether valid Supabase credentials have been configured by the developer.
 * @returns {boolean} True if real credentials are provided.
 */
function isSupabaseConfigured() {
    return (
        typeof SUPABASE_CONFIG.SUPABASE_URL === "string" &&
        SUPABASE_CONFIG.SUPABASE_URL.trim() !== "" &&
        SUPABASE_CONFIG.SUPABASE_URL !== "YOUR_SUPABASE_PROJECT_URL" &&
        SUPABASE_CONFIG.SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY" &&
        SUPABASE_CONFIG.SUPABASE_URL.startsWith("https://")
    );
}

// Global Supabase Client Instance (available across all script files)
let supabaseClient = null;

// Initialize Supabase if the library CDN is loaded and credentials are valid
if (typeof supabase !== "undefined" && isSupabaseConfigured()) {
    try {
        supabaseClient = supabase.createClient(
            SUPABASE_CONFIG.SUPABASE_URL,
            SUPABASE_CONFIG.SUPABASE_ANON_KEY
        );
        console.log("✅ Supabase Client initialized successfully.");
    } catch (err) {
        console.error("❌ Failed to initialize Supabase client:", err);
    }
} else {
    console.warn(
        "⚠️ Supabase is not configured yet. Running in Local Offline Mode with seed items.\n" +
        "To connect your live PostgreSQL database, update `SUPABASE_CONFIG` in `js/config.js`."
    );
}

// Attach configuration and client to window for global access
window.SUPABASE_CONFIG = SUPABASE_CONFIG;
window.isSupabaseConfigured = isSupabaseConfigured;
window.supabaseClient = supabaseClient;

