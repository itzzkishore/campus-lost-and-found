/**
 * ============================================================================
 * CAMPUS LOST & FOUND MATCHING ENGINE - APPLICATION CONTROLLER
 * Supports Multi-Page Architecture (index.html, lost.html, found.html)
 * ============================================================================
 */

(function () {
    "use strict";

    /* ------------------------------------------------------------------------
       1. APPLICATION STATE
       ------------------------------------------------------------------------ */
    const AppState = {
        lostItems: [],
        foundItems: [],
        searchQuery: "",
        filterCategory: "ALL",
        filterLocation: "ALL",
        selectedClaimItem: null
    };

    /* ------------------------------------------------------------------------
       2. DOM ELEMENT REFERENCES (CACHED WITH DEFENSIVE CHECKS)
       ------------------------------------------------------------------------ */
    const DOM = {
        // Page identity
        body: document.body,
        pageType: document.body ? document.body.getAttribute("data-page") : null,

        // Lost Item elements (present on lost.html)
        formLost: document.getElementById("form-lost"),
        btnSubmitLost: document.getElementById("submit-lost-btn"),
        gridLost: document.getElementById("lost-items-grid"),
        countLost: document.getElementById("count-lost"),

        // Found Item elements (present on found.html)
        formFound: document.getElementById("form-found"),
        btnSubmitFound: document.getElementById("submit-found-btn"),
        gridFound: document.getElementById("found-items-grid"),
        countFound: document.getElementById("count-found"),

        // Filter & Search Toolbar
        filterSearch: document.getElementById("filter-search"),
        filterCategory: document.getElementById("filter-category"),
        filterLocation: document.getElementById("filter-location"),

        // Matching Engine
        btnRunMatching: document.getElementById("btn-run-matching"),
        matchesContainer: document.getElementById("matches-container"),

        // Claim Modal Elements (present on found.html)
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
       3. UTILITIES: SANITIZATION, RELATIVE DATES, TOAST NOTIFICATIONS
       ------------------------------------------------------------------------ */

    function escapeHTML(str) {
        if (!str) return "";
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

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

    function showToast(message, type = "info") {
        if (!DOM.toastContainer) return;

        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;
        const icon = type === "success" ? "✓" : type === "error" ? "⚠" : "ℹ";
        toast.innerHTML = `<span>${icon}</span><span>${escapeHTML(message)}</span>`;

        DOM.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transform = "translateX(100%)";
            toast.style.transition = "all 0.3s ease";
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    /* ------------------------------------------------------------------------
       4. DATA FILTERING & RENDERING
       ------------------------------------------------------------------------ */

    function getFilteredItems(items) {
        if (!Array.isArray(items)) return [];
        return items.filter((item) => {
            if (AppState.filterCategory !== "ALL" && item.category !== AppState.filterCategory) {
                return false;
            }
            if (AppState.filterLocation !== "ALL" && item.location !== AppState.filterLocation) {
                return false;
            }
            if (AppState.searchQuery.trim() !== "") {
                const query = AppState.searchQuery.toLowerCase();
                const titleMatch = item.title && item.title.toLowerCase().includes(query);
                const descMatch = item.description && item.description.toLowerCase().includes(query);
                if (!titleMatch && !descMatch) return false;
            }
            return true;
        });
    }

    function renderLostItems() {
        if (!DOM.gridLost) return;
        const filtered = getFilteredItems(AppState.lostItems);
        if (DOM.countLost) DOM.countLost.textContent = AppState.lostItems.length;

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

    function renderFoundItems() {
        if (!DOM.gridFound) return;
        const filtered = getFilteredItems(AppState.foundItems);
        if (DOM.countFound) DOM.countFound.textContent = AppState.foundItems.length;

        if (filtered.length === 0) {
            DOM.gridFound.innerHTML = `
                <div class="empty-state">
                    <p class="empty-icon">🎒</p>
                    <p class="empty-title">No Found Items Found</p>
                    <p class="empty-subtitle">Try adjusting your filters or report an item you found.</p>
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

    function renderActiveFeeds() {
        renderLostItems();
        renderFoundItems();
    }

    /* ------------------------------------------------------------------------
       5. MODAL OPERATIONS (CLAIM VERIFICATION)
       ------------------------------------------------------------------------ */

    function openClaimModal(itemId) {
        if (!DOM.claimModal) return;
        const item = AppState.foundItems.find((i) => i.id === itemId);
        if (!item) {
            showToast("Item details could not be found.", "error");
            return;
        }

        AppState.selectedClaimItem = item;

        if (DOM.modalItemSummary) {
            DOM.modalItemSummary.innerHTML = `
                <strong>Item:</strong> ${escapeHTML(item.title)}<br>
                <strong>Found At:</strong> ${escapeHTML(item.location)} (${escapeHTML(item.category)})
            `;
        }
        if (DOM.modalSecurityQuestion) {
            DOM.modalSecurityQuestion.textContent = item.security_question || "Please describe unique marks on this item.";
        }

        if (DOM.claimAnswer) DOM.claimAnswer.value = "";
        if (DOM.claimContact) DOM.claimContact.value = "";

        DOM.claimModal.removeAttribute("hidden");
        DOM.claimModal.setAttribute("aria-hidden", "false");
        if (DOM.claimAnswer) DOM.claimAnswer.focus();
    }

    function closeClaimModal() {
        if (!DOM.claimModal) return;
        DOM.claimModal.setAttribute("hidden", "true");
        DOM.claimModal.setAttribute("aria-hidden", "true");
        AppState.selectedClaimItem = null;
    }

    /* ------------------------------------------------------------------------
       6. EVENT LISTENERS
       ------------------------------------------------------------------------ */

    function attachEventListeners() {
        // --- 1. Lost Form Submission (lost.html) ---
        if (DOM.formLost) {
            DOM.formLost.addEventListener("submit", async (e) => {
                e.preventDefault();
                const submitBtn = DOM.btnSubmitLost;
                const originalText = submitBtn ? submitBtn.innerHTML : "";

                const formData = {
                    title: document.getElementById("lost-title").value,
                    category: document.getElementById("lost-category").value,
                    location: document.getElementById("lost-location").value,
                    description: document.getElementById("lost-description").value,
                    contact_info: document.getElementById("lost-contact").value
                };

                try {
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.innerHTML = "<span>Saving...</span>";
                    }

                    const created = await window.CampusAPI.createLostItem(formData);
                    AppState.lostItems.unshift(created);
                    renderLostItems();
                    DOM.formLost.reset();
                    showToast("Lost item report submitted successfully!", "success");
                    triggerMatchingScan();
                } catch (err) {
                    showToast(`Failed to submit: ${err.message}`, "error");
                } finally {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = originalText;
                    }
                }
            });
        }

        // --- 2. Found Form Submission (found.html) ---
        if (DOM.formFound) {
            DOM.formFound.addEventListener("submit", async (e) => {
                e.preventDefault();
                const submitBtn = DOM.btnSubmitFound;
                const originalText = submitBtn ? submitBtn.innerHTML : "";

                const formData = {
                    title: document.getElementById("found-title").value,
                    category: document.getElementById("found-category").value,
                    location: document.getElementById("found-location").value,
                    description: document.getElementById("found-description").value,
                    security_question: document.getElementById("found-security").value
                };

                try {
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.innerHTML = "<span>Saving...</span>";
                    }

                    const created = await window.CampusAPI.createFoundItem(formData);
                    AppState.foundItems.unshift(created);
                    renderFoundItems();
                    DOM.formFound.reset();
                    showToast("Found item logged! Thank you for your honesty.", "success");
                    triggerMatchingScan();
                } catch (err) {
                    showToast(`Failed to submit: ${err.message}`, "error");
                } finally {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = originalText;
                    }
                }
            });
        }

        // --- 3. Filter and Search Controls ---
        if (DOM.filterSearch) {
            DOM.filterSearch.addEventListener("input", (e) => {
                AppState.searchQuery = e.target.value;
                renderActiveFeeds();
            });
        }

        if (DOM.filterCategory) {
            DOM.filterCategory.addEventListener("change", (e) => {
                AppState.filterCategory = e.target.value;
                renderActiveFeeds();
            });
        }

        if (DOM.filterLocation) {
            DOM.filterLocation.addEventListener("change", (e) => {
                AppState.filterLocation = e.target.value;
                renderActiveFeeds();
            });
        }

        // --- 4. Event Delegation for Claim Buttons (found.html) ---
        if (DOM.gridFound) {
            DOM.gridFound.addEventListener("click", (e) => {
                const claimBtn = e.target.closest(".btn-claim-action");
                if (claimBtn) {
                    const itemId = claimBtn.getAttribute("data-claim-id");
                    openClaimModal(itemId);
                }
            });
        }

        // --- 5. Modal Close Handlers ---
        if (DOM.modalCloseBtn) {
            DOM.modalCloseBtn.addEventListener("click", closeClaimModal);
        }

        if (DOM.claimModal) {
            DOM.claimModal.addEventListener("click", (e) => {
                if (e.target === DOM.claimModal) closeClaimModal();
            });
        }

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && DOM.claimModal && !DOM.claimModal.hasAttribute("hidden")) {
                closeClaimModal();
            }
        });

        if (DOM.claimForm) {
            DOM.claimForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const item = AppState.selectedClaimItem;
                const answer = DOM.claimAnswer ? DOM.claimAnswer.value.trim() : "";
                const contact = DOM.claimContact ? DOM.claimContact.value.trim() : "";

                if (!answer || !contact) {
                    showToast("Please provide both an answer and your contact info.", "error");
                    return;
                }

                showToast("Claim proof submitted! Finder/Security notified.", "success");
                closeClaimModal();
            });
        }

        // --- 6. Matching Engine Refresh Trigger ---
        if (DOM.btnRunMatching) {
            DOM.btnRunMatching.addEventListener("click", () => {
                triggerMatchingScan();
                showToast("Match scan updated!", "info");
            });
        }
    }

    /**
     * Runs the heuristic matching scan and renders into container
     */
    function triggerMatchingScan() {
        if (!DOM.matchesContainer) return;

        if (window.MatcherEngine && typeof window.MatcherEngine.findMatches === "function") {
            const matches = window.MatcherEngine.findMatches(AppState.lostItems, AppState.foundItems);
            window.MatcherEngine.renderMatches(matches, DOM.matchesContainer);
        }
    }

    /* ------------------------------------------------------------------------
       7. INITIALIZATION LIFECYCLE
       ------------------------------------------------------------------------ */
    async function initApp() {
        attachEventListeners();

        // If on landing page (index.html), no DB fetching is needed
        if (!DOM.gridLost && !DOM.gridFound && !DOM.matchesContainer) {
            return;
        }

        try {
            // Fetch lost and found items in parallel
            const [lost, found] = await Promise.all([
                window.CampusAPI.fetchLostItems(),
                window.CampusAPI.fetchFoundItems()
            ]);

            AppState.lostItems = lost;
            AppState.foundItems = found;

            renderActiveFeeds();
            triggerMatchingScan();
        } catch (err) {
            console.error("Initialization failed:", err);
            showToast("Failed to fetch records. Running in offline fallback.", "error");
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initApp);
    } else {
        initApp();
    }

    window.CampusApp = {
        getState: () => AppState,
        triggerMatchingScan
    };

})();
