<div align="center">

<img src="assets/banner.svg" alt="Campus Lost & Found Matching Engine Banner" width="100%">

<br><br>

[![Live Site](https://img.shields.io/badge/Live_Site-GitHub_Pages-00f0ff?style=for-the-badge&logo=github&logoColor=white)](https://itzzkishore.github.io/campus-lost-and-found/)
[![Backend](https://img.shields.io/badge/Backend-Supabase_PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![HTML5](https://img.shields.io/badge/HTML5-Multi--Page-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-Grid_%26_Flexbox-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![Build](https://img.shields.io/badge/Build-Zero_Dependencies-ff007f?style=for-the-badge)](https://github.com/itzzkishore/campus-lost-and-found)

<p>
  <a href="#-key-features">Features</a> •
  <a href="#-system-architecture">Architecture</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-configuration">Configuration</a> •
  <a href="#-roadmap">Roadmap</a>
</p>

</div>

---

Campus lost-and-found workflows usually break down across scattered chat groups and unindexed notice boards, leaving students guessing where to look and making found items vulnerable to false claims. **Campus Lost & Found Matching Engine** solves both problems with a zero-build static web app that scores Lost ↔ Found pairs in real time using weighted heuristics and locks item handovers behind an owner-verification workflow.

---

## ✨ Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>🔀 Dual Reporting Portals</strong><br>
      Separate, focused workflows for missing items (<code>lost.html</code>) and recovered items (<code>found.html</code>), launched from a clean portal selector (<code>index.html</code>).
    </td>
    <td width="50%" valign="top">
      <strong>🧠 Weighted Heuristic Matching</strong><br>
      Cross-checks every active Lost and Found item using Category (35%), Campus Zone Proximity (25%), and Jaccard Keyword Similarity (40%).
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>⚡ Instant Match Alert Modal</strong><br>
      Immediately evaluates new submissions against opposite active records and pops up matches scoring <code>&ge; 40%</code> with direct claim links.
    </td>
    <td width="50%" valign="top">
      <strong>🛡️ Anti-Fraud Claim &amp; Review Flow</strong><br>
      Founders set a Security Ownership Question and handover desk; claimants submit proof to <code>claims</code>, and reviewers approve or reject claims in-app.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>📷 Client-Side Photo Compression</strong><br>
      Drag-and-drop image upload validates JPG/PNG/WEBP files (&le; 5 MB) and downscales via HTML5 <code>&lt;canvas&gt;</code> to lightweight JPEG Base64 strings.
    </td>
    <td width="50%" valign="top">
      <strong>🔄 Status Lifecycle &amp; Offline Fallback</strong><br>
      Marks recovered items as <code>resolved</code> to exclude them from future scans, and falls back to <code>sessionStorage</code> seed data if the network is unavailable.
    </td>
  </tr>
</table>

---

## 🏛️ System Architecture

```mermaid
flowchart LR
    subgraph Client["Browser Client (GitHub Pages)"]
        UI["index.html / lost.html / found.html"]
        APP["js/app.js<br/>State, DOM, Image Compression, Modals"]
        MATCH["js/matcher.js<br/>Tokenizer, Jaccard &amp; Zone Scoring"]
        API["js/api.js + js/config.js<br/>CampusAPI &amp; Supabase Client"]
        FALLBACK["sessionStorage<br/>Offline Seed Fallback"]

        UI --> APP
        APP --> MATCH
        APP --> API
        API -. "On network failure" .-> FALLBACK
    end

    subgraph Supabase["Supabase Backend (PostgreSQL + PostgREST)"]
        LOST[("lost_items")]
        FOUND[("found_items")]
        CLAIMS[("claims")]
    end

    API -- "HTTPS SELECT / INSERT / UPDATE" --> LOST
    API -- "HTTPS SELECT / INSERT / UPDATE" --> FOUND
    API -- "HTTPS SELECT / INSERT / UPDATE" --> CLAIMS
```

---

## 🚀 Quick Start

### Prerequisites
- Any modern web browser (Chrome, Edge, Firefox)
- **Python 3** (or VS Code Live Server) for running a local static server
- A free [Supabase](https://supabase.com/) project for live PostgreSQL persistence

### 1. Clone the Repository
```bash
git clone https://github.com/itzzkishore/campus-lost-and-found.git
cd campus-lost-and-found
```

### 2. Provision the Supabase Database
> [!IMPORTANT]
> Run the SQL schema before testing live database writes. The script uses `IF NOT EXISTS` and `DROP POLICY IF EXISTS` so it is safe to run multiple times.

1. Open your project in the **Supabase Dashboard** → **SQL Editor**.
2. Paste the contents of [`supabase_schema.sql`](./supabase_schema.sql) and click **Run**.
3. Copy your **Project URL** and **anon public key** from **Project Settings → API** into `js/config.js`.

### 3. Run Locally
```bash
python -m http.server 8000
```
Open `http://localhost:8000` in your browser.

> [!NOTE]
> If Supabase is unreachable or unconfigured, `CampusAPI` automatically falls back to `sessionStorage` with built-in sample items (`INITIAL_SEED_LOST` / `INITIAL_SEED_FOUND`) so the UI remains testable offline.

---

## 💻 Usage & Examples

### Scoring Formula (`js/matcher.js`)
Every active Lost ↔ Found pair (`status !== "resolved"`) is scored from `0` to `100` in `MatcherEngine.evaluatePair(lost, found)`:

| Signal | Max Points | Rule |
| :--- | :---: | :--- |
| **Category Match** | `35` | `35` if `lost.category === found.category`, else `0` |
| **Location Proximity** | `25` | `25` for identical zone; `15` for adjacent campus clusters (`LOCATION_CLUSTERS`) |
| **Keyword Similarity** | `40` | `Math.round(J(A, B) * 40)` over stop-word-filtered tokens with 2× title weight |

Pairs scoring **`>= 40%`** are surfaced by `MatcherEngine.findMatches()`:

```javascript
// Evaluate all active lost & found pairs (default threshold: 40%)
const matches = window.MatcherEngine.findMatches(lostItems, foundItems, 40);

// Inspect top match breakdown
console.log(matches[0].score);     // e.g. 92
console.log(matches[0].breakdown); // { category: 35, location: 25, keywords: 32 }
console.log(matches[0].reasons);   // ["Exact Category Match (Electronics)", ...]
```

### Submitting a Claim (`js/api.js`)
```javascript
await window.CampusAPI.submitClaim({
    found_item_id: item.id,
    answer: "Naruto wallpaper with a cracked corner",
    claimant_contact: "student@campus.edu"
});
```

---

## 📁 Project Structure

<details>
<summary>Click to expand annotated directory tree</summary>

```text
Campus Lost & Found Matching Engine/
├── index.html                  # Landing page portal selector (Lost vs. Found)
├── lost.html                   # Lost item submission form, matcher results & directory
├── found.html                  # Found item form, claim modal & claims review modal
├── supabase_schema.sql         # PostgreSQL DDL (lost_items, found_items, claims) & RLS
├── README.md                   # Project documentation
├── assets/
│   └── banner.svg              # Custom dark-mode SVG hero banner
├── css/
│   └── styles.css              # Design tokens, glass HUD cards, responsive grids & modals
├── js/
│   ├── config.js               # Supabase credentials & client initialization
│   ├── api.js                  # Async Supabase REST wrapper & sessionStorage fallback
│   ├── matcher.js              # Tokenizer, Jaccard similarity & heuristic scoring engine
│   └── app.js                  # State management, Canvas compression, filters & modals
└── screenshots/                # Desktop UI captures for documentation
```

</details>

---

## ⚙️ Configuration

Client-side settings are defined directly in [`js/config.js`](./js/config.js), [`js/app.js`](./js/app.js), and [`js/matcher.js`](./js/matcher.js) (no `.env` file or bundler required):

| Variable | Description | Default | Required |
| :--- | :--- | :--- | :---: |
| `SUPABASE_CONFIG.SUPABASE_URL` | Root URL of your Supabase project (`js/config.js`) | Configured project URL | Yes (for live DB) |
| `SUPABASE_CONFIG.SUPABASE_ANON_KEY` | Public `anon` JWT key for Supabase REST (`js/config.js`) | Configured `anon` key | Yes (for live DB) |
| `MAX_RAW_FILE_BYTES` | Maximum raw upload size before Canvas compression (`js/app.js`) | `5 * 1024 * 1024` (5 MB) | No |
| `ALLOWED_IMAGE_TYPES` | Permitted MIME types for item photos (`js/app.js`) | `image/jpeg`, `image/png`, `image/webp` | No |
| `minThreshold` | Minimum confidence score (%) to flag a match (`js/matcher.js`) | `40` | No |

> [!TIP]
> All HTML pages enforce a strict `Content-Security-Policy` `<meta>` tag. If you move your Supabase project to a new URL, update both `js/config.js` and the `connect-src` / `img-src` directives in `index.html`, `lost.html`, and `found.html`.

---

## 🗺️ Roadmap

- [ ] **Campus Authentication & Strict RLS:** Integrate Supabase Auth (`@college.edu` login) with `user_id` ownership policies so only item owners/finders can view private contacts or approve claims.
- [ ] **Supabase Storage Buckets:** Offload compressed item photos from PostgreSQL `TEXT` columns to a dedicated Storage bucket.
- [ ] **Temporal Scoring:** Wire `incident_date` into the HTML forms and factor date proximity into `MatcherEngine.evaluatePair()`.
