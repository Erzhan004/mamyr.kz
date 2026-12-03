# -*- coding: utf-8 -*-
"""Smoke test against local http.server."""
import json
import urllib.request
from pathlib import Path

BASE = "http://127.0.0.1:8080"
ROOT = Path(__file__).resolve().parents[1]

PAGES = [
    "/",
    "/index.html",
    "/catalog.html",
    "/category.html?id=stone-wool",
    "/product.html?id=technoblok-standard-50",
    "/search.html?q=техно",
    "/applications.html",
    "/application.html?id=facade",
    "/brands.html",
    "/brand.html?id=technonicol",
    "/about.html",
    "/contacts.html",
    "/branch.html?id=almaty",
    "/certificates.html",
    "/delivery.html",
    "/calculator.html",
    "/privacy.html",
    "/404.html",
]

DATA = [
    "categories.json",
    "products.json",
    "brands.json",
    "cities.json",
    "branches.json",
    "applications.json",
    "documents.json",
    "translations-ru.json",
    "translations-kz.json",
]

errors = []

for path in PAGES:
    url = BASE + path
    try:
        with urllib.request.urlopen(url, timeout=5) as r:
            body = r.read()
            if r.status != 200:
                errors.append(f"{path}: status {r.status}")
            elif b"<html" not in body.lower() and path != "/":
                errors.append(f"{path}: not html")
            else:
                print("OK", path, len(body))
    except Exception as e:
        errors.append(f"{path}: {e}")

for name in DATA:
    url = f"{BASE}/data/{name}"
    try:
        with urllib.request.urlopen(url, timeout=5) as r:
            data = json.loads(r.read().decode("utf-8"))
            print("OK data", name, type(data).__name__, len(data) if hasattr(data, "__len__") else "")
    except Exception as e:
        errors.append(f"data/{name}: {e}")

# Validate product slugs used in smoke URLs exist
products = json.loads((ROOT / "data" / "products.json").read_text(encoding="utf-8"))
slugs = {p["slug"] for p in products}
if "technoblok-standard-50" not in slugs:
    # find a stone wool product
    alt = next((p["slug"] for p in products if p["categoryId"] == "stone-wool"), None)
    print("NOTE preferred product slug missing; alt:", alt)
    errors.append("product slug technoblok-standard-50 missing")

brands = json.loads((ROOT / "data" / "brands.json").read_text(encoding="utf-8"))
if not any(b["slug"] == "technonicol" for b in brands):
    print("NOTE brand technonicol slug:", [b["slug"] for b in brands[:5]])

branches = json.loads((ROOT / "data" / "branches.json").read_text(encoding="utf-8"))
if not any(b["slug"] == "almaty" or b["id"] == "almaty" for b in branches):
    print("NOTE branch slugs:", [b.get("slug") for b in branches[:3]])

print("---")
if errors:
    print("FAIL", len(errors))
    for e in errors:
        print(" ", e)
    raise SystemExit(1)
print("PASS")
