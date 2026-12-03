# -*- coding: utf-8 -*-
"""Re-download failed Cyrillic media URLs and fill remaining placeholders."""
from __future__ import annotations

import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
IMG = ROOT / "assets" / "images"
UA = {"User-Agent": "MamyrMockupBot/1.0 (+local demo asset sync)"}


def encode_url(url: str) -> str:
    """Percent-encode non-ASCII path segments while keeping scheme/host."""
    parts = urllib.parse.urlsplit(url)
    path = urllib.parse.quote(urllib.parse.unquote(parts.path), safe="/")
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc, path, parts.query, parts.fragment))


def download(url: str, dest: Path) -> bool:
    if not url:
        return False
    dest.parent.mkdir(parents=True, exist_ok=True)
    encoded = encode_url(url)
    try:
        req = urllib.request.Request(encoded, headers=UA)
        with urllib.request.urlopen(req, timeout=60) as r:
            dest.write_bytes(r.read())
        print("DL", dest.name, dest.stat().st_size, "from", encoded.split("/")[-1][:60])
        return dest.stat().st_size > 1000
    except Exception as e:
        print("FAIL", encoded, e)
        return False


def get_json(url: str):
    req = urllib.request.Request(encode_url(url), headers=UA)
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.loads(r.read().decode("utf-8"))


def media_url(media_id: int) -> str | None:
    m = get_json(f"https://mamyr.kz/wp-json/wp/v2/media/{media_id}")
    return m.get("source_url")


def main():
    products = json.loads((DATA / "products.json").read_text(encoding="utf-8"))
    categories = json.loads((DATA / "categories.json").read_text(encoding="utf-8"))
    applications = json.loads((DATA / "applications.json").read_text(encoding="utf-8"))

    top_cat_ids = {
        "stone-wool": 113,
        "glass-wool": 230,
        "geotextile": 286,
        "vapor-barrier": 233,
        "xps": 232,
        "rubber-insulation": 238,
        "technical-insulation": 225,
        "izodom": 237,
        "coverings": 275,
        "fasteners": 257,
        "accessories": 239,
    }

    # Fix missing category images
    for cat in categories:
        img = cat.get("image") or ""
        path = ROOT / img if img else None
        need = (not img) or img.endswith(".svg") or (path and (not path.exists() or path.stat().st_size < 1000))
        if not need:
            continue
        slug = cat["slug"]
        cat_id = top_cat_ids.get(slug)
        if not cat_id:
            continue
        prods = get_json(
            f"https://mamyr.kz/wp-json/wp/v2/product?product_cat={cat_id}&per_page=10&_fields=id,slug,featured_media"
        )
        ok = False
        for p in prods:
            mid = p.get("featured_media")
            if not mid:
                continue
            url = media_url(mid)
            if not url:
                continue
            ext = Path(urllib.parse.urlparse(url).path).suffix.lower() or ".jpg"
            if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
                ext = ".jpg"
            dest = IMG / "categories" / f"{slug}{ext}"
            if download(url, dest):
                cat["image"] = f"assets/images/categories/{dest.name}"
                ok = True
                break
            time.sleep(0.1)
        print("category", slug, "ok" if ok else "MISS")
        time.sleep(0.2)

    # Rebuild remote product index for remaining placeholders
    remote = []
    for page in range(1, 9):
        batch = get_json(
            f"https://mamyr.kz/wp-json/wp/v2/product?per_page=50&page={page}&_fields=id,slug,title,featured_media"
        )
        if not batch:
            break
        remote.extend(batch)
        time.sleep(0.15)

    def norm(s: str) -> str:
        return re.sub(r"\s+", " ", (s or "").lower().replace("ё", "е")).strip()

    remote_index = [(norm((r.get("title") or {}).get("rendered", "")), r) for r in remote]

    for lp in products:
        imgs = lp.get("images") or []
        current = imgs[0] if imgs else ""
        path = ROOT / current if current else None
        need = (not current) or current.endswith("placeholder.svg") or (path and (not path.exists() or path.stat().st_size < 500))
        if not need:
            continue
        name = norm(lp.get("nameRu", ""))
        tokens = [t for t in re.split(r"[^a-z0-9а-я]+", name) if len(t) > 3]
        best = None
        best_score = 0
        for title, rp in remote_index:
            if not rp.get("featured_media"):
                continue
            score = sum(1 for t in tokens if t in title)
            if score > best_score:
                best_score = score
                best = rp
        if best and best_score >= 1:
            url = media_url(best["featured_media"])
            if url:
                ext = Path(urllib.parse.urlparse(url).path).suffix.lower() or ".jpg"
                if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
                    ext = ".jpg"
                dest = IMG / "products" / f"{lp['slug']}{ext}"
                if download(url, dest):
                    lp["images"] = [f"assets/images/products/{dest.name}"]
                    print("product filled", lp["slug"], best_score)
                time.sleep(0.1)

    # Fill remaining products with category image
    cat_img = {c["id"]: c["image"] for c in categories}
    for lp in products:
        imgs = lp.get("images") or []
        current = imgs[0] if imgs else ""
        path = ROOT / current if current else None
        bad = (not current) or current.endswith("placeholder.svg") or (path and (not path.exists() or path.stat().st_size < 500))
        if bad:
            cimg = cat_img.get(lp.get("categoryId"))
            if cimg and not str(cimg).endswith(".svg"):
                lp["images"] = [cimg]

    # Refresh applications from category photos (prefer distinct)
    pool = []
    for c in categories:
        if c.get("image") and not str(c["image"]).endswith(".svg"):
            pool.append(c["image"])
    hero = IMG / "hero.png"
    if hero.exists():
        pool.insert(0, "assets/images/hero.png")
    for i, app in enumerate(applications):
        if not pool:
            break
        src_rel = pool[i % len(pool)]
        src = ROOT / src_rel
        dest = IMG / "applications" / f"{app['slug']}{src.suffix or '.jpg'}"
        if src.exists():
            dest.write_bytes(src.read_bytes())
            app["image"] = f"assets/images/applications/{dest.name}"

    (DATA / "products.json").write_text(json.dumps(products, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA / "categories.json").write_text(json.dumps(categories, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA / "applications.json").write_text(json.dumps(applications, ensure_ascii=False, indent=2), encoding="utf-8")

    # stats
    ok_p = sum(1 for p in products if p.get("images") and not p["images"][0].endswith(".svg"))
    ok_c = sum(1 for c in categories if c.get("image") and not str(c["image"]).endswith(".svg"))
    print("DONE products_with_photo", ok_p, "/", len(products), "categories", ok_c, "/", len(categories))


if __name__ == "__main__":
    main()
