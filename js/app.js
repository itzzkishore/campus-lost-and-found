/**
 * ============================================================================
 * CAMPUS LOST & FOUND MATCHING ENGINE - APPLICATION CONTROLLER
 * Supports Multi-Page Architecture (index.html, lost.html, found.html)
 * Features Instant Match Radar Alerts, Status Lifecycle (Active vs Resolved),
 * Anti-Fraud Ownership Claims, Image Upload with Client-Side Canvas Compression,
 * and Heuristic Matching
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
        claims: [],
        searchQuery: "",
        filterCategory: "ALL",
        filterLocation: "ALL",
        filterStatus: "active",   // "active" | "resolved" | "ALL"
        selectedClaimItem: null,
        selectedReviewItemId: null
    };

    // In-memory hold for currently selected/compressed image
    let currentUploadedImage = null;

    /* ------------------------------------------------------------------------
       2. DOM ELEMENT REFERENCES (CACHED WITH DEFENSIVE CHECKS)
       ------------------------------------------------------------------------ */
    const DOM = {
        body: document.body,
        pageType: document.body ? document.body.getAttribute("data-page") : null,

        // Lost Item elements (lost.html)
        formLost: document.getElementById("form-lost"),
        btnSubmitLost: document.getElementById("submit-lost-btn"),
        gridLost: document.getElementById("lost-items-grid"),
        countLost: document.getElementById("count-lost"),
        fileInputLost: document.getElementById("lost-image"),
        dropzoneLost: document.getElementById("lost-dropzone"),
        previewBoxLost: document.getElementById("lost-image-preview"),
        previewImgLost: document.getElementById("lost-preview-img"),
        removeImgLost: document.getElementById("lost-remove-img"),

        // Found Item elements (found.html)
        formFound: document.getElementById("form-found"),
        btnSubmitFound: document.getElementById("submit-found-btn"),
        gridFound: document.getElementById("found-items-grid"),
        countFound: document.getElementById("count-found"),
        fileInputFound: document.getElementById("found-image"),
        dropzoneFound: document.getElementById("found-dropzone"),
        previewBoxFound: document.getElementById("found-image-preview"),
        previewImgFound: document.getElementById("found-preview-img"),
        removeImgFound: document.getElementById("found-remove-img"),

        // Filters Toolbar
        filterSearch: document.getElementById("filter-search"),
        filterCategory: document.getElementById("filter-category"),
        filterLocation: document.getElementById("filter-location"),
        filterStatus: document.getElementById("filter-status"),

        // Matching Engine
        btnRunMatching: document.getElementById("btn-run-matching"),
        matchesContainer: document.getElementById("matches-container"),

        // Instant Radar Match Alert Modal
        radarAlertModal: document.getElementById("radar-alert-modal"),
        radarModalCloseBtn: document.getElementById("radar-modal-close-btn"),
        radarModalDismissBtn: document.getElementById("radar-modal-dismiss-btn"),
        radarModalTitle: document.getElementById("radar-modal-title"),
        radarMatchesList: document.getElementById("radar-matches-list"),

        // Claim Modal Elements (found.html)
        claimModal: document.getElementById("claim-modal"),
        modalCloseBtn: document.getElementById("modal-close-btn"),
        modalItemSummary: document.getElementById("modal-item-summary"),
        modalSecurityQuestion: document.getElementById("modal-security-question"),
        claimForm: document.getElementById("claim-verification-form"),
        claimAnswer: document.getElementById("claim-answer"),
        claimContact: document.getElementById("claim-contact"),

        // Claims Review Modal Elements (found.html)
        claimsReviewModal: document.getElementById("claims-review-modal"),
        claimsReviewCloseBtn: document.getElementById("claims-review-close-btn"),
        claimsReviewItemSummary: document.getElementById("claims-review-item-summary"),
        claimsReviewQuestion: document.getElementById("claims-review-question"),
        claimsReviewList: document.getElementById("claims-review-list"),

        // Toast Container
        toastContainer: document.getElementById("toast-container")
    };

    /* ------------------------------------------------------------------------
       3. UTILITIES: SANITIZATION, RELATIVE DATES, CANVAS COMPRESSION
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

    function isSafeImageUrl(url) {
        if (typeof url !== "string") return false;
        return (
            url.startsWith("data:image/jpeg;base64,") ||
            url.startsWith("data:image/png;base64,") ||
            url.startsWith("data:image/webp;base64,") ||
            url.startsWith("https://images.unsplash.com/") ||
            url.startsWith("https://ywmpasdwqyxnlmajedla.supabase.co/storage/")
        );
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

    /**
     * Client-side Image Compression using HTML5 Canvas.
     * Shrinks multi-megabyte smartphone photos down to lightweight JPEG Base64 (~40KB).
     * @param {File} file - Raw user image file
     * @param {number} maxDimension - Max width/height in px (Default: 600)
     * @param {number} quality - JPEG quality 0.0 - 1.0 (Default: 0.75)
     * @returns {Promise<string>} Base64 Data URL
     */
    const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
    const MAX_RAW_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

    function compressImageFile(file, maxDimension = 600, quality = 0.75) {
        return new Promise((resolve, reject) => {
            if (!file || !ALLOWED_IMAGE_TYPES.has(file.type)) {
                return reject(new Error("Only JPG, PNG, and WEBP images are allowed."));
            }
            if (file.size > MAX_RAW_FILE_BYTES) {
                return reject(new Error("Image file must be smaller than 5 MB."));
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    let width = img.width;
                    let height = img.height;

                    if (width > maxDimension || height > maxDimension) {
                        if (width > height) {
                            height = Math.round((height * maxDimension) / width);
                            width = maxDimension;
                        } else {
                            width = Math.round((width * maxDimension) / height);
                            height = maxDimension;
                        }
                    }

                    const canvas = document.createElement("canvas");
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, 0, 0, width, height);

                    const base64Data = canvas.toDataURL("image/jpeg", quality);
                    resolve(base64Data);
                };
                img.onerror = () => reject(new Error("Failed to decode image file."));
                img.src = e.target.result;
            };
            reader.onerror = () => reject(new Error("Failed to read image file."));
            reader.readAsDataURL(file);
        });
    }

    /* ------------------------------------------------------------------------
       4. DATA FILTERING & RENDERING (WITH IMAGE SUPPORT)
       ------------------------------------------------------------------------ */

    function getFilteredItems(items) {
        if (!Array.isArray(items)) return [];
        return items.filter((item) => {
            if (AppState.filterStatus === "active" && item.status === "resolved") {
                return false;
            }
            if (AppState.filterStatus === "resolved" && item.status !== "resolved") {
                return false;
            }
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
        if (DOM.countLost) {
            const activeCount = AppState.lostItems.filter((i) => i.status !== "resolved").length;
            DOM.countLost.textContent = `${activeCount} Active / ${AppState.lostItems.length} Total`;
        }

        if (filtered.length === 0) {
            DOM.gridLost.innerHTML = `
                <div class="empty-state">
                    <p class="empty-icon">🔍</p>
                    <p class="empty-title">No Lost Reports Found</p>
                    <p class="empty-subtitle">Try adjusting your filters or status selector above.</p>
                </div>
            `;
            return;
        }

        DOM.gridLost.innerHTML = filtered.map((item) => {
            const isResolved = item.status === "resolved";
            return `
                <article class="item-card ${isResolved ? "is-resolved" : ""}" data-id="${escapeHTML(item.id)}">
                    <div class="item-card-top">
                        <div class="item-meta-bar">
                            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                                <span class="item-category-tag">${escapeHTML(item.category)}</span>
                                <span class="status-pill ${isResolved ? "status-resolved" : "status-active"}">
                                    ${isResolved ? "✓ CASE CLOSED" : "🟢 ACTIVE"}
                                </span>
                            </div>
                            <span class="item-date">${formatRelativeTime(item.created_at)}</span>
                        </div>
                        
                        ${isSafeImageUrl(item.image_url) ? `
                            <div class="item-card-image">
                                <img src="${escapeHTML(item.image_url)}" alt="${escapeHTML(item.title)}" loading="lazy">
                            </div>
                        ` : ""}

                        <h3 class="item-card-title">${escapeHTML(item.title)}</h3>
                        <p class="item-location">📍 ${escapeHTML(item.location)}</p>
                        <p class="item-description">${escapeHTML(item.description)}</p>
                    </div>
                    <div class="item-card-bottom">
                        <span class="contact-pill">✉️ ${escapeHTML(item.contact_info)}</span>
                        ${!isResolved ? `
                            <button class="btn-resolve-action btn-mark-resolved" data-item-type="lost" data-id="${escapeHTML(item.id)}" title="Mark as recovered by owner">
                                ✓ Mark Recovered
                            </button>
                        ` : `
                            <span style="font-size: 0.75rem; color: var(--gta-sunset-gold); font-weight: 800;">
                                RECOVERED TO OWNER
                            </span>
                        `}
                    </div>
                </article>
            `;
        }).join("");
    }

    function renderFoundItems() {
        if (!DOM.gridFound) return;
        const filtered = getFilteredItems(AppState.foundItems);
        if (DOM.countFound) {
            const activeCount = AppState.foundItems.filter((i) => i.status !== "resolved").length;
            DOM.countFound.textContent = `${activeCount} Active / ${AppState.foundItems.length} Total`;
        }

        if (filtered.length === 0) {
            DOM.gridFound.innerHTML = `
                <div class="empty-state">
                    <p class="empty-icon">🎒</p>
                    <p class="empty-title">No Discovered Items Found</p>
                    <p class="empty-subtitle">Try adjusting your filters or status selector above.</p>
                </div>
            `;
            return;
        }

        DOM.gridFound.innerHTML = filtered.map((item) => {
            const isResolved = item.status === "resolved";
            const itemClaims = AppState.claims.filter((c) => c.found_item_id === item.id);
            const pendingCount = itemClaims.filter((c) => c.status === "pending").length;
            const totalClaimsCount = itemClaims.length;

            return `
                <article class="item-card ${isResolved ? "is-resolved" : ""}" data-id="${escapeHTML(item.id)}">
                    <div class="item-card-top">
                        <div class="item-meta-bar">
                            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                                <span class="item-category-tag">${escapeHTML(item.category)}</span>
                                <span class="status-pill ${isResolved ? "status-resolved" : "status-active"}">
                                    ${isResolved ? "✓ RETURNED" : "🟢 ACTIVE"}
                                </span>
                            </div>
                            <span class="item-date">${formatRelativeTime(item.created_at)}</span>
                        </div>

                        ${isSafeImageUrl(item.image_url) ? `
                            <div class="item-card-image">
                                <img src="${escapeHTML(item.image_url)}" alt="${escapeHTML(item.title)}" loading="lazy">
                            </div>
                        ` : ""}

                        <h3 class="item-card-title">${escapeHTML(item.title)}</h3>
                        <p class="item-location">📍 ${escapeHTML(item.location)}</p>
                        <p class="item-description">${escapeHTML(item.description)}</p>
                        <p style="font-size: 0.8rem; color: var(--gta-cyan); font-weight: 700; margin-top: 0.35rem;">
                            📦 Handover: ${escapeHTML(item.finder_contact || "Campus Security Desk")}
                        </p>
                    </div>
                    <div class="item-card-bottom">
                        ${!isResolved ? `
                            <button class="btn btn-primary btn-found btn-claim-action" data-claim-id="${escapeHTML(item.id)}" style="padding: 0.45rem 0.95rem; font-size: 0.8rem;">
                                🛡️ Claim This Item
                            </button>
                            <button class="btn-review-claims" data-review-id="${escapeHTML(item.id)}" title="Review submitted ownership claims">
                                📋 Claims (${pendingCount > 0 ? `${pendingCount} New` : totalClaimsCount})
                            </button>
                            <button class="btn-resolve-action btn-mark-resolved" data-item-type="found" data-id="${escapeHTML(item.id)}" title="Mark as returned to owner">
                                ✓ Case Closed
                            </button>
                        ` : `
                            <span style="font-size: 0.75rem; color: var(--gta-sunset-gold); font-weight: 800;">
                                SAFELY RETURNED
                            </span>
                            ${totalClaimsCount > 0 ? `
                                <button class="btn-review-claims" data-review-id="${escapeHTML(item.id)}" title="View claim history">
                                    📋 Claim History (${totalClaimsCount})
                                </button>
                            ` : ""}
                        `}
                    </div>
                </article>
            `;
        }).join("");
    }

    function renderActiveFeeds() {
        renderLostItems();
        renderFoundItems();
    }

    /* ------------------------------------------------------------------------
       5. INSTANT RADAR MATCH ALERT MODAL
       ------------------------------------------------------------------------ */

    function openRadarAlertModal(matches, context = "lost") {
        if (!DOM.radarAlertModal || !DOM.radarMatchesList) return;

        const count = matches.length;
        if (DOM.radarModalTitle) {
            if (context === "lost") {
                DOM.radarModalTitle.innerHTML = `🎉 We detected ${count} potential ${count === 1 ? "match" : "matches"} already found on campus!`;
            } else {
                DOM.radarModalTitle.innerHTML = `🎯 Potential Owner Detected! (${count} matching lost ${count === 1 ? "report" : "reports"})`;
            }
        }

        DOM.radarMatchesList.innerHTML = matches.map((match) => {
            const scoreClass = match.score >= 75 ? "score-high" : match.score >= 50 ? "score-medium" : "score-low";
            const scoreEmoji = match.score >= 75 ? "🎯" : match.score >= 50 ? "⚡" : "🔎";

            if (context === "lost") {
                return `
                    <div class="instant-match-item">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span class="match-score-badge ${scoreClass}">
                                ${scoreEmoji} ${match.score}% Match Confidence
                            </span>
                            <span style="font-size: 0.78rem; color: var(--text-muted); font-weight: 700;">
                                ${formatRelativeTime(match.found.created_at)}
                            </span>
                        </div>

                        ${isSafeImageUrl(match.found.image_url) ? `
                            <div class="item-card-image" style="height: 140px; margin-top: 0.5rem;">
                                <img src="${escapeHTML(match.found.image_url)}" alt="${escapeHTML(match.found.title)}" loading="lazy">
                            </div>
                        ` : ""}

                        <div>
                            <h4 style="font-size: 1.15rem; font-weight: 800; color: #fff; margin-bottom: 0.25rem;">
                                ${escapeHTML(match.found.title)}
                            </h4>
                            <p style="font-size: 0.85rem; color: var(--gta-cyan); font-weight: 700;">
                                📍 Found At: ${escapeHTML(match.found.location)} • 📁 ${escapeHTML(match.found.category)}
                            </p>
                            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.35rem;">
                                ${escapeHTML(match.found.description)}
                            </p>
                        </div>
                        <div class="match-reasons">
                            <strong>Why it matches:</strong> ${match.reasons.map(escapeHTML).join(" • ")}
                        </div>
                        <div style="display: flex; justify-content: flex-end; margin-top: 0.25rem;">
                            <button type="button" class="btn btn-primary btn-found btn-claim-from-radar" data-found-id="${escapeHTML(match.found.id)}">
                                🛡️ Claim This Item Now
                            </button>
                        </div>
                    </div>
                `;
            } else {
                return `
                    <div class="instant-match-item">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span class="match-score-badge ${scoreClass}">
                                ${scoreEmoji} ${match.score}% Match Confidence
                            </span>
                            <span style="font-size: 0.78rem; color: var(--text-muted); font-weight: 700;">
                                ${formatRelativeTime(match.lost.created_at)}
                            </span>
                        </div>

                        ${isSafeImageUrl(match.lost.image_url) ? `
                            <div class="item-card-image" style="height: 140px; margin-top: 0.5rem;">
                                <img src="${escapeHTML(match.lost.image_url)}" alt="${escapeHTML(match.lost.title)}" loading="lazy">
                            </div>
                        ` : ""}

                        <div>
                            <h4 style="font-size: 1.15rem; font-weight: 800; color: #fff; margin-bottom: 0.25rem;">
                                ${escapeHTML(match.lost.title)}
                            </h4>
                            <p style="font-size: 0.85rem; color: var(--gta-pink); font-weight: 700;">
                                📍 Reported Lost At: ${escapeHTML(match.lost.location)} • 📁 ${escapeHTML(match.lost.category)}
                            </p>
                            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.35rem;">
                                ${escapeHTML(match.lost.description)}
                            </p>
                        </div>
                        <div class="match-reasons">
                            <strong>Why it matches:</strong> ${match.reasons.map(escapeHTML).join(" • ")}
                        </div>
                        <div style="padding-top: 0.5rem; border-top: 1px solid rgba(255,255,255,0.08);">
                            <span style="font-size: 0.85rem; font-weight: 800; color: #fff;">
                                ✉️ Owner Contact: <span style="color: var(--gta-cyan);">${escapeHTML(match.lost.contact_info)}</span>
                            </span>
                        </div>
                    </div>
                `;
            }
        }).join("");

        DOM.radarAlertModal.removeAttribute("hidden");
        DOM.radarAlertModal.setAttribute("aria-hidden", "false");
    }

    function closeRadarAlertModal() {
        if (!DOM.radarAlertModal) return;
        DOM.radarAlertModal.setAttribute("hidden", "true");
        DOM.radarAlertModal.setAttribute("aria-hidden", "true");
    }

    /* ------------------------------------------------------------------------
       6. CLAIM MODAL OPERATIONS (SECURITY VERIFICATION)
       ------------------------------------------------------------------------ */

    function openClaimModal(itemId) {
        if (!DOM.claimModal) return;
        const item = AppState.foundItems.find((i) => i.id === itemId);
        if (!item) {
            showToast("Item details could not be found.", "error");
            return;
        }
        if (item.status === "resolved") {
            showToast("This item has already been verified and returned to its owner.", "info");
            return;
        }

        AppState.selectedClaimItem = item;

        if (DOM.modalItemSummary) {
            DOM.modalItemSummary.innerHTML = `
                <strong style="color: #fff;">Item:</strong> ${escapeHTML(item.title)}<br>
                <strong style="color: #fff;">Found At:</strong> ${escapeHTML(item.location)} (${escapeHTML(item.category)})<br>
                <strong style="color: #fff;">Handover Desk / Contact:</strong> ${escapeHTML(item.finder_contact || "Campus Security Desk")}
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

    function renderClaimsReviewList(item) {
        if (!DOM.claimsReviewList || !item) return;

        const claimsForItem = AppState.claims.filter((c) => c.found_item_id === item.id);
        const isItemResolved = item.status === "resolved";

        if (claimsForItem.length === 0) {
            DOM.claimsReviewList.innerHTML = `
                <div class="empty-state" style="padding: 2rem 1rem;">
                    <p class="empty-icon">📭</p>
                    <p class="empty-title">No Claims Submitted Yet</p>
                    <p class="empty-subtitle">When someone clicks "Claim This Item" and answers your security question, their proof will appear here.</p>
                </div>
            `;
            return;
        }

        DOM.claimsReviewList.innerHTML = claimsForItem.map((claim) => {
            const status = claim.status || "pending";
            const badgeClass =
                status === "approved" ? "claim-status-approved" :
                status === "rejected" ? "claim-status-rejected" : "claim-status-pending";

            return `
                <div class="claim-review-item">
                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                        <span class="claim-status-badge ${badgeClass}">${escapeHTML(status)}</span>
                        <span style="font-size: 0.78rem; color: var(--text-muted); font-weight: 700;">
                            ${formatRelativeTime(claim.created_at)}
                        </span>
                    </div>
                    <div>
                        <p style="font-size: 0.78rem; color: var(--text-muted); text-transform: uppercase; font-weight: 800; margin-bottom: 0.2rem;">
                            Claimant's Answer:
                        </p>
                        <p style="color: #fff; font-weight: 600; font-size: 0.95rem;">
                            ${escapeHTML(claim.answer)}
                        </p>
                    </div>
                    <div style="font-size: 0.85rem; color: var(--gta-cyan); font-weight: 700;">
                        ✉️ Claimant Contact: ${escapeHTML(claim.claimant_contact)}
                    </div>
                    ${status === "pending" && !isItemResolved ? `
                        <div style="display: flex; gap: 0.6rem; justify-content: flex-end; margin-top: 0.25rem; flex-wrap: wrap;">
                            <button type="button" class="btn-resolve-action btn-reject-claim" data-claim-id="${escapeHTML(claim.id)}" data-item-id="${escapeHTML(item.id)}">
                                ✕ Reject
                            </button>
                            <button type="button" class="btn btn-primary btn-found btn-approve-claim" data-claim-id="${escapeHTML(claim.id)}" data-item-id="${escapeHTML(item.id)}" style="padding: 0.45rem 0.9rem; font-size: 0.8rem;">
                                ✓ Approve &amp; Mark Returned
                            </button>
                        </div>
                    ` : ""}
                </div>
            `;
        }).join("");
    }

    function openClaimsReviewModal(itemId) {
        if (!DOM.claimsReviewModal) return;
        const item = AppState.foundItems.find((i) => i.id === itemId);
        if (!item) {
            showToast("Item details could not be found.", "error");
            return;
        }

        AppState.selectedReviewItemId = itemId;

        if (DOM.claimsReviewItemSummary) {
            DOM.claimsReviewItemSummary.innerHTML = `
                <strong style="color: #fff;">Item:</strong> ${escapeHTML(item.title)}<br>
                <strong style="color: #fff;">Found At:</strong> ${escapeHTML(item.location)} (${escapeHTML(item.category)})<br>
                <strong style="color: #fff;">Handover Desk / Contact:</strong> ${escapeHTML(item.finder_contact || "Campus Security Desk")}
            `;
        }
        if (DOM.claimsReviewQuestion) {
            DOM.claimsReviewQuestion.textContent = item.security_question || "No security question set.";
        }

        renderClaimsReviewList(item);
        DOM.claimsReviewModal.removeAttribute("hidden");
        DOM.claimsReviewModal.setAttribute("aria-hidden", "false");
    }

    function closeClaimsReviewModal() {
        if (!DOM.claimsReviewModal) return;
        DOM.claimsReviewModal.setAttribute("hidden", "true");
        DOM.claimsReviewModal.setAttribute("aria-hidden", "true");
        AppState.selectedReviewItemId = null;
    }

    /* ------------------------------------------------------------------------
       7. EVENT LISTENERS
       ------------------------------------------------------------------------ */

    /**
     * Helper to wire up drag-and-drop & file picking for an image upload zone
     */
    function setupImageUpload(fileInput, dropzone, previewBox, previewImg, removeBtn) {
        if (!fileInput || !dropzone) return;

        const handleFile = async (file) => {
            if (!file || !file.type.startsWith("image/")) {
                showToast("Please select a valid image file (PNG, JPG, WEBP).", "error");
                return;
            }
            try {
                showToast("Optimizing photo...", "info");
                const compressedBase64 = await compressImageFile(file);
                currentUploadedImage = compressedBase64;
                if (previewImg) previewImg.src = compressedBase64;
                if (previewBox) previewBox.removeAttribute("hidden");
                dropzone.style.display = "none";
                showToast("Photo attached & optimized!", "success");
            } catch (err) {
                showToast("Failed to process photo: " + err.message, "error");
            }
        };

        fileInput.addEventListener("change", (e) => {
            if (e.target.files && e.target.files[0]) {
                handleFile(e.target.files[0]);
            }
        });

        // Drag and drop handlers
        ["dragenter", "dragover"].forEach((eventName) => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                dropzone.classList.add("drag-over");
            });
        });
        ["dragleave", "drop"].forEach((eventName) => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                dropzone.classList.remove("drag-over");
            });
        });
        dropzone.addEventListener("drop", (e) => {
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFile(e.dataTransfer.files[0]);
            }
        });

        if (removeBtn) {
            removeBtn.addEventListener("click", () => {
                currentUploadedImage = null;
                fileInput.value = "";
                if (previewImg) previewImg.src = "";
                if (previewBox) previewBox.setAttribute("hidden", "true");
                dropzone.style.display = "flex";
            });
        }
    }

    function resetImageUpload(fileInput, dropzone, previewBox, previewImg) {
        currentUploadedImage = null;
        if (fileInput) fileInput.value = "";
        if (previewImg) previewImg.src = "";
        if (previewBox) previewBox.setAttribute("hidden", "true");
        if (dropzone) dropzone.style.display = "flex";
    }

    function attachEventListeners() {
        // Setup image upload for lost.html & found.html
        setupImageUpload(DOM.fileInputLost, DOM.dropzoneLost, DOM.previewBoxLost, DOM.previewImgLost, DOM.removeImgLost);
        setupImageUpload(DOM.fileInputFound, DOM.dropzoneFound, DOM.previewBoxFound, DOM.previewImgFound, DOM.removeImgFound);

        // --- 1. Lost Form Submission ---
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
                    contact_info: document.getElementById("lost-contact").value,
                    image_url: currentUploadedImage
                };

                try {
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.innerHTML = "<span>SCANNING &amp; SAVING...</span>";
                    }

                    const created = await window.CampusAPI.createLostItem(formData);
                    AppState.lostItems.unshift(created);
                    renderLostItems();
                    DOM.formLost.reset();
                    resetImageUpload(DOM.fileInputLost, DOM.dropzoneLost, DOM.previewBoxLost, DOM.previewImgLost);

                    // Targeted Heuristic Evaluation (exclude resolved items)
                    const targetMatches = [];
                    if (window.MatcherEngine && typeof window.MatcherEngine.evaluatePair === "function") {
                        const activeFound = AppState.foundItems.filter((f) => f.status !== "resolved");
                        for (const foundItem of activeFound) {
                            const evalResult = window.MatcherEngine.evaluatePair(created, foundItem);
                            if (evalResult.score >= 40) {
                                targetMatches.push({
                                    lost: created,
                                    found: foundItem,
                                    ...evalResult
                                });
                            }
                        }
                        targetMatches.sort((a, b) => b.score - a.score);
                    }

                    if (targetMatches.length > 0) {
                        openRadarAlertModal(targetMatches, "lost");
                    } else {
                        showToast("Lost report submitted! Scanning for potential matches...", "success");
                    }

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

        // --- 2. Found Form Submission ---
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
                    security_question: document.getElementById("found-security").value,
                    finder_contact: document.getElementById("found-contact").value,
                    image_url: currentUploadedImage
                };

                try {
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.innerHTML = "<span>SCANNING &amp; SAVING...</span>";
                    }

                    const created = await window.CampusAPI.createFoundItem(formData);
                    AppState.foundItems.unshift(created);
                    renderFoundItems();
                    DOM.formFound.reset();
                    resetImageUpload(DOM.fileInputFound, DOM.dropzoneFound, DOM.previewBoxFound, DOM.previewImgFound);

                    // Targeted Heuristic Evaluation (exclude resolved items)
                    const targetMatches = [];
                    if (window.MatcherEngine && typeof window.MatcherEngine.evaluatePair === "function") {
                        const activeLost = AppState.lostItems.filter((l) => l.status !== "resolved");
                        for (const lostItem of activeLost) {
                            const evalResult = window.MatcherEngine.evaluatePair(lostItem, created);
                            if (evalResult.score >= 40) {
                                targetMatches.push({
                                    lost: lostItem,
                                    found: created,
                                    ...evalResult
                                });
                            }
                        }
                        targetMatches.sort((a, b) => b.score - a.score);
                    }

                    if (targetMatches.length > 0) {
                        openRadarAlertModal(targetMatches, "found");
                    } else {
                        showToast("Found item logged safely! Thank you for your honesty.", "success");
                    }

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

        // --- 3. Filters: Search, Category, Location, and Status ---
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

        if (DOM.filterStatus) {
            DOM.filterStatus.addEventListener("change", (e) => {
                AppState.filterStatus = e.target.value;
                renderActiveFeeds();
            });
        }

        // --- 4. Event Delegation for "Mark as Resolved / Closed" Buttons ---
        document.addEventListener("click", async (e) => {
            const resolveBtn = e.target.closest(".btn-mark-resolved");
            if (resolveBtn) {
                const itemType = resolveBtn.getAttribute("data-item-type");
                const itemId = resolveBtn.getAttribute("data-id");
                const tableName = itemType === "lost" ? "lost_items" : "found_items";

                const confirmed = window.confirm("Mark this item as Recovered / Resolved? It will be archived and excluded from active match scans.");
                if (!confirmed) return;

                const originalLabel = resolveBtn.textContent;
                try {
                    resolveBtn.disabled = true;
                    resolveBtn.textContent = "CLOSING...";

                    await window.CampusAPI.updateItemStatus(tableName, itemId, "resolved");

                    const targetList = itemType === "lost" ? AppState.lostItems : AppState.foundItems;
                    const item = targetList.find((i) => i.id === itemId);
                    if (item) item.status = "resolved";

                    showToast("Case marked as Resolved / Returned!", "success");
                    renderActiveFeeds();
                    triggerMatchingScan();
                } catch (err) {
                    showToast(`Failed to update status: ${err.message}`, "error");
                    resolveBtn.disabled = false;
                    resolveBtn.textContent = originalLabel;
                }
            }
        });

        // --- 5. Event Delegation for Claim & Review Claims Buttons (found.html) ---
        if (DOM.gridFound) {
            DOM.gridFound.addEventListener("click", (e) => {
                const claimBtn = e.target.closest(".btn-claim-action");
                if (claimBtn) {
                    const itemId = claimBtn.getAttribute("data-claim-id");
                    openClaimModal(itemId);
                    return;
                }
                const reviewBtn = e.target.closest(".btn-review-claims");
                if (reviewBtn) {
                    const itemId = reviewBtn.getAttribute("data-review-id");
                    openClaimsReviewModal(itemId);
                }
            });
        }

        // --- 5b. Event Delegation inside Claims Review Modal ---
        if (DOM.claimsReviewList) {
            DOM.claimsReviewList.addEventListener("click", async (e) => {
                const approveBtn = e.target.closest(".btn-approve-claim");
                const rejectBtn = e.target.closest(".btn-reject-claim");

                if (approveBtn) {
                    const claimId = approveBtn.getAttribute("data-claim-id");
                    const itemId = approveBtn.getAttribute("data-item-id");
                    if (!window.confirm("Approve this claim and mark the item as Returned?")) return;

                    try {
                        approveBtn.disabled = true;
                        approveBtn.textContent = "APPROVING...";

                        await window.CampusAPI.updateClaimStatus(claimId, "approved");
                        await window.CampusAPI.updateItemStatus("found_items", itemId, "resolved");

                        const otherPending = AppState.claims.filter(
                            (c) => c.found_item_id === itemId && c.id !== claimId && c.status === "pending"
                        );
                        await Promise.all(
                            otherPending.map((c) => window.CampusAPI.updateClaimStatus(c.id, "rejected"))
                        );

                        AppState.claims.forEach((c) => {
                            if (c.id === claimId) c.status = "approved";
                            else if (c.found_item_id === itemId && c.status === "pending") c.status = "rejected";
                        });
                        const item = AppState.foundItems.find((i) => i.id === itemId);
                        if (item) item.status = "resolved";

                        showToast("Claim approved and item marked as Returned!", "success");
                        renderActiveFeeds();
                        triggerMatchingScan();
                        if (item) renderClaimsReviewList(item);
                    } catch (err) {
                        showToast(`Failed to approve claim: ${err.message}`, "error");
                        approveBtn.disabled = false;
                        approveBtn.textContent = "✓ Approve & Mark Returned";
                    }
                } else if (rejectBtn) {
                    const claimId = rejectBtn.getAttribute("data-claim-id");
                    const itemId = rejectBtn.getAttribute("data-item-id");

                    try {
                        rejectBtn.disabled = true;
                        rejectBtn.textContent = "REJECTING...";

                        await window.CampusAPI.updateClaimStatus(claimId, "rejected");
                        const targetClaim = AppState.claims.find((c) => c.id === claimId);
                        if (targetClaim) targetClaim.status = "rejected";

                        showToast("Claim marked as rejected.", "info");
                        renderFoundItems();
                        const item = AppState.foundItems.find((i) => i.id === itemId);
                        if (item) renderClaimsReviewList(item);
                    } catch (err) {
                        showToast(`Failed to reject claim: ${err.message}`, "error");
                        rejectBtn.disabled = false;
                        rejectBtn.textContent = "✕ Reject";
                    }
                }
            });
        }

        // --- 6. Event Delegation for "Claim from Instant Radar Alert" ---
        document.addEventListener("click", (e) => {
            const radarClaimBtn = e.target.closest(".btn-claim-from-radar");
            if (radarClaimBtn) {
                const foundId = radarClaimBtn.getAttribute("data-found-id");
                closeRadarAlertModal();
                if (window.location.pathname.includes("lost.html")) {
                    window.location.href = `found.html?claim=${foundId}`;
                } else {
                    openClaimModal(foundId);
                }
            }
        });

        // --- 7. Modal Close Triggers ---
        if (DOM.radarModalCloseBtn) DOM.radarModalCloseBtn.addEventListener("click", closeRadarAlertModal);
        if (DOM.radarModalDismissBtn) DOM.radarModalDismissBtn.addEventListener("click", closeRadarAlertModal);
        if (DOM.radarAlertModal) {
            DOM.radarAlertModal.addEventListener("click", (e) => {
                if (e.target === DOM.radarAlertModal) closeRadarAlertModal();
            });
        }

        if (DOM.modalCloseBtn) DOM.modalCloseBtn.addEventListener("click", closeClaimModal);
        if (DOM.claimModal) {
            DOM.claimModal.addEventListener("click", (e) => {
                if (e.target === DOM.claimModal) closeClaimModal();
            });
        }

        if (DOM.claimsReviewCloseBtn) DOM.claimsReviewCloseBtn.addEventListener("click", closeClaimsReviewModal);
        if (DOM.claimsReviewModal) {
            DOM.claimsReviewModal.addEventListener("click", (e) => {
                if (e.target === DOM.claimsReviewModal) closeClaimsReviewModal();
            });
        }

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                if (DOM.radarAlertModal && !DOM.radarAlertModal.hasAttribute("hidden")) {
                    closeRadarAlertModal();
                } else if (DOM.claimsReviewModal && !DOM.claimsReviewModal.hasAttribute("hidden")) {
                    closeClaimsReviewModal();
                } else if (DOM.claimModal && !DOM.claimModal.hasAttribute("hidden")) {
                    closeClaimModal();
                }
            }
        });

        // --- 8. Claim Form Submission ---
        if (DOM.claimForm) {
            DOM.claimForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const item = AppState.selectedClaimItem;
                const answer = DOM.claimAnswer ? DOM.claimAnswer.value.trim() : "";
                const contact = DOM.claimContact ? DOM.claimContact.value.trim() : "";
                const submitBtn = DOM.claimForm.querySelector('button[type="submit"]');
                const originalBtnText = submitBtn ? submitBtn.innerHTML : "";

                if (!item || !answer || !contact) {
                    showToast("Please provide both an answer and your contact info.", "error");
                    return;
                }

                try {
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.innerHTML = "<span>SUBMITTING CLAIM...</span>";
                    }

                    const createdClaim = await window.CampusAPI.submitClaim({
                        found_item_id: item.id,
                        answer,
                        claimant_contact: contact
                    });

                    if (createdClaim) {
                        AppState.claims.unshift(createdClaim);
                        renderFoundItems();
                    }

                    showToast("Claim proof submitted! Finder / Campus Security can now review your answer.", "success");
                    closeClaimModal();
                } catch (err) {
                    showToast(`Failed to submit claim: ${err.message}`, "error");
                } finally {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = originalBtnText;
                    }
                }
            });
        }

        // --- 9. Matching Engine Refresh Trigger ---
        if (DOM.btnRunMatching) {
            DOM.btnRunMatching.addEventListener("click", () => {
                triggerMatchingScan();
                showToast("Match scan refreshed!", "info");
            });
        }
    }

    /**
     * Runs the heuristic matching scan across all active items and renders into container
     */
    function triggerMatchingScan() {
        if (!DOM.matchesContainer) return;

        if (window.MatcherEngine && typeof window.MatcherEngine.findMatches === "function") {
            const matches = window.MatcherEngine.findMatches(AppState.lostItems, AppState.foundItems);
            window.MatcherEngine.renderMatches(matches, DOM.matchesContainer);
        }
    }

    /* ------------------------------------------------------------------------
       8. INITIALIZATION LIFECYCLE
       ------------------------------------------------------------------------ */
    async function initApp() {
        attachEventListeners();

        if (!DOM.gridLost && !DOM.gridFound && !DOM.matchesContainer) {
            return;
        }

        try {
            const [lost, found, claims] = await Promise.all([
                window.CampusAPI.fetchLostItems(),
                window.CampusAPI.fetchFoundItems(),
                window.CampusAPI.fetchClaims()
            ]);

            AppState.lostItems = lost;
            AppState.foundItems = found;
            AppState.claims = claims;
        } catch (err) {
            console.error("Initialization failed, loading offline fallback:", err);
            AppState.lostItems = window.CampusAPI.getFallbackLostItems();
            AppState.foundItems = window.CampusAPI.getFallbackFoundItems();
            AppState.claims = window.CampusAPI.getFallbackClaims();
            showToast("Failed to reach server. Running in offline fallback mode.", "error");
        }

        renderActiveFeeds();
        triggerMatchingScan();

        // Auto-open claim modal if URL contains ?claim=uuid (after items are loaded)
        const urlParams = new URLSearchParams(window.location.search);
        const claimParamId = urlParams.get("claim");
        if (claimParamId && DOM.pageType === "found") {
            openClaimModal(claimParamId);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initApp);
    } else {
        initApp();
    }

    window.CampusApp = {
        triggerMatchingScan,
        openRadarAlertModal
    };

})();
