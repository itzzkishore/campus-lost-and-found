/**
 * ============================================================================
 * CAMPUS LOST & FOUND MATCHING ENGINE - HEURISTIC SCORING ALGORITHM
 * Phase 5: Multi-Factor Heuristic Matching, Tokenization & Jaccard Similarity
 * ============================================================================
 *
 * HOW THE ALGORITHM WORKS:
 * For every Lost Item and Found Item pair, we compute a composite similarity
 * score (0% to 100%) based on 3 weighted heuristics:
 *
 * 1. Category Match (Weight: 35%)
 *    - Exact match = 35 pts
 *    - Incompatible categories = 0 pts (Hard Gate: if categories differ completely,
 *      items are rarely the same, though compatible categories can share partial score).
 *
 * 2. Location Proximity (Weight: 25%)
 *    - Exact campus zone match = 25 pts
 *    - Related / adjacent zones (e.g. Labs <-> Tech Block) = 15 pts
 *    - Different zones = 0 pts
 *
 * 3. Textual & Keyword Similarity (Weight: 40%)
 *    - Extracts titles & descriptions, strips English stop words ("the", "a", "in").
 *    - Performs token normalization (lowercasing, punctuation stripping).
 *    - Computes token overlap using Jaccard Similarity Coefficient:
 *      J(A, B) = |A ∩ B| / |A ∪ B|
 *    - Awards up to 40 pts proportional to overlap.
 *
 * Candidates scoring >= 40% are flagged as Potential Matches.
 */

(function () {
    "use strict";

    // Set of common English stop words to ignore during keyword extraction
    const STOP_WORDS = new Set([
        "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
        "any", "are", "as", "at", "be", "because", "been", "before", "being", "below",
        "between", "both", "but", "by", "could", "did", "do", "does", "doing", "down",
        "during", "each", "few", "for", "from", "further", "had", "has", "have", "having",
        "he", "her", "here", "hers", "herself", "him", "himself", "his", "how", "i",
        "if", "in", "into", "is", "it", "its", "itself", "just", "me", "more", "most",
        "my", "myself", "no", "nor", "not", "now", "of", "off", "on", "once", "only",
        "or", "other", "our", "ours", "ourselves", "out", "over", "own", "same", "she",
        "should", "so", "some", "such", "than", "that", "the", "their", "theirs", "them",
        "themselves", "then", "there", "these", "they", "this", "those", "through", "to",
        "too", "under", "until", "up", "very", "was", "we", "were", "what", "when",
        "where", "which", "while", "who", "whom", "why", "with", "would", "you", "your",
        "yours", "yourself", "yourselves"
    ]);

    // Campus location proximity clusters (zones physically adjacent or related)
    const LOCATION_CLUSTERS = [
        ["Tech Block / Computer Labs", "Science & Engineering Block"],
        ["Central Library", "Main Cafeteria / Canteen"],
        ["Sports Complex / Ground", "Hostel / Dormitory Area"]
    ];

    /**
     * Splits text into normalized, unique, meaningful keyword tokens.
     * 1. Converts to lowercase.
     * 2. Replaces punctuation with whitespace.
     * 3. Filters out tokens with length < 2 or present in STOP_WORDS.
     *
     * @param {string} text - Raw input text
     * @returns {Set<string>} Set of cleaned token strings
     */
    function extractKeywords(text) {
        if (!text) return new Set();

        const words = text
            .toLowerCase()
            .replace(/[^\w\s]/g, " ") // Strip punctuation
            .split(/\s+/)             // Split on whitespace
            .filter((word) => word.length >= 2 && !STOP_WORDS.has(word));

        return new Set(words);
    }

    /**
     * Calculates the Jaccard Similarity Coefficient between two sets of keyword tokens:
     * J(A, B) = |A ∩ B| / |A ∪ B|
     *
     * @param {Set<string>} setA - Keywords from lost item
     * @param {Set<string>} setB - Keywords from found item
     * @returns {number} Value between 0.0 and 1.0
     */
    function computeJaccardSimilarity(setA, setB) {
        if (setA.size === 0 || setB.size === 0) return 0;

        let intersectionSize = 0;
        setA.forEach((token) => {
            if (setB.has(token)) {
                intersectionSize++;
            }
        });

        // Union size = |A| + |B| - |A ∩ B|
        const unionSize = setA.size + setB.size - intersectionSize;
        return unionSize === 0 ? 0 : intersectionSize / unionSize;
    }

    /**
     * Checks if two campus locations are in the same physical zone cluster.
     * @param {string} loc1 - First location
     * @param {string} loc2 - Second location
     * @returns {boolean} True if adjacent or closely related
     */
    function areLocationsAdjacent(loc1, loc2) {
        return LOCATION_CLUSTERS.some((cluster) => cluster.includes(loc1) && cluster.includes(loc2));
    }

    /**
     * Evaluates a single pair of Lost Item and Found Item.
     * Returns an object containing the numerical match score and diagnostic reasons.
     *
     * @param {Object} lost - A lost item record
     * @param {Object} found - A found item record
     * @returns {Object} { score: number, breakdown: Object, reasons: Array<string> }
     */
    function evaluatePair(lost, found) {
        let score = 0;
        const reasons = [];
        const breakdown = { category: 0, location: 0, keywords: 0 };

        // ---------------------------------------------------------
        // FACTOR 1: Category Compatibility (Max: 35 points)
        // ---------------------------------------------------------
        if (lost.category === found.category) {
            score += 35;
            breakdown.category = 35;
            reasons.push(`Exact Category Match (${lost.category})`);
        } else {
            // Category mismatch is a severe penalty in item identification
            reasons.push(`Different Categories (${lost.category} vs ${found.category})`);
        }

        // ---------------------------------------------------------
        // FACTOR 2: Location Proximity (Max: 25 points)
        // ---------------------------------------------------------
        if (lost.location === found.location) {
            score += 25;
            breakdown.location = 25;
            reasons.push(`Identical Location (${lost.location})`);
        } else if (areLocationsAdjacent(lost.location, found.location)) {
            score += 15;
            breakdown.location = 15;
            reasons.push(`Adjacent Campus Zones (${lost.location} & ${found.location})`);
        }

        // ---------------------------------------------------------
        // FACTOR 3: Title & Description Keywords (Max: 40 points)
        // ---------------------------------------------------------
        // Combine title (weighted 2x by repeating) and description
        const textLost = `${lost.title} ${lost.title} ${lost.description}`;
        const textFound = `${found.title} ${found.title} ${found.description}`;

        const tokensLost = extractKeywords(textLost);
        const tokensFound = extractKeywords(textFound);

        const jaccardScore = computeJaccardSimilarity(tokensLost, tokensFound);

        // Find intersecting tokens for explanation
        const sharedTokens = [];
        tokensLost.forEach((token) => {
            if (tokensFound.has(token)) sharedTokens.push(token);
        });

        const keywordPoints = Math.round(jaccardScore * 40);
        score += keywordPoints;
        breakdown.keywords = keywordPoints;

        if (sharedTokens.length > 0) {
            reasons.push(`Shared Keywords: "${sharedTokens.slice(0, 4).join('", "')}"`);
        }

        // Clamp total score between 0 and 100
        const finalScore = Math.min(100, Math.max(0, score));

        return {
            score: finalScore,
            breakdown,
            reasons,
            sharedTokens
        };
    }

    /**
     * Cross-examines all lost items against all found items.
     * Returns top ranked matches having score >= minThreshold.
     *
     * @param {Array} lostItems - All active lost items
     * @param {Array} foundItems - All active found items
     * @param {number} minThreshold - Minimum confidence percentage (Default: 40%)
     * @returns {Array} Sorted list of match candidates
     */
    function findMatches(lostItems, foundItems, minThreshold = 40) {
        if (!Array.isArray(lostItems) || !Array.isArray(foundItems)) return [];

        const matches = [];

        // Exclude resolved / returned items so they never trigger false active match alerts
        const activeLost = lostItems.filter((i) => i.status !== "resolved");
        const activeFound = foundItems.filter((i) => i.status !== "resolved");

        // O(N * M) cross-comparison: where N = active lost count, M = active found count
        for (let i = 0; i < activeLost.length; i++) {
            const lost = activeLost[i];

            for (let j = 0; j < activeFound.length; j++) {
                const found = activeFound[j];

                const evaluation = evaluatePair(lost, found);

                if (evaluation.score >= minThreshold) {
                    matches.push({
                        lost,
                        found,
                        score: evaluation.score,
                        breakdown: evaluation.breakdown,
                        reasons: evaluation.reasons,
                        sharedTokens: evaluation.sharedTokens
                    });
                }
            }
        }

        // Sort descending: highest confidence score first
        matches.sort((a, b) => b.score - a.score);

        return matches;
    }

    /**
     * Renders match candidate cards dynamically into the DOM container.
     *
     * @param {Array} matches - Candidate pairs from findMatches()
     * @param {HTMLElement} container - DOM container element
     */
    function renderMatches(matches, container) {
        if (!container) return;

        if (!matches || matches.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p class="empty-icon">🌱</p>
                    <p class="empty-title">No Strong Matches Detected</p>
                    <p class="empty-subtitle">Items currently in the system have insufficient keyword and category overlap. Check back as new reports arrive!</p>
                </div>
            `;
            return;
        }

        function escapeText(str) {
            if (!str) return "";
            return String(str)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        }

        container.innerHTML = matches.map((match) => {
            const scoreClass = match.score >= 75 ? "score-high" : match.score >= 50 ? "score-medium" : "score-low";
            const scoreEmoji = match.score >= 75 ? "🎯" : match.score >= 50 ? "⚡" : "🔎";

            return `
                <article class="match-card">
                    <div class="match-header">
                        <span class="match-score-badge ${scoreClass}">
                            ${scoreEmoji} ${match.score}% Match Confidence
                        </span>
                        <span style="font-size: 0.75rem; color: var(--text-muted);">
                            Heuristic Score
                        </span>
                    </div>

                    <div class="match-pair">
                        <div class="match-item-col" style="border-right: 1px solid var(--border-color); padding-right: 0.5rem;">
                            <span class="match-item-type" style="color: var(--lost-color);">LOST REPORT</span>
                            <span class="match-item-title">${escapeText(match.lost.title)}</span>
                            <span class="match-item-meta">📍 ${escapeText(match.lost.location)}</span>
                            <span class="match-item-meta">📁 ${escapeText(match.lost.category)}</span>
                        </div>

                        <div class="match-item-col" style="padding-left: 0.5rem;">
                            <span class="match-item-type" style="color: var(--found-color);">FOUND REPORT</span>
                            <span class="match-item-title">${escapeText(match.found.title)}</span>
                            <span class="match-item-meta">📍 ${escapeText(match.found.location)}</span>
                            <span class="match-item-meta">📁 ${escapeText(match.found.category)}</span>
                        </div>
                    </div>

                    <div class="match-reasons">
                        <strong>Match Factors:</strong> ${match.reasons.map(escapeText).join(" • ")}
                    </div>

                    <div class="match-actions">
                        <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 600;">
                            📦 Handover: <strong style="color: #fff;">${escapeText(match.found.finder_contact || "Campus Security Desk")}</strong>
                        </span>
                        <button type="button" class="btn btn-primary btn-found btn-claim-from-radar" data-found-id="${escapeText(match.found.id)}" style="padding: 0.45rem 0.9rem; font-size: 0.8rem;">
                            🛡️ Claim Found Item
                        </button>
                    </div>
                </article>
            `;
        }).join("");
    }

    // Expose engine to global window for consumption by app.js
    window.MatcherEngine = {
        extractKeywords,
        computeJaccardSimilarity,
        evaluatePair,
        findMatches,
        renderMatches
    };

})();
