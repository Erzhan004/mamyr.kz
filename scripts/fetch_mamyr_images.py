# -*- coding: utf-8 -*-
"""Download real product/category images from mamyr.kz WP API into local assets."""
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


def get_json(url: str):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.loads(r.read().decode("utf-8"))


def download(url: str, dest: Path) -> bool:
    if not url:
        return False
    dest.parent.mkdir(parents=True, exist_ok=True)
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=60) as r:
            dest.write_bytes(r.read())
        print("DL", dest.name, dest.stat().st_size)
        return True
    except Exception as e:
        print("FAIL", url, e)
        return False


def media_url(media_id: int) -> str | None:
    if not media_id:
        return None
    try:
        m = get_json(f"https://mamyr.kz/wp-json/wp/v2/media/{media_id}")
        return (
            m.get("source_url")
            or (m.get("media_details") or {}).get("sizes", {}).get("medium_large", {}).get("source_url")
            or (m.get("guid") or {}).get("rendered")
        )
    except Exception as e:
        print("media fail", media_id, e)
        return None


def slugify(s: str) -> str:
    s = urllib.parse.unquote(s)
    s = s.lower()
    s = re.sub(r"[^a-z0-9а-яёәғқңөұүһі\-]+", "-", s, flags=re.I)
    s = re.sub(r"-+", "-", s).strip("-")
    return s[:80] or "img"


def fetch_all_products(pages: int = 8, per_page: int = 50):
    items = []
    for page in range(1, pages + 1):
        url = f"https://mamyr.kz/wp-json/wp/v2/product?per_page={per_page}&page={page}&_fields=id,slug,title,featured_media,product_cat"
        try:
            batch = get_json(url)
        except Exception as e:
            print("products page fail", page, e)
            break
        if not batch:
            break
        items.extend(batch)
        print("products page", page, len(batch))
        time.sleep(0.2)
    return items


def fetch_categories():
    url = "https://mamyr.kz/wp-json/wp/v2/product_cat?per_page=100&_fields=id,slug,name,parent,count,acf,yoast_head_json,description"
    # featured image may be in better taxonomy endpoint with media embed
    cats = get_json(
        "https://mamyr.kz/wp-json/wp/v2/product_cat?per_page=100"
    )
    return cats


def main():
    local_products = json.loads((DATA / "products.json").read_text(encoding="utf-8"))
    local_categories = json.loads((DATA / "categories.json").read_text(encoding="utf-8"))
    local_apps = json.loads((DATA / "applications.json").read_text(encoding="utf-8"))
    local_brands = json.loads((DATA / "brands.json").read_text(encoding="utf-8"))

    # --- Category images from mamyr taxonomy ---
    remote_cats = fetch_categories()
    # Prefer top-level-ish category names
    name_map = {
        "каменная вата": "stone-wool",
        "теплоизоляция на основе стекловолокна": "glass-wool",
        "стекловолокно": "glass-wool",
        "геотекстиль": "geotextile",
        "паро-влагоизоляционные материалы": "vapor-barrier",
        "паро-влагоизоляция": "vapor-barrier",
        "xps": "xps",
        "каучуковая изоляция": "rubber-insulation",
        "техническая изоляция": "technical-insulation",
        "изодом / стеклоткани": "izodom",
        "изодом": "izodom",
        "укрывные материалы": "coverings",
        "дюбель": "fasteners",
        "дюбели": "fasteners",
        "сопутствующие товары": "accessories",
    }

    cat_image_urls: dict[str, str] = {}
    for rc in remote_cats:
        name = (rc.get("name") or "").strip().lower().replace("ё", "е")
        local_slug = name_map.get(name)
        if not local_slug:
            continue
        # category image often in yoast or via better REST field; try media from description html first
        img = None
        # Some themes store image in acf
        acf = rc.get("acf") or {}
        if isinstance(acf, dict):
            for key in ("image", "thumbnail", "category_image", "foto"):
                val = acf.get(key)
                if isinstance(val, str) and val.startswith("http"):
                    img = val
                elif isinstance(val, dict) and val.get("url"):
                    img = val["url"]
        # fallback: scrape category page for first wp-image / product image later if needed
        if img:
            cat_image_urls[local_slug] = img

    # Fetch products and match by slug/title keywords to local products
    remote_products = fetch_all_products()
    remote_by_slug = {p["slug"]: p for p in remote_products}

    # Build keyword matchers from local product names
    def normalize(s: str) -> str:
        return re.sub(r"\s+", " ", (s or "").lower().replace("ё", "е")).strip()

    remote_index = []
    for rp in remote_products:
        title = normalize((rp.get("title") or {}).get("rendered", ""))
        remote_index.append((title, rp))

    product_dir = IMG / "products"
    category_dir = IMG / "categories"
    app_dir = IMG / "applications"
    company_dir = IMG / "company"
    brands_dir = IMG / "brands"
    for d in (product_dir, category_dir, app_dir, company_dir, brands_dir):
        d.mkdir(parents=True, exist_ok=True)

    # Download matched product images
    used_media = {}
    for lp in local_products:
        name = normalize(lp.get("nameRu", ""))
        slug = lp.get("slug", "")
        match = None
        # direct slug
        if slug in remote_by_slug and remote_by_slug[slug].get("featured_media"):
            match = remote_by_slug[slug]
        else:
            # fuzzy: all significant tokens present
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
            if best and best_score >= max(2, min(3, len(tokens) // 2 or 1)):
                match = best

        local_file = product_dir / f"{slug}.webp"
        png_file = product_dir / f"{slug}.jpg"
        chosen = None
        if match:
            mid = match["featured_media"]
            if mid in used_media:
                chosen = used_media[mid]
            else:
                url = media_url(mid)
                if url:
                    ext = Path(urllib.parse.urlparse(url).path).suffix.lower() or ".jpg"
                    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
                        ext = ".jpg"
                    dest = product_dir / f"{slug}{ext}"
                    if download(url, dest):
                        chosen = f"assets/images/products/{dest.name}"
                        used_media[mid] = chosen
                    time.sleep(0.15)
        if not chosen:
            # keep placeholder for now; will fill by category image later
            chosen = None
        if chosen:
            lp["images"] = [chosen]
        else:
            lp["images"] = lp.get("images") or ["assets/images/products/placeholder.svg"]

    # Category pages: scrape image from category HTML if API lacks image
    top_cat_urls = {
        "stone-wool": "https://mamyr.kz/product-category/kamenna_vatta/",
        "glass-wool": "https://mamyr.kz/product-category/steklovato/",
        "geotextile": "https://mamyr.kz/product-category/geotextil/",
        "vapor-barrier": "https://mamyr.kz/product-category/%d0%b3%d0%b8%d0%b4%d1%80%d0%be%d0%b8%d0%b7%d0%be%d0%bb%d1%8f%d1%86%d0%b8%d1%8f/",
        "xps": "https://mamyr.kz/product-category/xps/",
        "rubber-insulation": "https://mamyr.kz/product-category/%d0%ba%d0%b0%d1%83%d1%87%d1%83%d0%ba%d0%be%d0%b2%d0%b0%d1%8f-%d0%b8%d0%b7%d0%be%d0%bb%d1%8f%d1%86%d0%b8%d1%8f/",
        "technical-insulation": "https://mamyr.kz/product-category/%d1%82%d0%b5%d1%85%d0%bd%d0%b8%d1%87%d0%b5%d1%81%d0%ba%d0%b0%d1%8f-%d0%b8%d0%b7%d0%be%d0%bb%d1%8f%d1%86%d0%b8%d1%8f/",
        "izodom": "https://mamyr.kz/product-category/%d0%b8%d0%b7%d0%be%d0%b4%d0%be%d0%bc-%d1%81%d1%82%d0%b5%d0%ba%d0%bb%d0%be%d1%82%d0%ba%d0%b0%d0%bd%d0%b8/",
        "coverings": "https://mamyr.kz/product-category/%d1%83%d0%ba%d1%80%d1%8b%d0%b2%d0%bd%d1%8b%d0%b5-%d0%bc%d0%b0%d1%82%d0%b5%d1%80%d0%b8%d0%b0%d0%bb%d1%8b/",
        "fasteners": "https://mamyr.kz/product-category/%d0%b4%d1%8e%d0%b1%d0%b5%d0%bb%d1%8c/",
        "accessories": "https://mamyr.kz/product-category/%d1%81%d0%be%d0%bf%d1%83%d1%82%d1%81%d1%82%d0%b2%d1%83%d1%8e%d1%89%d0%b8%d0%b5-%d1%82%d0%be%d0%b2%d0%b0%d1%80%d1%8b/",
    }

    # Also pull a featured product image per top category via Woo API category id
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
    for slug, cat_id in top_cat_ids.items():
        if slug in cat_image_urls:
            continue
        try:
            prods = get_json(
                f"https://mamyr.kz/wp-json/wp/v2/product?product_cat={cat_id}&per_page=5&_fields=id,slug,featured_media"
            )
            for p in prods:
                mid = p.get("featured_media")
                if not mid:
                    continue
                url = media_url(mid)
                if url:
                    cat_image_urls[slug] = url
                    print("cat via product", slug, p.get("slug"))
                    break
            time.sleep(0.2)
        except Exception as e:
            print("cat api fail", slug, e)

    def first_img_from_html(html: str) -> str | None:
        # prefer uploads images
        patterns = [
            r'src="(https://mamyr\.kz/wp-content/uploads/[^"]+\.(?:jpg|jpeg|png|webp))"',
            r"src='(https://mamyr\.kz/wp-content/uploads/[^']+\.(?:jpg|jpeg|png|webp))'",
            r'data-src="(https://mamyr\.kz/wp-content/uploads/[^"]+\.(?:jpg|jpeg|png|webp))"',
        ]
        for pat in patterns:
            m = re.search(pat, html, flags=re.I)
            if m:
                return m.group(1)
        return None

    for slug, page_url in top_cat_urls.items():
        dest = category_dir / f"{slug}.jpg"
        url = cat_image_urls.get(slug)
        if not url:
            try:
                req = urllib.request.Request(page_url, headers=UA)
                with urllib.request.urlopen(req, timeout=40) as r:
                    html = r.read().decode("utf-8", errors="ignore")
                url = first_img_from_html(html)
                print("cat scrape", slug, bool(url))
            except Exception as e:
                print("cat page fail", slug, e)
                url = None
        if url and download(url, dest):
            for c in local_categories:
                if c["slug"] == slug:
                    c["image"] = f"assets/images/categories/{dest.name}"
        time.sleep(0.2)

    # Fill products still on placeholder with their category image
    cat_img = {c["slug"]: c["image"] for c in local_categories}
    id_to_slug = {c["id"]: c["slug"] for c in local_categories}
    for lp in local_products:
        imgs = lp.get("images") or []
        if not imgs or imgs[0].endswith("placeholder.svg"):
            cslug = id_to_slug.get(lp.get("categoryId"))
            if cslug and cat_img.get(cslug) and not str(cat_img[cslug]).endswith(".svg"):
                lp["images"] = [cat_img[cslug]]

    # Applications: use construction/insulation photos from about/home media search
    app_queries = {
        "facade": "фасад",
        "roof": "кровл",
        "walls": "стен",
        "floor": "пол",
        "foundation": "фундамент",
        "floors-slabs": "перекрыт",
        "partitions": "перегород",
        "engineering": "труб",
    }
    # Use hero and company photos + scraped product montage photos as application backgrounds
    # Download several media items for company/applications
    try:
        media = get_json("https://mamyr.kz/wp-json/wp/v2/media?per_page=40")
    except Exception:
        media = []

    # Prefer photographic uploads (jpg/webp), skip tiny icons/pdf
    photos = []
    for m in media:
        url = m.get("source_url") or ""
        mime = m.get("mime_type") or ""
        if not url.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
            continue
        if "image/" not in mime:
            continue
        photos.append(url)

    # Also scrape home + about for large images
    for page in ("https://mamyr.kz/", "https://mamyr.kz/o-kompanii/"):
        try:
            req = urllib.request.Request(page, headers=UA)
            with urllib.request.urlopen(req, timeout=40) as r:
                html = r.read().decode("utf-8", errors="ignore")
            for u in re.findall(r"https://mamyr\.kz/wp-content/uploads/[^\"'\s>]+\.(?:jpg|jpeg|png|webp)", html, flags=re.I):
                if u not in photos:
                    photos.append(u)
        except Exception as e:
            print("page scrape fail", page, e)

    # Hero
    hero_candidates = [u for u in photos if any(k in u.lower() for k in ("hero", "banner", "main", "home", "sklad", "office", "warehouse", "фасад", "utepl"))]
    hero_url = None
    # Prefer existing hero-ref if present, else first large photo
    existing_hero = IMG / "hero-ref.png"
    if existing_hero.exists() and existing_hero.stat().st_size > 10000:
        hero_dest = IMG / "hero.jpg"
        # keep png as hero as well
        (IMG / "hero.png").write_bytes(existing_hero.read_bytes())
        print("hero from hero-ref.png")
    else:
        hero_url = (hero_candidates or photos)[:1]
        if hero_url:
            download(hero_url[0], IMG / "hero.jpg")

    # Company gallery
    company_photos = photos[:8]
    company_local = []
    for i, url in enumerate(company_photos, 1):
        dest = company_dir / f"company-{i}.jpg"
        if download(url, dest):
            company_local.append(f"assets/images/company/{dest.name}")
        time.sleep(0.1)

    # Applications: assign distinct photos cyclically from product/category/company pool
    pool = []
    for c in local_categories:
        if c.get("image") and not str(c["image"]).endswith(".svg"):
            pool.append(c["image"])
    pool.extend(company_local)
    if (IMG / "hero.png").exists():
        pool.insert(0, "assets/images/hero.png")

    for i, app in enumerate(local_apps):
        if pool:
            src = pool[i % len(pool)]
            # copy physically into applications for stable path
            src_path = ROOT / src
            dest = app_dir / f"{app['slug']}.jpg"
            try:
                if src_path.exists():
                    dest.write_bytes(src_path.read_bytes())
                    app["image"] = f"assets/images/applications/{dest.name}"
                    print("app", app["slug"], "<-", src)
                else:
                    # download if src is remote leftover
                    pass
            except Exception as e:
                print("app copy fail", app["slug"], e)

    # Brands: try to scrape logos from brands/partners if any; else skip
    # Keep text cards if logos unavailable.

    # Save JSON
    (DATA / "products.json").write_text(json.dumps(local_products, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA / "categories.json").write_text(json.dumps(local_categories, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA / "applications.json").write_text(json.dumps(local_apps, ensure_ascii=False, indent=2), encoding="utf-8")

    meta = {
        "companyImages": company_local,
        "hero": "assets/images/hero.png" if (IMG / "hero.png").exists() else "assets/images/hero.jpg",
        "downloadedProducts": sum(1 for p in local_products if p.get("images") and not p["images"][0].endswith("placeholder.svg")),
        "downloadedCategories": sum(1 for c in local_categories if c.get("image") and not str(c["image"]).endswith(".svg")),
    }
    (DATA / "media-meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print("META", meta)


if __name__ == "__main__":
    main()
