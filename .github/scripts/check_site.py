"""Check the rendered site for unresolved cross-references and broken internal links.

Usage: python3 .github/scripts/check_site.py [_site]

Reports:
  - `?@id` left by Quarto when a cross-reference cannot be resolved;
  - links to local files that do not exist;
  - links to `page.html#id` where the page has no element with that id;
  - a stated number that differs from the block it links to, such as
    "Theorem 2.12" next to a link to the block Quarto numbers Theorem 2.13.
    This covers the generated Definitions & Theorems pages, the homepage
    specimen, and any link whose text is a label like "Lemma 3.2".
External links (http, mailto, ...) are not checked.
"""

import html
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

SKIP_DIRS = {"site_libs"}
LINK_ATTRS = {("a", "href"), ("link", "href"), ("img", "src"), ("script", "src"), ("source", "src")}
UNRESOLVED = re.compile(r"\?@[\w-]+")
LABEL = r"(?:Definition|Theorem|Lemma|Corollary|Proposition|Conjecture|Example|Exercise)\s+\d+(?:\.\d+)*"
# Places that state a block's number next to a link to the block.
CLAIMS = [
    re.compile(rf'class="results-kind"[^>]*>\s*(?P<label>{LABEL})\s*</span>\s*<a href="(?P<href>[^"]+)"'),
    re.compile(rf'class="specimen-kind">\s*(?P<label>{LABEL})\s*</p>\s*<p class="specimen-name">\s*<a href="(?P<href>[^"]+)"'),
    re.compile(rf'<a href="(?P<href>[^"]+)"[^>]*>\s*(?P<label>{LABEL})\s*</a>'),
]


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


def resolve(page, root, link):
    """The local file a link points to (or None for external links), and its fragment."""
    parts = urlsplit(link)
    if parts.scheme or parts.netloc:
        return None, None
    path = unquote(parts.path)
    if path:
        base = root if path.startswith("/") else page.parent
        target = (base / path.lstrip("/")).resolve()
        if target.is_dir():
            target = target / "index.html"
    else:
        target = page
    return target, unquote(parts.fragment)


def block_label(text, block_id):
    """The label Quarto gave a block, e.g. "Theorem 2.13", or None."""
    start = text.find(f'id="{block_id}"')
    if start < 0:
        return None
    strong = re.search(r"<strong>(.*?)</strong>", text[start:start + 3000], re.S)
    if not strong:
        return None
    title = html.unescape(re.sub(r"<[^>]+>", "", strong.group(1))).replace("\xa0", " ").strip()
    label = re.match(LABEL, title)
    return label.group(0) if label else title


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
    texts = {}
    for page in pages:
        rel = page.relative_to(root)
        text = page.read_text(encoding="utf-8", errors="replace")
        for ref in sorted(set(UNRESOLVED.findall(text))):
            errors.append(f"{rel}: unresolved cross-reference {ref}")

        for link, line in parsed[page].links:
            target, fragment = resolve(page, root, link)
            if target is None:
                continue
            if not target.exists():
                errors.append(f"{rel}:{line}: broken link {link}")
                continue
            if fragment and target.suffix == ".html" and fragment not in ids_of(target):
                errors.append(f"{rel}:{line}: missing anchor {link}")

        for claim in (m for pattern in CLAIMS for m in pattern.finditer(text)):
            target, fragment = resolve(page, root, html.unescape(claim["href"]))
            if not target or not fragment or not target.exists():
                continue
            if target not in texts:
                texts[target] = target.read_text(encoding="utf-8", errors="replace")
            actual = block_label(texts[target], fragment)
            stated = " ".join(claim["label"].split())
            if actual and actual != stated:
                errors.append(f"{rel}: says {stated} for {claim['href']}, which is {actual}")

    for error in errors:
        print(error)
    print(f"Checked {len(pages)} pages: {len(errors)} problem(s).")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
