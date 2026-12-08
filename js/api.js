/**
 * ============================================================================
 * CAMPUS LOST & FOUND MATCHING ENGINE - API & DATA ACCESS LAYER
 * Phase 3: Supabase Queries with Async/Await, Error Handling & Fallback Store
 * ============================================================================
 */

// Initial seed records used when running in offline/local demonstration mode
const INITIAL_SEED_LOST = [
    {
        id: "d1a8e3f4-7b12-4c89-9a10-2e3f4a5b6c71",
        created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
        title: "Matte Blue Hydro Flask 32oz",
        category: "Bottles & Containers",
        location: "Central Library",
        description: "Has an NASA sticker and a minor dent at the bottom.",
        contact_info: "alex.student@campus.edu",
        status: "active",
        image_url: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80"
    },
    {
        id: "d1a8e3f4-7b12-4c89-9a10-2e3f4a5b6c72",
        created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
        title: "Dell Inspiron 15 Laptop",
        category: "Electronics",
        location: "Tech Block / Computer Labs",
        description: "Silver chassis, black neoprene sleeve, stickers of GitHub and React.",
        contact_info: "sam99@campus.edu",
        status: "active",
        image_url: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&q=80"
    },
    {
        id: "d1a8e3f4-7b12-4c89-9a10-2e3f4a5b6c73",
        created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
        title: "Black Leather Fossil Wallet",
        category: "Cards & ID",
        location: "Main Cafeteria / Canteen",
        description: "Contains student ID card for John Doe and Metro transit pass.",
        contact_info: "+91 98765 12345",
        status: "active",
        image_url: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=600&q=80"
    }
];

const INITIAL_SEED_FOUND = [
    {
        id: "f2b9e4a5-8c23-5d90-0b21-3f4a5b6c7d81",
        created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
        title: "Blue Stainless Water Bottle",
        category: "Bottles & Containers",
        location: "Central Library",
        description: "Navy blue insulated flask found near 2nd floor reading cubicle.",
        security_question: "What space agency sticker is on the flask?",
        finder_contact: "Central Library Help Desk",
        status: "active",
        image_url: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80"
    },
    {
        id: "f2b9e4a5-8c23-5d90-0b21-3f4a5b6c7d82",
        created_at: new Date(Date.now() - 3600000 * 18).toISOString(),
        title: "Dell Laptop with Charger",
        category: "Electronics",
        location: "Tech Block / Computer Labs",
        description: "Found under desk in Computer Lab 3.",
        security_question: "Describe the specific software stickers on the laptop lid.",
        finder_contact: "Tech Block Lab Assistant (Room 104)",
        status: "active",
        image_url: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&q=80"
    },
    {
        id: "f2b9e4a5-8c23-5d90-0b21-3f4a5b6c7d83",
        created_at: new Date(Date.now() - 3600000 * 30).toISOString(),
        title: "Men Wallet Leather",
        category: "Cards & ID",
        location: "Main Cafeteria / Canteen",
        description: "Dark brown/black folding wallet found on the lunch counter.",
        security_question: "What is the full name on the student ID card inside?",
        finder_contact: "Campus Security Main Gate Desk",
        status: "active",
        image_url: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=600&q=80"
    }
];

/**
 * Session Storage Helper for Offline / Fallback Mode
 * (Uses sessionStorage so fallback data clears automatically on shared campus PCs)
 */
const LocalStore = {
    get(key, fallback) {
        try {
            const raw = sessionStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch {
            return fallback;
        }
    },
    set(key, value) {
        try {
            sessionStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            console.error("Failed to persist to sessionStorage:", e);
        }
    }
};

/**
 * Public API Object exposing database operations
 */
const CampusAPI = {

    /**
     * Fetches all registered Lost Items ordered by creation time descending.
     * @returns {Promise<Array>} List of lost items
     */
    async fetchLostItems() {
        // Path A: Live Supabase Backend
        if (window.supabaseClient) {
            try {
                const { data, error } = await window.supabaseClient
                    .from("lost_items")
                    .select("id, created_at, title, category, location, description, contact_info, status, image_url")
                    .order("created_at", { ascending: false })
                    .limit(100);

                if (error) {
                    throw new Error(error.message);
                }
                return data || [];
            } catch (err) {
                console.error("Error fetching lost items from Supabase:", err.message);
                throw err;
            }
        }

        // Path B: Offline Mock Mode
        return LocalStore.get("campus_lost_items", INITIAL_SEED_LOST);
    },

    /**
     * Fetches all registered Found Items ordered by creation time descending.
     * @returns {Promise<Array>} List of found items
     */
    async fetchFoundItems() {
        // Path A: Live Supabase Backend
        if (window.supabaseClient) {
            try {
                const { data, error } = await window.supabaseClient
                    .from("found_items")
                    .select("id, created_at, title, category, location, description, security_question, finder_contact, status, image_url")
                    .order("created_at", { ascending: false })
                    .limit(100);

                if (error) {
                    throw new Error(error.message);
                }
                return data || [];
            } catch (err) {
                console.error("Error fetching found items from Supabase:", err.message);
                throw err;
            }
        }

        // Path B: Offline Mock Mode
        return LocalStore.get("campus_found_items", INITIAL_SEED_FOUND);
    },

    /**
     * Submits a new Lost Item report.
     * @param {Object} item - { title, category, location, description, contact_info }
     * @returns {Promise<Object>} The persisted record with ID and timestamp
     */
    async createLostItem(item) {
        // Path A: Live Supabase Backend
        if (window.supabaseClient) {
            try {
                const { data, error } = await window.supabaseClient
                    .from("lost_items")
                    .insert([
                        {
                            title: item.title.trim(),
                            category: item.category,
                            location: item.location,
                            description: item.description.trim(),
                            contact_info: item.contact_info.trim(),
                            status: "active",
                            image_url: item.image_url || null
                        }
                    ])
                    .select();

                if (error) {
                    throw new Error(error.message);
                }
                return data[0];
            } catch (err) {
                console.error("Error inserting lost item into Supabase:", err.message);
                throw err;
            }
        }

        // Path B: Offline Mock Mode
        const currentList = LocalStore.get("campus_lost_items", INITIAL_SEED_LOST);
        const newItem = {
            id: typeof crypto.randomUUID === "function" ? crypto.randomUUID() : "lost-" + Date.now(),
            created_at: new Date().toISOString(),
            title: item.title.trim(),
            category: item.category,
            location: item.location,
            description: item.description.trim(),
            contact_info: item.contact_info.trim(),
            status: "active",
            image_url: item.image_url || null
        };
        currentList.unshift(newItem);
        LocalStore.set("campus_lost_items", currentList);
        return newItem;
    },

    /**
     * Submits a new Found Item report.
     * @param {Object} item - { title, category, location, description, security_question, finder_contact, image_url }
     * @returns {Promise<Object>} The persisted record with ID and timestamp
     */
    async createFoundItem(item) {
        const baseRecord = {
            title: item.title.trim(),
            category: item.category,
            location: item.location,
            description: item.description.trim(),
            security_question: item.security_question.trim(),
            status: "active",
            image_url: item.image_url || null
        };
        const finderContact = item.finder_contact ? item.finder_contact.trim() : "Campus Security Desk";

        // Path A: Live Supabase Backend
        if (window.supabaseClient) {
            try {
                let { data, error } = await window.supabaseClient
                    .from("found_items")
                    .insert([{ ...baseRecord, finder_contact: finderContact }])
                    .select();

                // Graceful fallback if DB schema has not yet added finder_contact column
                if (error && /finder_contact/i.test(error.message)) {
                    console.warn("found_items.finder_contact column not found yet; retrying insert without it.");
                    const retry = await window.supabaseClient
                        .from("found_items")
                        .insert([baseRecord])
                        .select();
                    data = retry.data;
                    error = retry.error;
                }

                if (error) {
                    throw new Error(error.message);
                }
                return data[0];
            } catch (err) {
                console.error("Error inserting found item into Supabase:", err.message);
                throw err;
            }
        }

        // Path B: Offline Mock Mode
        const currentList = LocalStore.get("campus_found_items", INITIAL_SEED_FOUND);
        const newItem = {
            id: typeof crypto.randomUUID === "function" ? crypto.randomUUID() : "found-" + Date.now(),
            created_at: new Date().toISOString(),
            ...baseRecord,
            finder_contact: finderContact
        };
        currentList.unshift(newItem);
        LocalStore.set("campus_found_items", currentList);
        return newItem;
    },

    /**
     * Updates an item's status (e.g. from 'active' to 'resolved').
     * @param {string} table - 'lost_items' | 'found_items'
     * @param {string} id - Item UUID
     * @param {string} status - 'active' | 'resolved'
     * @returns {Promise<Object>} Updated item
     */
    async updateItemStatus(table, id, status = "resolved") {
        // Path A: Live Supabase Backend
        if (window.supabaseClient) {
            try {
                const { data, error } = await window.supabaseClient
                    .from(table)
                    .update({ status })
                    .eq("id", id)
                    .select();

                if (error) {
                    throw new Error(error.message);
                }
                return data[0];
            } catch (err) {
                console.error(`Error updating status on ${table}:`, err.message);
                throw err;
            }
        }

        // Path B: Offline Mock Mode
        const storageKey = table === "lost_items" ? "campus_lost_items" : "campus_found_items";
        const currentList = LocalStore.get(storageKey, table === "lost_items" ? INITIAL_SEED_LOST : INITIAL_SEED_FOUND);
        const targetItem = currentList.find((i) => i.id === id);
        if (targetItem) {
            targetItem.status = status;
            LocalStore.set(storageKey, currentList);
        }
        return targetItem;
    },

    /**
     * Returns offline fallback lost items from LocalStore or initial seeds.
     * @returns {Array}
     */
    getFallbackLostItems() {
        return LocalStore.get("campus_lost_items", INITIAL_SEED_LOST);
    },

    /**
     * Returns offline fallback found items from LocalStore or initial seeds.
     * @returns {Array}
     */
    getFallbackFoundItems() {
        return LocalStore.get("campus_found_items", INITIAL_SEED_FOUND);
    },

    /**
     * Returns offline fallback claims from LocalStore.
     * @returns {Array}
     */
    getFallbackClaims() {
        return LocalStore.get("campus_claims", []);
    },

    /**
     * Fetches all submitted claims ordered by newest first.
     * Gracefully falls back to LocalStore if the `claims` table is not provisioned yet.
     * @returns {Promise<Array>}
     */
    async fetchClaims() {
        if (window.supabaseClient) {
            try {
                const { data, error } = await window.supabaseClient
                    .from("claims")
                    .select("id, created_at, found_item_id, answer, claimant_contact, status")
                    .order("created_at", { ascending: false })
                    .limit(100);

                if (error) {
                    throw new Error(error.message);
                }
                return data || [];
            } catch (err) {
                console.warn("Could not fetch claims from Supabase (using LocalStore fallback):", err.message);
            }
        }

        return LocalStore.get("campus_claims", []);
    },

    /**
     * Updates a claim's review status ('pending' | 'approved' | 'rejected').
     * @param {string} claimId
     * @param {string} status
     * @returns {Promise<Object>}
     */
    async updateClaimStatus(claimId, status) {
        if (window.supabaseClient) {
            try {
                const { data, error } = await window.supabaseClient
                    .from("claims")
                    .update({ status })
                    .eq("id", claimId)
                    .select();

                if (error) {
                    throw new Error(error.message);
                }
                if (data && data[0]) return data[0];
            } catch (err) {
                console.warn("Could not update claim in Supabase (updating LocalStore):", err.message);
            }
        }

        const currentClaims = LocalStore.get("campus_claims", []);
        const target = currentClaims.find((c) => c.id === claimId);
        if (target) {
            target.status = status;
            LocalStore.set("campus_claims", currentClaims);
        }
        return target;
    },

    /**
     * Persists a claim verification submission for a found item.
     * Falls back to LocalStore if offline or if the `claims` table isn't provisioned yet.
     * @param {Object} claim - { found_item_id, answer, claimant_contact }
     * @returns {Promise<Object>}
     */
    async submitClaim(claim) {
        const payload = {
            found_item_id: claim.found_item_id,
            answer: claim.answer.trim(),
            claimant_contact: claim.claimant_contact.trim(),
            status: "pending"
        };

        if (window.supabaseClient) {
            try {
                const { data, error } = await window.supabaseClient
                    .from("claims")
                    .insert([payload])
                    .select();

                if (error) {
                    throw new Error(error.message);
                }
                return data[0];
            } catch (err) {
                console.warn("Could not persist claim to Supabase (falling back to LocalStore):", err.message);
            }
        }

        const currentClaims = LocalStore.get("campus_claims", []);
        const newClaim = {
            id: typeof crypto.randomUUID === "function" ? crypto.randomUUID() : "claim-" + Date.now(),
            created_at: new Date().toISOString(),
            ...payload
        };
        currentClaims.unshift(newClaim);
        LocalStore.set("campus_claims", currentClaims);
        return newClaim;
    }
};

// Expose API to window for consumption by app.js
window.CampusAPI = CampusAPI;

