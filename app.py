import os
import xml.etree.ElementTree as ET
import urllib.request
import re
import time
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Constants
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_DURATION_SEC = 300  # 5 minutes cache

# Simple in-memory cache
cache = {
    "data": None,
    "last_updated": 0
}

def clean_html_text(html_content):
    """
    Cleans up body HTML content for preview text or tweet text.
    Removes HTML tags and normalizes whitespace.
    """
    # Replace links with their text and URL in parentheses for readable plain text
    text = re.sub(r'<a\s+(?:[^>]*?\s+)?href="([^"]*)"[^>]*>(.*?)</a>', r'\2 (\1)', html_content)
    # Remove all other HTML tags
    text = re.sub(r'<[^>]+>', '', text)
    # Normalize whitespaces
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def parse_release_feed():
    """
    Fetches the XML release notes feed and parses it into a structured format.
    """
    req = urllib.request.Request(
        FEED_URL,
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
    )
    
    with urllib.request.urlopen(req, timeout=15) as response:
        xml_data = response.read()
        
    root = ET.fromstring(xml_data)
    ns = {"atom": "http://www.w3.org/2005/Atom"}
    
    parsed_entries = []
    
    for entry in root.findall("atom:entry", ns):
        date_title = entry.find("atom:title", ns).text
        updated_raw = entry.find("atom:updated", ns).text
        entry_id = entry.find("atom:id", ns).text
        
        # Alternate link
        link_elem = entry.find("atom:link[@rel='alternate']", ns)
        link = link_elem.attrib.get("href") if link_elem is not None else ""
        
        content_elem = entry.find("atom:content", ns)
        content_html = content_elem.text if content_elem is not None else ""
        
        # Parse content html into individual note segments
        # Typically structured as: <h3>Category</h3> <p>text</p>
        pattern = re.compile(r"<h3>(.*?)</h3>(.*?)(?=<h3>|$)", re.DOTALL)
        matches = pattern.findall(content_html)
        
        sub_items = []
        if not matches:
            # Fallback if structure is different
            plain_text = clean_html_text(content_html)
            sub_items.append({
                "id": entry_id,
                "category": "Update",
                "html": content_html,
                "text": plain_text
            })
        else:
            for idx, match in enumerate(matches):
                category = match[0].strip()
                body_html = match[1].strip()
                plain_text = clean_html_text(body_html)
                sub_items.append({
                    "id": f"{entry_id}#{idx}",
                    "category": category,
                    "html": body_html,
                    "text": plain_text
                })
                
        parsed_entries.append({
            "date": date_title,
            "updated_raw": updated_raw,
            "link": link,
            "items": sub_items
        })
        
    return parsed_entries

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/releases")
def get_releases():
    current_time = time.time()
    force_refresh = request.args.get("force") == "true"
    
    # Try using cache first (unless forced)
    if not force_refresh and cache["data"] is not None and (current_time - cache["last_updated"]) < CACHE_DURATION_SEC:
        return jsonify({
            "status": "success",
            "source": "cache",
            "last_updated": cache["last_updated"],
            "data": cache["data"]
        })
        
    try:
        data = parse_release_feed()
        cache["data"] = data
        cache["last_updated"] = current_time
        return jsonify({
            "status": "success",
            "source": "live",
            "last_updated": current_time,
            "data": data
        })
    except Exception as e:
        # If live fetch fails, fall back to cache if available
        if cache["data"] is not None:
            return jsonify({
                "status": "success",
                "source": "expired_cache_fallback",
                "error": str(e),
                "last_updated": cache["last_updated"],
                "data": cache["data"]
            })
        else:
            return jsonify({
                "status": "error",
                "message": f"Failed to fetch release notes: {str(e)}"
            }), 500

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
