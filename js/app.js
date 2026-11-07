/**
 * ============================================================================
 * CAMPUS LOST & FOUND MATCHING ENGINE - APPLICATION CONTROLLER
 * Phase 4: DOM Manipulation, State Management, Event Listeners & UI Lifecycle
 * ============================================================================
 */

(function () {
    "use strict";

    /* ------------------------------------------------------------------------
       1. APPLICATION STATE
       Single source of truth for all dynamic in-memory data.
       ------------------------------------------------------------------------ */
    const AppState = {
        lostItems: [],
        foundItems: [],
        activeTab: "lost",        // "lost" | "found"
        searchQuery: "",
        filterCategory: "ALL",
        filterLocation: "ALL",
        selectedClaimItem: null   // Found item currently being viewed in modal
    };

    /* ------------------------------------------------------------------------
       2. DOM ELEMENT REFERENCES (CACHED FOR PERFORMANCE)
       ------------------------------------------------------------------------ */
    const DOM = {
        // Forms
        formLost: document.getElementById("form-lost"),
        formFound: document.getElementById("form-found"),
        btnSubmitLost: document.getElementById("submit-lost-btn"),
        btnSubmitFound: document.getElementById("submit-found-btn"),

        // Tabs & Counts
        tabLost: document.getElementById("tab-lost"),
        tabFound: document.getElementById("tab-found"),
        countLost: document.getElementById("count-lost"),
        countFound: document.getElementById("count-found"),
        panelLost: document.getElementById("lost-items-panel"),
        panelFound: document.getElementById("found-items-panel"),
        gridLost: document.getElementById("lost-items-grid"),
        gridFound: document.getElementById("found-items-grid"),

        // Search & Filters
        filterSearch: document.getElementById("filter-search"),
        filterCategory: document.getElementById("filter-category"),
        filterLocation: document.getElementById("filter-location"),

        // Matching Engine Button & Container
        btnRunMatching: document.getElementById("btn-run-matching"),
        matchesContainer: document.getElementById("matches-container"),

        // Claim Modal Elements
        claimModal: document.getElementById("claim-modal"),
        modalCloseBtn: document.getElementById("modal-close-btn"),
        modalItemSummary: document.getElementById("modal-item-summary"),
        modalSecurityQuestion: document.getElementById("modal-security-question"),
        claimForm: document.getElementById("claim-verification-form"),
        claimAnswer: document.getElementById("claim-answer"),
        claimContact: document.getElementById("claim-contact"),

        // Toast Container
        toastContainer: document.getElementById("toast-container")
    };

    /* ------------------------------------------------------------------------
       3. UTILITY FUNCTIONS (SANITIZATION, DATES, FEEDBACK)
       ------------------------------------------------------------------------ */

    /**
     * Prevents Cross-Site Scripting (XSS) by encoding untrusted user strings.
     * @param {string} str - Raw user input string
     * @returns {string} HTML-escaped string
     */
    function escapeHTML(str) {
        if (!str) return "";
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    /**
     * Formats an ISO date into a human-readable relative time (e.g. "2 hours ago").
     * @param {string} isoString - ISO formatted timestamp
     * @returns {string} Relative time string
     */
    function formatRelativeTime(isoString) {
        try {
            const date = new Date(isoString);
            const now = new Date();
            const diffInSeconds = Math.floor((now - date) / 1000);

            if (isNaN(diffInSeconds)) return "Recently";
            if (diffInSeconds < 60) return "Just now";
            if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
            if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
            return `${Math.floor(diffInSeconds / 86400)}d ago`;
        } catch {
            return "Recently";
        }
    }

    /**
     * Displays a temporary notification banner in the bottom right corner.
     * @param {string} message - Feedback message text
     * @param {string} type - "success" | "error" | "info"
     */
    function showToast(message, type = "info") {
        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;
        
        const icon = type === "success" ? "✓" : type === "error" ? "⚠" : "ℹ";
        toast.innerHTML = `<span>${icon}</span><span>${escapeHTML(message)}</span>`;

        DOM.toastContainer.appendChild(toast);

        // Automatically remove toast after 3.5 seconds
        setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transform = "translateX(100%)";
            toast.style.transition = "all 0.3s ease";
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    /* ------------------------------------------------------------------------
       4. DATA RENDERING (CARD TEMPLATES)
       ------------------------------------------------------------------------ */

    /**
     * Filters an item array based on search text, category, and campus location.
     * @param {Array} items - List of lost or found items
     * @returns {Array} Filtered items
     */
    function getFilteredItems(items) {
        return items.filter((item) => {
            // Category filter
            if (AppState.filterCategory !== "ALL" && item.category !== AppState.filterCategory) {
                return false;
            }

            // Location filter
            if (AppState.filterLocation !== "ALL" && item.location !== AppState.filterLocation) {
                return false;
            }

            // Text search query (across title and description)
            if (AppState.searchQuery.trim() !== "") {
                const query = AppState.searchQuery.toLowerCase();
                const titleMatch = item.title.toLowerCase().includes(query);
                const descMatch = item.description.toLowerCase().includes(query);
                if (!titleMatch && !descMatch) return false;
            }

            return true;
        });
    }

    /**
     * Renders the Lost Items Grid based on current AppState.
     */
    function renderLostItems() {
        const filtered = getFilteredItems(AppState.lostItems);
        DOM.countLost.textContent = AppState.lostItems.length;

        if (filtered.length === 0) {
            DOM.gridLost.innerHTML = `
                <div class="empty-state">
                    <p class="empty-icon">🔍</p>
                    <p class="empty-title">No Lost Items Found</p>
                    <p class="empty-subtitle">Try adjusting your filters or report a new lost item above.</p>
                </div>
            `;
            return;
        }

        DOM.gridLost.innerHTML = filtered.map((item) => `
            <article class="item-card" data-id="${item.id}">
                <div class="item-card-top">
                    <div class="item-meta-bar">
                        <span class="item-category-tag">${escapeHTML(item.category)}</span>
                        <span class="item-date">${formatRelativeTime(item.created_at)}</span>
                    </div>
                    <h3 class="item-card-title">${escapeHTML(item.title)}</h3>
                    <p class="item-location">📍 ${escapeHTML(item.location)}</p>
                    <p class="item-description">${escapeHTML(item.description)}</p>
                </div>
                <div class="item-card-bottom">
                    <span class="contact-pill">✉️ ${escapeHTML(item.contact_info)}</span>
                </div>
            </article>
        `).join("");
    }

    /**
     * Renders the Found Items Grid based on current AppState.
     */
    function renderFoundItems() {
        const filtered = getFilteredItems(AppState.foundItems);
        DOM.countFound.textContent = AppState.foundItems.length;

        if (filtered.length === 0) {
            DOM.gridFound.innerHTML = `
                <div class="empty-state">
                    <p class="empty-icon">🎒</p>
                    <p class="empty-title">No Found Items Found</p>
                    <p class="empty-subtitle">Try adjusting your filters or report an item you discovered.</p>
                </div>
            `;
            return;
        }

        DOM.gridFound.innerHTML = filtered.map((item) => `
            <article class="item-card" data-id="${item.id}">
                <div class="item-card-top">
                    <div class="item-meta-bar">
                        <span class="item-category-tag">${escapeHTML(item.category)}</span>
                        <span class="item-date">${formatRelativeTime(item.created_at)}</span>
                    </div>
                    <h3 class="item-card-title">${escapeHTML(item.title)}</h3>
                    <p class="item-location">📍 ${escapeHTML(item.location)}</p>
                    <p class="item-description">${escapeHTML(item.description)}</p>
                </div>
                <div class="item-card-bottom">
                    <button class="btn btn-primary btn-found btn-claim-action" data-claim-id="${item.id}" style="padding: 0.45rem 0.9rem; font-size: 0.8rem;">
                        🛡️ Claim This Item
                    </button>
                </div>
            </article>
        `).join("");
    }

    /**
     * Renders both feeds.
     */
    function renderAllFeeds() {
        renderLostItems();
        renderFoundItems();
    }

    /* ------------------------------------------------------------------------
       5. MODAL OPERATIONS (SECURITY VERIFICATION & CLAIM)
       ------------------------------------------------------------------------ */

    /**
     * Opens the Claim Modal for a specific Found Item.
     * @param {string} itemId - UUID of the found item
     */
    function openClaimModal(itemId) {
        const item = AppState.foundItems.find((i) => i.id === itemId);
        if (!item) {
            showToast("Item details could not be found.", "error");
            return;
        }

        AppState.selectedClaimItem = item;

        DOM.modalItemSummary.innerHTML = `
            <strong>Item:</strong> ${escapeHTML(item.title)}<br>
            <strong>Found At:</strong> ${escapeHTML(item.location)} (${escapeHTML(item.category)})
        `;
        DOM.modalSecurityQuestion.textContent = item.security_question || "Please describe unique marks on this item.";

        // Clear previous input
        DOM.claimAnswer.value = "";
        DOM.claimContact.value = "";

        // Reveal modal
        DOM.claimModal.removeAttribute("hidden");
        DOM.claimModal.setAttribute("aria-hidden", "false");
        DOM.claimAnswer.focus();
    }

    /**
     * Closes the Claim Modal.
     */
    function closeClaimModal() {
        DOM.claimModal.setAttribute("hidden", "true");
        DOM.claimModal.setAttribute("aria-hidden", "true");
        AppState.selectedClaimItem = null;
    }

    /* ------------------------------------------------------------------------
       6. EVENT LISTENERS & LIFECYCLE
       ------------------------------------------------------------------------ */

    /**
     * Attaches all user interaction event handlers.
     */
    function attachEventListeners() {
        // --- 1. Lost Item Form Submission ---
        DOM.formLost.addEventListener("submit", async (e) => {
            e.preventDefault();
            const submitBtn = DOM.btnSubmitLost;
            const originalText = submitBtn.innerHTML;

            const formData = {
                title: document.getElementById("lost-title").value,
                category: document.getElementById("lost-category").value,
                location: document.getElementById("lost-location").value,
                description: document.getElementById("lost-description").value,
                contact_info: document.getElementById("lost-contact").value
            };

            try {
                submitBtn.disabled = true;
                submitBtn.innerHTML = "<span>Saving...</span>";

                const created = await window.CampusAPI.createLostItem(formData);
                AppState.lostItems.unshift(created);
                renderLostItems();
                DOM.formLost.reset();
                showToast("Lost item report submitted successfully!", "success");

                // Trigger smart matching scan automatically
                triggerMatchingScan();
            } catch (err) {
                showToast(`Failed to submit: ${err.message}`, "error");
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }
        });

        // --- 2. Found Item Form Submission ---
        DOM.formFound.addEventListener("submit", async (e) => {
            e.preventDefault();
            const submitBtn = DOM.btnSubmitFound;
            const originalText = submitBtn.innerHTML;

            const formData = {
                title: document.getElementById("found-title").value,
                category: document.getElementById("found-category").value,
                location: document.getElementById("found-location").value,
                description: document.getElementById("found-description").value,
                security_question: document.getElementById("found-security").value
            };

            try {
                submitBtn.disabled = true;
                submitBtn.innerHTML = "<span>Saving...</span>";

                const created = await window.CampusAPI.createFoundItem(formData);
                AppState.foundItems.unshift(created);
                renderFoundItems();
                DOM.formFound.reset();
                showToast("Found item logged! Thank you for being honest.", "success");

                // Trigger smart matching scan automatically
                triggerMatchingScan();
            } catch (err) {
                showToast(`Failed to submit: ${err.message}`, "error");
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }
        });

        // --- 3. Tab Switching (Lost vs Found) ---
        DOM.tabLost.addEventListener("click", () => {
            AppState.activeTab = "lost";
            DOM.tabLost.classList.add("active");
            DOM.tabLost.setAttribute("aria-selected", "true");
            DOM.tabFound.classList.remove("active");
            DOM.tabFound.setAttribute("aria-selected", "false");

            DOM.panelLost.removeAttribute("hidden");
            DOM.panelFound.setAttribute("hidden", "true");
        });

        DOM.tabFound.addEventListener("click", () => {
            AppState.activeTab = "found";
            DOM.tabFound.classList.add("active");
            DOM.tabFound.setAttribute("aria-selected", "true");
            DOM.tabLost.classList.remove("active");
            DOM.tabLost.setAttribute("aria-selected", "false");

            DOM.panelFound.removeAttribute("hidden");
            DOM.panelLost.setAttribute("hidden", "true");
        });

        // --- 4. Search and Filter Inputs ---
        DOM.filterSearch.addEventListener("input", (e) => {
            AppState.searchQuery = e.target.value;
            renderAllFeeds();
        });

        DOM.filterCategory.addEventListener("change", (e) => {
            AppState.filterCategory = e.target.value;
            renderAllFeeds();
        });

        DOM.filterLocation.addEventListener("change", (e) => {
            AppState.filterLocation = e.target.value;
            renderAllFeeds();
        });

        // --- 5. Event Delegation for "Claim This Item" Buttons ---
        DOM.gridFound.addEventListener("click", (e) => {
            const claimBtn = e.target.closest(".btn-claim-action");
            if (claimBtn) {
                const itemId = claimBtn.getAttribute("data-claim-id");
                openClaimModal(itemId);
            }
        });

        // --- 6. Modal Close Triggers ---
        DOM.modalCloseBtn.addEventListener("click", closeClaimModal);

        DOM.claimModal.addEventListener("click", (e) => {
            // Close if user clicks the dimmed backdrop outside the modal dialog
            if (e.target === DOM.claimModal) {
                closeClaimModal();
            }
        });

        document.addEventListener("keydown", (e) => {
            // Close modal on Escape key press
            if (e.key === "Escape" && !DOM.claimModal.hasAttribute("hidden")) {
                closeClaimModal();
            }
        });

        // --- 7. Claim Verification Submission ---
        DOM.claimForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const item = AppState.selectedClaimItem;
            const answer = DOM.claimAnswer.value.trim();
            const contact = DOM.claimContact.value.trim();

            if (!answer || !contact) {
                showToast("Please provide both an answer and your contact info.", "error");
                return;
            }

            // In a full production system, this notifies campus security or the finder
            console.log(`Claim submitted for Item [${item.title}]: Answer="${answer}", Contact="${contact}"`);
            showToast("Claim proof submitted! Campus security/finder will verify.", "success");
            closeClaimModal();
        });

        // --- 8. Manual Matching Scan Trigger ---
        DOM.btnRunMatching.addEventListener("click", () => {
            triggerMatchingScan();
            showToast("Match scan completed!", "info");
        });
    }

    /**
     * Executes the Heuristic Matching Engine (Phase 5 integration).
     */
    function triggerMatchingScan() {
        if (window.MatcherEngine && typeof window.MatcherEngine.findMatches === "function") {
            const matches = window.MatcherEngine.findMatches(AppState.lostItems, AppState.foundItems);
            window.MatcherEngine.renderMatches(matches, DOM.matchesContainer);
        } else {
            console.log("Matching engine will be fully connected in Phase 5.");
        }
    }

    /* ------------------------------------------------------------------------
       7. APPLICATION INITIALIZATION
       ------------------------------------------------------------------------ */
    async function initApp() {
        attachEventListeners();

        try {
            // Fetch initial datasets in parallel using Promise.all
            const [lost, found] = await Promise.all([
                window.CampusAPI.fetchLostItems(),
                window.CampusAPI.fetchFoundItems()
            ]);

            AppState.lostItems = lost;
            AppState.foundItems = found;

            renderAllFeeds();

            // Run initial matching scan if items exist
            triggerMatchingScan();

            console.log("🚀 Campus Lost & Found Engine ready.");
        } catch (err) {
            console.error("Initialization failed:", err);
            showToast("Failed to load campus items. Running in offline fallback.", "error");
        }
    }

    // Launch application once DOM is ready
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initApp);
    } else {
        initApp();
    }

    // Expose AppState and trigger for Phase 5 algorithm access
    window.CampusApp = {
        getState: () => AppState,
        triggerMatchingScan
    };

})();
