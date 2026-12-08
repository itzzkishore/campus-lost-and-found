<div align="center">

<img src="assets/banner.svg" alt="Campus Lost & Found | Intelligent Matching Engine" width="100%">

<br><br>

<h1>🔍 Campus Lost &amp; Found | Intelligent Matching Engine</h1>

<p>
  <strong>A serverless, heuristic-powered campus recovery portal that matches lost &amp; found items in real time and locks handovers behind anti-fraud verification.</strong>
</p>

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_Site-00f0ff?style=for-the-badge&logo=googlechrome&logoColor=white)](https://itzzkishore.github.io/campus-lost-and-found/)
[![GitHub Pages](https://img.shields.io/badge/Hosted_On-GitHub_Pages-222222?style=for-the-badge&logo=github&logoColor=white)](https://pages.github.com/)
[![Supabase](https://img.shields.io/badge/Backend-Supabase_PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla_ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![CSS3](https://img.shields.io/badge/CSS3-Grid_%26_Flexbox-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![License](https://img.shields.io/badge/License-MIT-ff007f?style=for-the-badge)](./README.md#-contributing--license)

<p>
  <a href="https://itzzkishore.github.io/campus-lost-and-found/">Live Demo</a> •
  <a href="#-key-features">Features</a> •
  <a href="#-system-architecture">Architecture</a> •
  <a href="#-matching-engine-algorithm">Algorithm</a> •
  <a href="#-quick-setup--deployment">Quick Start</a>
</p>

<br>

![App Preview](assets/preview.png)

</div>

---

## ✨ Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔀 Dual Reporting Portals</h3>
      Dedicated, distraction-free workflows for <strong>Lost Items</strong> (<code>lost.html</code>) and <strong>Found Items</strong> (<code>found.html</code>), routed from a clean landing portal (<code>index.html</code>).
    </td>
    <td width="50%" valign="top">
      <h3>🧠 Heuristic Matching Engine</h3>
      Scores every active Lost ↔ Found pair (0–100%) in real time using weighted Category, Campus Zone Proximity, and Jaccard Keyword Similarity.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⚡ Instant Match Alert Modal</h3>
      Immediately cross-checks newly submitted reports against active records and surfaces matches scoring <code>&ge; 40%</code> with one-click claim links.
    </td>
    <td width="50%" valign="top">
      <h3>🛡️ Anti-Fraud Claim Verification</h3>
      Finders attach a mandatory Security Ownership Question and handover desk; claimants submit proof to <code>claims</code> for in-app approval or rejection.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📷 Client-Side Photo Compression</h3>
      Drag-and-drop upload validates JPG/PNG/WEBP files (&le; 5 MB) and compresses photos via HTML5 <code>&lt;canvas&gt;</code> before persisting.
    </td>
    <td width="50%" valign="top">
      <h3>🔄 Status Lifecycle &amp; Offline Fallback</h3>
      Marks returned items as <code>resolved</code> to exclude them from active scans, and gracefully falls back to <code>sessionStorage</code> seed data when offline.
    </td>
  </tr>
</table>

---

## 🏛️ System Architecture

```mermaid
flowchart TB
    classDef client fill:#120924,stroke:#ff007f,stroke-width:2px,color:#ffffff
    classDef controller fill:#1a1136,stroke:#00f0ff,stroke-width:2px,color:#ffffff
    classDef supabase fill:#071f1a,stroke:#3ECF8E,stroke-width:2px,color:#ffffff
    classDef db fill:#0d1b2a,stroke:#ffb703,stroke-width:2px,color:#ffffff

    subgraph ClientLayer["🌐 Browser / Client Layer (GitHub Pages)"]
        direction TB
        PAGES["index.html • lost.html • found.html"]:::client
        APP["js/app.js<br/>State Controller, DOM Events, Canvas Compression"]:::controller
        MATCH["js/matcher.js<br/>Tokenizer, Jaccard &amp; Zone Scoring"]:::controller
        API["js/api.js + js/config.js<br/>CampusAPI &amp; Offline Fallback"]:::controller

        PAGES --> APP
        APP --> MATCH
        APP --> API
    end

    subgraph SupabaseLayer["☁️ Supabase Cloud Backend"]
        direction TB
        GATEWAY["PostgREST API + Row-Level Security (RLS)"]:::supabase
        T1[("lost_items")]:::db
        T2[("found_items")]:::db
        T3[("claims")]:::db

        GATEWAY --> T1
        GATEWAY --> T2
        GATEWAY --> T3
    end

    API -- "HTTPS / REST (SELECT, INSERT, UPDATE)" --> GATEWAY
```

---

## 📐 Matching Engine Algorithm

The matching engine (`js/matcher.js`) filters out `resolved` items and evaluates every active `(lost, found)` pair using a 3-factor weighted heuristic formula:

$$\text{Confidence Score} = \min\Big(100,\; S_{\text{category}} + S_{\text{location}} + S_{\text{keywords}}\Big)$$

| Heuristic Factor | Weight | Scoring Breakdown |
| :--- | :---: | :--- |
| **1. Category Compatibility** ($S_{\text{category}}$) | **35%** | **35 pts** for an exact category match; **0 pts** for mismatched categories. |
| **2. Campus Zone Proximity** ($S_{\text{location}}$) | **25%** | **25 pts** for the exact same campus zone; **15 pts** for adjacent clusters (e.g., *Tech Block* ↔ *Science Block*); **0 pts** otherwise. |
| **3. Jaccard Keyword Similarity** ($S_{\text{keywords}}$) | **40%** | Titles are weighted 2×, lowercased, punctuation-stripped, and filtered against an $O(1)$ `Set` of English stop words before scoring. |

### Jaccard Similarity Coefficient

$$J(A, B) = \frac{|A \cap B|}{|A \cup B|} \qquad \text{where} \qquad S_{\text{keywords}} = \text{round}\big(J(A, B) \times 40\big)$$

Pairs with a total score **$\ge 40\%$** are flagged as candidate matches and ranked descending by confidence score.

---

## 📁 Directory Structure

<details>
<summary><strong>Click to expand project file tree</strong></summary>

```text
Campus Lost & Found Matching Engine/
│
├── index.html                  # Landing page portal selector (Lost vs. Found)
├── lost.html                   # Lost item reporting, match results & directory
├── found.html                  # Found item reporting, claim modal & claims review modal
├── supabase_schema.sql         # PostgreSQL DDL (lost_items, found_items, claims) & RLS
├── README.md                   # Project documentation
├── .gitignore                  # Ignored OS and editor metadata
│
├── assets/
│   └── banner.svg              # Custom dark-mode SVG hero banner
│
├── css/
│   └── styles.css              # Design tokens, glass HUD cards, Grid/Flexbox & modals
│
├── js/
│   ├── config.js               # Supabase URL, anon key & client initialization
│   ├── api.js                  # Async REST CRUD queries & sessionStorage fallback
│   ├── matcher.js              # Stop-word removal, Jaccard similarity & scoring engine
│   └── app.js                  # DOM delegation, Canvas image compression & state controller
│
└── screenshots/                # Desktop UI captures for documentation
```

</details>

---

## 🚀 Quick Setup & Deployment

### 1. Clone & Run Locally
```bash
git clone https://github.com/itzzkishore/campus-lost-and-found.git
cd campus-lost-and-found
python -m http.server 8000
```
Open `http://localhost:8000` in your browser.

### 2. Connect Your Supabase Backend

<details>
<summary><strong>Click to expand Supabase SQL &amp; API setup steps</strong></summary>

1. Create a free project at [Supabase](https://supabase.com/).
2. Open **SQL Editor → New Query**, paste the full contents of [`supabase_schema.sql`](./supabase_schema.sql), and click **Run** to create `lost_items`, `found_items`, `claims`, and their RLS policies.
3. Go to **Project Settings → API** and copy your **Project URL** and **anon public key** into `js/config.js`:

```javascript
const SUPABASE_CONFIG = {
    SUPABASE_URL: "https://<your-project-ref>.supabase.co",
    SUPABASE_ANON_KEY: "<your-anon-public-key>"
};
```

</details>

> [!NOTE]
> **Automatic Offline Fallback:** If Supabase credentials are missing or the database is unreachable, `js/api.js` automatically switches to `sessionStorage` with built-in sample items so all UI, matching, and claim flows continue working without errors.

> [!TIP]
> **Zero-Config GitHub Pages Hosting:** Push to `main`, navigate to **Settings → Pages**, select the `main` branch (`/` root), and click **Save**—no build step or bundler is required.

---

## 🛠️ Tech Stack

<div align="center">

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript_ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=for-the-badge&logo=github&logoColor=white)

</div>

---

## 🤝 Contributing & License

Contributions, bug reports, and feature suggestions are welcome—feel free to open an issue or submit a pull request.

Distributed under the **MIT License**.
