# BigQuery Release Notes Explorer 🚀

[![Python Version](https://img.shields.io/badge/python-3.8%2B-blue.svg)](https://www.python.org)
[![Flask](https://img.shields.io/badge/flask-v3.0%2B-green.svg)](https://flask.palletsprojects.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A modern, fast, and feature-rich web application to parse, search, filter, and share Google Cloud BigQuery release notes. 

Google Cloud BigQuery release notes are published in an RSS/Atom feed. While rich in information, they can be difficult to search, filter, and share in real time. This project bridges that gap by providing a sleek, responsive timeline view, instant search, category filtering, caching, and Twitter/X integration.

🔗 **GitHub Repository:** [https://github.com/Abdullah-k0de/bigquery-release-notes-app](https://github.com/Abdullah-k0de/bigquery-release-notes-app)

---

## ✨ Features

* **⚡ Real-time timeline**: Displays release notes grouped by date with clear, clean HTML rendering.
* **🏷️ Smart Categorization & Filtering**: Parses update segments into categories (e.g., Features, Changes, Deprecations) with matching color-coded badges and instant filtering.
* **🔍 Instant Text Search**: Perform client-side, fuzzy-style keyword filtering on release text and categories.
* **⏱️ Smart In-Memory Caching**: Fetches are cached for 5 minutes (`300` seconds) to minimize outbound requests and prevent rate-limiting by the Google Docs feed provider.
* **🛡️ Resilient Fallbacks**: If a live feed update fails, the app automatically falls back to the expired cached data if available.
* **📋 Copy to Clipboard**: One-click extraction of clean, plain-text release summaries (stripping HTML tags and formatting links elegantly).
* **🐦 Twitter/X Integration**: A built-in modal that automatically formats updates for Twitter, counts characters (respecting the 280-character limit), appends tags `#BigQuery #GCP`, and links to the official Twitter/X intent builder.

---

## 🛠️ Tech Stack

* **Backend:** Python, Flask
* **Frontend:** Vanilla HTML5, CSS3, JavaScript (ES6+), FontAwesome
* **Data Source:** Official Google Cloud BigQuery Release Notes XML Feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`)

---

## 📂 Project Structure

```text
bigquery-release-notes-app/
│
├── static/
│   ├── css/
│   │   └── style.css      # Custom styling, dark/light accents, and animations
│   └── js/
│       └── main.js        # Timeline rendering, search, filters, and modal handling
│
├── templates/
│   └── index.html         # Main application dashboard
│
├── .gitignore             # Standard Python/IDE ignore definitions
├── app.py                 # Flask app server, feed parser, caching logic
└── requirements.txt       # Python dependency list
```

---

## 🚀 Quick Start

### Prerequisites

Ensure you have Python 3.8+ installed.

### 1. Clone the repository

```bash
git clone https://github.com/Abdullah-k0de/bigquery-release-notes-app.git
cd bigquery-release-notes-app
```

### 2. Set up a Virtual Environment

```bash
# Create virtual environment
python -m venv .venv

# Activate virtual environment
# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
source .venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Run the Application

```bash
python app.py
```

The application will start in development mode at `http://127.0.0.1:5000/`.

---

## 🔌 API Documentation

The backend serves the client via a simple and clean REST endpoint:

### `GET /api/releases`
Fetches the parsed and cached release notes list.

**Query Parameters:**
* `force=true` (Optional): Forces a live bypass of the cache to pull fresh XML data.

**Sample Response:**
```json
{
  "status": "success",
  "source": "live",
  "last_updated": 1781534928.12,
  "data": [
    {
      "date": "June 15, 2026",
      "updated_raw": "2026-06-15T00:00:00Z",
      "link": "https://cloud.google.com/bigquery/docs/release-notes",
      "items": [
        {
          "id": "tag:google.com,2026:bigquery-release-notes#0",
          "category": "Feature",
          "html": "<p>BigQuery search indexes are now generally available...</p>",
          "text": "BigQuery search indexes are now generally available..."
        }
      ]
    }
  ]
}
```

---

## 🔒 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
