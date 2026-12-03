# -*- coding: utf-8 -*-
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "assets" / "images"

colors = {
    "stone-wool": ("#8B7355", "Каменная вата"),
    "glass-wool": ("#A8C5D4", "Стекловолокно"),
    "geotextile": ("#9CAA7A", "Геотекстиль"),
    "vapor-barrier": ("#C5C9CE", "Пароизоляция"),
    "xps": ("#E8D36A", "XPS"),
    "rubber-insulation": ("#4A4A4A", "Каучук"),
    "technical-insulation": ("#7A8B8A", "Техническая"),
    "izodom": ("#D9D3C3", "Изодом"),
    "coverings": ("#6B8F71", "Укрывные"),
    "fasteners": ("#8A8A8A", "Дюбели"),
    "accessories": ("#B7A99A", "Сопутствующие"),
}

cat_dir = root / "categories"
cat_dir.mkdir(parents=True, exist_ok=True)
for slug, (color, title) in colors.items():
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">
  <rect width="640" height="480" fill="#F4F5F1"/>
  <rect x="120" y="110" width="400" height="240" rx="8" fill="{color}"/>
  <text x="320" y="250" text-anchor="middle" font-family="Noto Sans, Arial, sans-serif" font-size="26" fill="#202B26">{title}</text>
</svg>
"""
    (cat_dir / f"{slug}.svg").write_text(svg, encoding="utf-8")

apps = [
    ("facade", "Фасад"),
    ("roof", "Кровля"),
    ("walls", "Стены"),
    ("floor", "Пол"),
    ("foundation", "Фундамент"),
    ("floors-slabs", "Перекрытия"),
    ("partitions", "Перегородки"),
    ("engineering", "Инженерные системы"),
]
app_dir = root / "applications"
app_dir.mkdir(parents=True, exist_ok=True)
for slug, title in apps:
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
  <rect width="960" height="540" fill="#123D2E"/>
  <rect x="60" y="60" width="840" height="420" fill="#0C3023"/>
  <text x="480" y="290" text-anchor="middle" font-family="Noto Sans, Arial, sans-serif" font-size="36" fill="#F3C343">{title}</text>
</svg>
"""
    (app_dir / f"{slug}.svg").write_text(svg, encoding="utf-8")

print("ok")
