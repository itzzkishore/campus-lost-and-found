# Campus Lost & Found | Intelligent Matching Engine 🔍

[![GitHub Pages](https://img.shields.io/badge/Hosted_On-GitHub_Pages-blue?logo=github)](https://pages.github.com/)
[![Supabase](https://img.shields.io/badge/Backend-Supabase_PostgreSQL-green?logo=supabase)](https://supabase.com)
[![JavaScript](https://img.shields.io/badge/Frontend-Vanilla_ES6+-yellow?logo=javascript)](https://developer.mozilla.org/)
[![CSS3](https://img.shields.io/badge/Styles-CSS3_Grid_&_Flexbox-blue?logo=css3)](https://developer.mozilla.org/)

An intelligent, full-stack, rule-based matching engine designed for university campuses. It connects lost and found reports using weighted heuristic analysis, natural language keyword tokenization, and anti-fraud ownership verification.

---

## 🌟 Key Features

1. **Dual Entity Submissions**:
   - **Lost Item Reports**: Captures category, campus zone, description, and claimant contact info.
   - **Found Item Reports**: Integrates anti-fraud **Ownership Verification Questions** to prevent wrongful claims.
2. **Heuristic Matching Engine**:
   - Computes multi-factor match confidence scores (0% to 100%) in real time.
   - Leverages **Jaccard Similarity Coefficient** over NLP-tokenized keywords with stop-word elimination.
   - Detects location proximity across physical campus clusters.
3. **Live Campus Explorer Feed**:
   - Tabbed filtering for Lost vs. Found items.
   - Real-time client-side search across item titles, categories, and campus zones.
4. **Anti-Fraud Claim Verification**:
   - Interactive modal prompting claimants to answer the finder's security question before release.
5. **Decoupled Serverless Architecture**:
   - Hosted statically on **GitHub Pages** with live database persistence via **Supabase (PostgreSQL)** and automated offline fallback.

---

## 🏛️ System Architecture

```text
+--------------------------------------------------------------+
|                    Browser / Client Layer                   |
|                   (Hosted on GitHub Pages)                   |
|                                                              |
|   +-------------------+  +-------------------+               |
|   |  Report Lost Item |  | Report Found Item |               |
|   +---------+---------+  +---------+---------+               |
|             |                      |                         |
|             v                      v                         |
|   +------------------------------------------------------+   |
|   |         State Management & DOM Controller            |   |
|   |                     (app.js)                         |   |
|   +-------------------+------------------+---------------+   |
|                       |                  |                   |
|                       v                  v                   |
|             +-------------------+  +-------------------+     |
|             |   Matching Engine |  |  Data Access API  |     |
|             |    (matcher.js)   |  |     (api.js)      |     |
|             +-------------------+  +---------+---------+     |
+----------------------------------------------|---------------+
                                               | HTTPS / REST
                                               v
                             +---------------------------------+
                             |        Supabase Platform        |
                             |   PostgREST + Row-Level Security|
                             |  +---------------------------+  |
                             |  |   PostgreSQL Database     |  |
                             |  |   - lost_items table      |  |
                             |  |   - found_items table     |  |
                             |  +---------------------------+  |
                             +---------------------------------+
```

---

## 📐 The Matching Engine Algorithm

The engine calculates match confidence using a 3-factor weighted heuristic equation:

$$\text{Confidence Score} = S_{\text{category}} (35\%) + S_{\text{location}} (25\%) + S_{\text{keywords}} (40\%)$$

### 1. Category Compatibility ($S_{\text{category}} \le 35\text{ pts}$)
- Exact match between lost and found categories yields **35 points**.
- Incompatible categories receive **0 points** (e.g., an umbrella cannot match an electronics item).

### 2. Location Proximity ($S_{\text{location}} \le 25\text{ pts}$)
- Identical campus zone: **25 points**.
- Adjacent campus zone cluster (e.g., Tech Block & Computer Labs $\leftrightarrow$ Science Block): **15 points**.
- Unrelated locations: **0 points**.

### 3. Jaccard Keyword Similarity ($S_{\text{keywords}} \le 40\text{ pts}$)
1. Text is normalized: lowercased, punctuation stripped, and split into tokens.
2. English stop words (*the, a, is, in, at, with...*) are filtered out using an $\mathcal{O}(1)$ lookup `Set`.
3. The **Jaccard Similarity Coefficient** evaluates token overlap:
   $$J(A, B) = \frac{|A \cap B|}{|A \cup B|}$$
4. Points awarded: $\text{round}(J(A, B) \times 40)$.

Pairs scoring $\ge 40\%$ are rendered with match badges and diagnostic reasons.

---

## 📁 Directory Structure

```text
Campus Lost & Found Matching Engine/
│
├── index.html              # Semantic HTML5 UI skeleton
├── supabase_schema.sql     # PostgreSQL DDL & Row-Level Security (RLS)
├── README.md               # Complete project documentation & viva guide
├── .gitignore              # Ignored local files
│
├── css/
│   └── styles.css          # Design tokens, CSS Grid, Flexbox, & Modals
│
└── js/
    ├── config.js           # Supabase credentials & client initialization
    ├── api.js              # Asynchronous CRUD queries (fetch & insert)
    ├── matcher.js          # Heuristic scoring & Jaccard similarity algorithm
    └── app.js              # DOM operations, event delegation, & state controller
```

---

## 🚀 Quick Setup & Deployment

### 1. Run Locally
Simply open `index.html` in any modern web browser:
```bash
# Optional: use Python or VS Code Live Server
python -m http.server 8000
```

### 2. Connect Supabase Database
1. Go to [Supabase](https://supabase.com) and create a free project.
2. Open **SQL Editor**, paste the contents of `supabase_schema.sql`, and click **Run**.
3. In **Project Settings -> API**, copy your **Project URL** and **anon public key**.
4. Paste them into `js/config.js`:
   ```javascript
   const SUPABASE_CONFIG = {
       SUPABASE_URL: "https://<your-project-ref>.supabase.co",
       SUPABASE_ANON_KEY: "<your-anon-key>"
   };
   ```

### 3. Deploy to GitHub Pages (Free Hosting)
```bash
git init
git add .
git commit -m "Initial commit: Campus Lost & Found Matching Engine"
git branch -M main
git remote add origin https://github.com/<your-username>/campus-lost-and-found.git
git push -u origin main
```
1. Go to your repository on GitHub.
2. Navigate to **Settings** -> **Pages**.
3. Under **Branch**, select `main` and root `/`, then click **Save**.
4. Your site will be live at `https://<your-username>.github.io/campus-lost-and-found/`!

---

## 🎓 Viva Defense / Presentation Quick Reference

| Viva Question | Concise Answer |
| :--- | :--- |
| **Why use UUIDs instead of auto-incrementing IDs?** | Avoids enumeration scraping attacks, enables client-side unique ID generation without database lock contention. |
| **Why is the public anon key safe in frontend code?** | Supabase enforces Row-Level Security (RLS) in PostgreSQL; our policies only permit `SELECT` and `INSERT`, blocking unauthorized updates or deletes. |
| **Why Jaccard Similarity instead of `.includes()`?** | `.includes()` requires exact substring matches and fails on variations in word order or extra adjectives; Jaccard compares token sets symmetrically. |
| **What is Event Delegation in `app.js`?** | Attaching a single listener to the parent card grid (`e.target.closest`) to handle dynamic buttons without memory leaks. |
| **Why load script tags before `</body>`?** | Ensures the DOM is fully constructed before JavaScript queries elements, eliminating null reference errors and speeding up FCP. |

