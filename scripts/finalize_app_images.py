# -*- coding: utf-8 -*-
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = Path(r"C:\Users\erzha\.cursor\projects\c-Users-erzha-Documents-Projects-Mamyr-mocup\assets")
DST = ROOT / "assets" / "images" / "applications"

mapping = {
    "facade": "app-facade.jpg",
    "roof": "app-roof.jpg",
    "walls": "app-walls.jpg",
    "floor": "app-floor.jpg",
    "foundation": "app-foundation.jpg",
    "floors-slabs": "app-floors-slabs.jpg",
    "partitions": "app-partitions.jpg",
    "engineering": "app-engineering.jpg",
}

for slug, name in mapping.items():
    src = SRC / name
    dest = DST / f"{slug}.jpg"
    if src.exists():
        shutil.copyfile(src, dest)
        print("copied", slug, dest.stat().st_size)
    elif dest.exists():
        print("kept", slug, dest.stat().st_size)
    else:
        print("missing", slug)

apps_path = ROOT / "data" / "applications.json"
apps = json.loads(apps_path.read_text(encoding="utf-8"))
for a in apps:
    a["image"] = f"assets/images/applications/{a['slug']}.jpg"
apps_path.write_text(json.dumps(apps, ensure_ascii=False, indent=2), encoding="utf-8")
print("json updated")
