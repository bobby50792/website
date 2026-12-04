"""Check the rendered site for unresolved cross-references and broken internal links.

Usage: python3 .github/scripts/check_site.py [_site]

Reports:
  - `?@id` left by Quarto when a cross-reference cannot be resolved;
  - links to local files that do not exist;
  - links to `page.html#id` where the page has no element with that id.
External links (http, mailto, ...) are not checked.
"""

import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

SKIP_DIRS = {"site_libs"}
LINK_ATTRS = {("a", "href"), ("link", "href"), ("img", "src"), ("script", "src"), ("source", "src")}
UNRESOLVED = re.compile(r"\?@[\w-]+")


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.links = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if value is None:
                continue
            if name == "id" or (tag == "a" and name == "name"):
                self.ids.add(value)
            if (tag, name) in LINK_ATTRS:
                self.links.append((value, self.getpos()[0]))


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "_site").resolve()
    pages = [
        p for p in sorted(root.rglob("*.html"))
        if not SKIP_DIRS.intersection(p.relative_to(root).parts)
    ]
    parsed = {}
    for page in pages:
        parser = PageParser()
        parser.feed(page.read_text(encoding="utf-8", errors="replace"))
        parsed[page] = parser

    def ids_of(page):
        if page not in parsed:
            parser = PageParser()
            parser.feed(page.read_text(encoding="utf-8", errors="replace"))
            parsed[page] = parser
        return parsed[page].ids

    errors = []
    for page in pages:
        rel = page.relative_to(root)
        text = page.read_text(encoding="utf-8", errors="replace")
        for ref in sorted(set(UNRESOLVED.findall(text))):
            errors.append(f"{rel}: unresolved cross-reference {ref}")

        for link, line in parsed[page].links:
            parts = urlsplit(link)
            if parts.scheme or parts.netloc:
                continue
            path = unquote(parts.path)
            if path:
                base = root if path.startswith("/") else page.parent
                target = (base / path.lstrip("/")).resolve()
                if target.is_dir():
                    target = target / "index.html"
            else:
                target = page
            if not target.exists():
                errors.append(f"{rel}:{line}: broken link {link}")
                continue
            fragment = unquote(parts.fragment)
            if fragment and target.suffix == ".html" and fragment not in ids_of(target):
                errors.append(f"{rel}:{line}: missing anchor {link}")

    for error in errors:
        print(error)
    print(f"Checked {len(pages)} pages: {len(errors)} problem(s).")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
