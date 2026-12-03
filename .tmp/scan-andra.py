#!/usr/bin/env python3
"""Scan every URL in the Andra Markets sitemap and record page-level facts."""
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

SITEMAP = "https://andramarkets.com/sitemap.xml"
UA = "TradingBible-Research-Scan/1.0 (+https://tradingbible.app; research comparison)"
TIMEOUT = 20
WORKERS = 6


def extract(html, url):
    soup = BeautifulSoup(html, "html.parser")
    title = soup.title.get_text(" ", strip=True) if soup.title else ""
    desc = ""
    meta = soup.find("meta", attrs={"name": re.compile("^description$", re.I)})
    if meta:
        desc = meta.get("content", "").strip()
    canonical = ""
    link = soup.find("link", attrs={"rel": re.compile("canonical", re.I)})
    if link:
        canonical = link.get("href", "")
    h1s = [h.get_text(" ", strip=True) for h in soup.find_all("h1")]
    h2s = [h.get_text(" ", strip=True) for h in soup.find_all("h2")]
    text = soup.get_text(" ", strip=True)
    words = len(re.findall(r"\b[\w'-]+\b", text))
    internal = set()
    external = set()
    for a in soup.find_all("a", href=True):
        href = urljoin(url, a["href"])
        host = urlparse(href).netloc
        if host.endswith("andramarkets.com"):
            internal.add(href.split("#")[0].rstrip("/"))
        elif host:
            external.add(host)
    schema = []
    for s in soup.find_all("script", attrs={"type": "application/ld+json"}):
        raw = s.string or s.get_text()
        for m in re.findall(r'"@type"\s*:\s*"([^"]+)"', raw):
            schema.append(m)
    return {
        "title": title,
        "description": desc,
        "canonical": canonical,
        "h1": h1s,
        "h2": h2s[:12],
        "words": words,
        "internal_links": len(internal),
        "external_hosts": sorted(external)[:10],
        "schema_types": sorted(set(schema)),
    }


def scan(url):
    started = time.time()
    try:
        r = requests.get(url, headers={"User-Agent": UA}, timeout=TIMEOUT, allow_redirects=True)
        html = r.text
        data = extract(html, r.url)
        return {
            "url": url,
            "final_url": r.url,
            "status": r.status_code,
            "bytes": len(r.content),
            "elapsed_ms": round((time.time() - started) * 1000),
            **data,
            "error": "",
        }
    except Exception as exc:  # noqa: BLE001
        return {
            "url": url,
            "final_url": "",
            "status": None,
            "bytes": 0,
            "elapsed_ms": round((time.time() - started) * 1000),
            "title": "",
            "description": "",
            "canonical": "",
            "h1": [],
            "h2": [],
            "words": 0,
            "internal_links": 0,
            "external_hosts": [],
            "schema_types": [],
            "error": str(exc)[:300],
        }


def main():
    sm = requests.get(SITEMAP, headers={"User-Agent": UA}, timeout=TIMEOUT)
    sm.raise_for_status()
    urls = re.findall(r"<loc>(.*?)</loc>", sm.text)
    urls = [u.replace("&amp;", "&") for u in urls]
    if len(sys.argv) > 1:
        urls = urls[: int(sys.argv[1])]
    out_path = ".tmp/andra-scan.jsonl"
    done = 0
    with open(out_path, "w", encoding="utf-8") as out, ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futures = {pool.submit(scan, u): u for u in urls}
        for future in as_completed(futures):
            row = future.result()
            out.write(json.dumps(row, ensure_ascii=False) + "\n")
            out.flush()
            done += 1
            if done % 50 == 0:
                print(f"{done}/{len(urls)}", flush=True)
    print(f"wrote {done} rows to {out_path}", flush=True)


if __name__ == "__main__":
    main()
