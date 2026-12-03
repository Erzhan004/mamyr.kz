# -*- coding: utf-8 -*-
import json
from pathlib import Path

data = Path(__file__).resolve().parents[1] / "data"

cats = json.loads((data / "categories.json").read_text(encoding="utf-8"))
for c in cats:
    c["image"] = f"assets/images/categories/{c['slug']}.svg"
(data / "categories.json").write_text(json.dumps(cats, ensure_ascii=False, indent=2), encoding="utf-8")

apps = json.loads((data / "applications.json").read_text(encoding="utf-8"))
for a in apps:
    slug = a.get("slug") or a.get("id")
    a["image"] = f"assets/images/applications/{slug}.svg"
(data / "applications.json").write_text(json.dumps(apps, ensure_ascii=False, indent=2), encoding="utf-8")

print("updated", len(cats), "categories,", len(apps), "applications")
