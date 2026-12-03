"""Verify HTML structure, references and the shared layout with Python's stdlib."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = "store data i18n modal city forms filters search ui pages app".split()
ROUTES = "index catalog category product search applications application brands brand about contacts branch certificates delivery calculator privacy 404".split()


class Inspector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []

    def handle_starttag(self, name, attrs):
        self.tags.append((name, dict(attrs)))


for route in ROUTES:
    html = (ROOT / f"{route}.html").read_text(encoding="utf-8")
    assert "Демонстрационный мокап." in html and "\ufffd" not in html, route
    assert html.startswith('<!DOCTYPE html>\n<html lang="ru">'), route
    doc = Inspector()
    doc.feed(html)
    tags = doc.tags
    ids = [a["id"] for _, a in tags if "id" in a]
    assert len(set(ids)) == len(ids), route
    assert set("main site-header mega-menu mobile-menu modal-city city-search city-list modal-request request-form".split()) <= set(ids), route
    assert [a.get("src") for t, a in tags if t == "script"] == [f"assets/js/{s}.js" for s in SCRIPTS], route
    assert sum(t == "h1" for t, a in tags) == 1, route
    assert next(a["data-page"] for t, a in tags if t == "body") == ("home" if route == "index" else route)
    for shared in ("header", "footer", "dialogs", "bottom-nav", "mobile-menu"):
        assert (ROOT / f"components/{shared}.html").read_text(encoding="utf-8").strip() in html, (route, shared)
    for _, attrs in tags:
        for key in ("href", "src"):
            ref = attrs.get(key, "")
            if not ref or urlsplit(ref).scheme:
                continue
            if ref.startswith("#"):
                assert ref[1:] in ids, (route, ref)
            elif ref != "assets/images/logo-mamyr.png":  # Has a working wordmark fallback.
                assert (ROOT / urlsplit(ref).path).is_file(), (route, ref)
print(f"Verified UTF-8, layout, anchors, assets and scripts for {len(ROUTES)} routes.")
