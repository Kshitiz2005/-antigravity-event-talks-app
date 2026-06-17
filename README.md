# BigQuery Release Notes Hub & Broadcaster

A sleek, responsive, and modern web application built using Python Flask and vanilla web technologies to fetch, track, filter, and broadcast official Google Cloud BigQuery release notes.

## 🚀 Features

*   **Live Parsing & Structuring:** Automatically fetches the official Atom XML feed, parses updates, and splits daily release notes into distinct, category-labeled cards (Features, Announcements, Issues, Changes, Breaking).
*   **Performance Caching:** Saves parsed feeds into a local JSON cache (`releases_cache.json`) to guarantee instant startup and eliminate network request delays.
*   **Category Filtering & Search:** Filter updates using interactive tags or search keywords (e.g. `Gemini`, `CDC`, `UDF`) in real time.
*   **One-Click Broadcasting:** Dynamic modal composer that auto-generates structured tweets about any selected update (fitted to X's 280-character limit, complete with documentation links and relevant hashtags).
*   **Aesthetic UI:** Premium dark-themed visual design incorporating CSS glows, glassmorphism, responsive grid structures, loading skeleton overlays, and micro-animations.

---

## 🛠️ Tech Stack

*   **Backend:** Python 3, Flask, ElementTree (standard XML library)
*   **Frontend:** Vanilla HTML5, Vanilla CSS3 (custom layouts & animations), Vanilla ES6+ JavaScript

---

## 📁 Project Structure

```text
bigquery-release-notes/
├── app.py                  # Flask application & XML feed parser
├── releases_cache.json     # Local database cache for feeds (auto-generated)
├── .gitignore              # Ignored files configuration
├── templates/
│   └── index.html          # Semantic HTML user interface
└── static/
    ├── css/
    │   └── styles.css      # Core styles, variables, transitions & glows
    └── js/
        └── main.js         # API interface, filter actions & tweet intent composer
```

---

## 🏁 Getting Started

### Prerequisites

*   Python 3.x installed on your machine.
*   `pip` package manager.

### Installation & Run

1. Navigate to the project directory:
   ```bash
   cd bigquery-release-notes
   ```

2. Install dependencies:
   ```bash
   pip install flask
   ```

3. Run the Flask application:
   ```bash
   python app.py
   ```

4. Open your browser and navigate to:
   ```text
   http://127.0.0.1:5000
   ```

---

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.
