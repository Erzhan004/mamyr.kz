# -*- coding: utf-8 -*-
from __future__ import annotations

import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IMG = ROOT / "assets" / "images"
DATA = ROOT / "data"
UA = {"User-Agent": "MamyrMockupBot/1.0"}


def encode_url(url: str) -> str:
    parts = urllib.parse.urlsplit(url)
    path = urllib.parse.quote(urllib.parse.unquote(parts.path), safe="/")
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc, path, parts.query, parts.fragment))


def download(url: str, dest: Path) -> bool:
    try:
        req = urllib.request.Request(encode_url(url), headers=UA)
        with urllib.request.urlopen(req, timeout=60) as r:
            dest.write_bytes(r.read())
        return dest.stat().st_size > 2000
    except Exception as e:
        print("fail", dest.name, e)
        return False


def scrape(url: str):
    req = urllib.request.Request(url, headers=UA)
    html = urllib.request.urlopen(req, timeout=40).read().decode("utf-8", "ignore")
    found = re.findall(
        r"https://mamyr\.kz/wp-content/uploads/[^\"'\s>]+\.(?:jpg|jpeg|png|webp)",
        html,
        flags=re.I,
    )
    out, seen = [], set()
    for u in found:
        if u not in seen:
            seen.add(u)
            out.append(u)
    return out


def main():
    company = IMG / "company"
    company.mkdir(exist_ok=True)
    urls = []
    for page in ("https://mamyr.kz/", "https://mamyr.kz/o-kompanii/", "https://mamyr.kz/contacts/"):
        try:
            urls.extend(scrape(page))
        except Exception as e:
            print("scrape fail", page, e)

    # dedupe
    seen, unique = set(), []
    for u in urls:
        if u not in seen:
            seen.add(u)
            unique.append(u)

    saved = []
    for i, url in enumerate(unique[:16], 1):
        ext = Path(urllib.parse.urlparse(url).path).suffix.lower() or ".jpg"
        dest = company / f"gallery-{i}{ext}"
        if download(url, dest):
            saved.append(f"assets/images/company/{dest.name}")
            print("ok", dest.name)

    # ensure media-meta
    meta_path = DATA / "media-meta.json"
    meta = json.loads(meta_path.read_text(encoding="utf-8")) if meta_path.exists() else {}
    # keep previous + new
    company_images = meta.get("companyImages") or []
    for s in saved:
        if s not in company_images:
            company_images.append(s)
    meta["companyImages"] = company_images
    meta["hero"] = "assets/images/hero.png"
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")

    # Distinct application photos: take different gallery images
    apps = json.loads((DATA / "applications.json").read_text(encoding="utf-8"))
    pool = company_images[:]
    # also category photos
    cats = json.loads((DATA / "categories.json").read_text(encoding="utf-8"))
    for c in cats:
        if c.get("image") and not str(c["image"]).endswith(".svg"):
            pool.append(c["image"])
    for i, app in enumerate(apps):
        if not pool:
            break
        src_rel = pool[i % len(pool)]
        src = ROOT / src_rel
        if not src.exists():
            continue
        dest = IMG / "applications" / f"{app['slug']}{src.suffix}"
        dest.write_bytes(src.read_bytes())
        app["image"] = f"assets/images/applications/{dest.name}"
    (DATA / "applications.json").write_text(json.dumps(apps, ensure_ascii=False, indent=2), encoding="utf-8")
    print("company images", len(company_images))


if __name__ == "__main__":
    main()
