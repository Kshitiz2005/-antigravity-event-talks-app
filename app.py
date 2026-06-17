import os
import re
import json
import xml.etree.ElementTree as ET
import urllib.request
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "releases_cache.json")
NAMESPACE = {'atom': 'http://www.w3.org/2005/Atom'}

def parse_content(content_html):
    """Splits HTML content by <h3> headers to extract separate release note items."""
    if not content_html:
        return []
    
    items = []
    h3_pattern = re.compile(r'<h3>(.*?)</h3>', re.IGNORECASE)
    matches = list(h3_pattern.finditer(content_html))
    
    if not matches:
        return [{
            "type": "General",
            "body": content_html.strip()
        }]
        
    for i, match in enumerate(matches):
        update_type = match.group(1).strip()
        start_idx = match.end()
        end_idx = matches[i+1].start() if i + 1 < len(matches) else len(content_html)
        
        body = content_html[start_idx:end_idx].strip()
        items.append({
            "type": update_type,
            "body": body
        })
    return items

def fetch_and_parse_feed():
    """Fetches the XML feed and parses it into a structured dictionary list."""
    try:
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AntigravityFeedReader/1.0'}
        )
        with urllib.request.urlopen(req, timeout=15) as response:
            xml_data = response.read()
        
        root = ET.fromstring(xml_data)
        releases = []
        
        for entry in root.findall('atom:entry', NAMESPACE):
            title_elem = entry.find('atom:title', NAMESPACE)
            date_str = title_elem.text if title_elem is not None else "Unknown Date"
            
            link = entry.find('atom:link[@rel="alternate"]', NAMESPACE)
            if link is None:
                link = entry.find('atom:link', NAMESPACE)
            link_href = link.attrib.get('href', '') if link is not None else ''
            
            content_elem = entry.find('atom:content', NAMESPACE)
            content_html = content_elem.text if content_elem is not None else ''
            
            updated_elem = entry.find('atom:updated', NAMESPACE)
            updated_str = updated_elem.text if updated_elem is not None else ''
            
            id_elem = entry.find('atom:id', NAMESPACE)
            entry_id = id_elem.text if id_elem is not None else ''
            
            items = parse_content(content_html)
            
            releases.append({
                "date": date_str,
                "updated": updated_str,
                "link": link_href,
                "id": entry_id,
                "items": items
            })
            
        # Write to cache
        with open(CACHE_FILE, 'w', encoding='utf-8') as f:
            json.dump(releases, f, ensure_ascii=False, indent=2)
            
        return releases, None
    except Exception as e:
        return [], str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    if not force_refresh and os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                cached_releases = json.load(f)
                return jsonify({
                    "source": "cache",
                    "releases": cached_releases
                })
        except Exception:
            # If reading cache fails, proceed to fetch
            pass
            
    releases, error = fetch_and_parse_feed()
    if error:
        # Fallback to cache if feed fetch failed but cache exists
        if os.path.exists(CACHE_FILE):
            try:
                with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                    cached_releases = json.load(f)
                    return jsonify({
                        "source": "cache_fallback",
                        "error": f"Failed to refresh: {error}. Loaded cached version.",
                        "releases": cached_releases
                    })
            except Exception:
                pass
        return jsonify({"error": error, "releases": []}), 500
        
    return jsonify({
        "source": "live",
        "releases": releases
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
