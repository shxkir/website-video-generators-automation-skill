"""Copy the words of a live site's pages into a JSON file, unchanged.

    python3 import-pages.py https://www.example.com out.json product pricing privacy

Reads server-rendered or prerendered HTML inside <main>. A page built only in
the browser comes out empty.
"""
import json, re, sys, urllib.request
from html import unescape
from html.parser import HTMLParser

SKIP = {'svg', 'figure', 'form', 'button', 'nav', 'video', 'script', 'style', 'select'}
VOID = {'br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr'}
BLOCK = {'h1': 'h1', 'h2': 'h2', 'h3': 'h3', 'h4': 'h3', 'dt': 'h3', 'summary': 'h3', 'p': 'p', 'dd': 'p', 'li': 'li', 'td': 'p', 'th': 'h3'}


class Read(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inmain = False
        self.skip = []
        self.open = []
        self.out = []
        self.kick = None
        self.kicked = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'main':
            self.inmain = True
        if not self.inmain or tag in VOID:
            if tag == 'br' and self.open:
                self.open[-1][1].append(' ')
            return
        cls = a.get('class') or ''
        if self.skip:
            if tag == self.skip[0]:
                self.skip.append(tag)
            return
        if self.kick:
            self.kick.append(tag)
            return
        if re.search(r'kicker', cls) and self.open and self.open[-1][0] == 'h1':
            self.kick = [tag]
            return
        if tag == 'button' and re.search(r'faq', cls):
            self.flush()
            self.open.append(['h3', []])
            return
        if tag in SKIP or a.get('aria-hidden') in ('true', '') and 'aria-hidden' in a or re.search(r'\b(cta|sr-only|btn-row|console|cc)\b|^cta', cls):
            self.skip = [tag]
            return
        if tag in BLOCK:
            self.flush()
            self.open.append([BLOCK[tag], []])
        elif tag in ('span', 'strong', 'small', 'em', 'b') and self.open and self.open[-1][1]:
            self.open[-1][1].append(' ')

    def handle_endtag(self, tag):
        if self.kick:
            if tag in self.kick:
                self.kick.pop()
            return
        if self.skip:
            if tag == self.skip[0]:
                self.skip.pop()
            return
        if tag == 'main':
            self.flush()
            self.inmain = False
        if tag in BLOCK:
            self.flush()

    def flush(self):
        while self.open:
            kind, parts = self.open.pop()
            text = re.sub(r'\s+', ' ', ''.join(parts)).strip()
            text = re.sub(r' ([,.;:!?’”)])', r'\1', text)
            if text:
                self.out.append([kind, text])

    def handle_data(self, data):
        if not self.inmain or self.skip:
            return
        if self.kick:
            self.kicked.append(data)
            return
        if self.open:
            self.open[-1][1].append(data)
        elif data.strip():
            self.out.append(['loose', re.sub(r'\s+', ' ', data).strip()])


if len(sys.argv) < 4:
    sys.exit(__doc__)
BASE, OUT, PATHS = sys.argv[1].rstrip('/'), sys.argv[2], [p.strip('/') for p in sys.argv[3:]]


def found(pattern, html):
    m = re.search(pattern, html, re.S)
    return unescape(m.group(1)).strip() if m else ''


pages = {}
for path in PATHS:
    html = urllib.request.urlopen(urllib.request.Request(f'{BASE}/{path}', headers={'User-Agent': 'page-import'}), timeout=30).read().decode()
    r = Read()
    r.feed(html)
    meta = {'title': found(r'<title>(.*?)</title>', html), 'description': found(r'<meta name="description" content="(.*?)"', html)}
    pages[path] = {'meta': meta, 'kicker': ' '.join(r.kicked).strip(), 'blocks': r.out}
    if not r.out:
        print(f'{path}: nothing found inside <main>', file=sys.stderr)

# ---- blocks -> sections -------------------------------------------------
def name(path):
    return path.rsplit('/', 1)[-1].replace('-', ' ').capitalize() or 'Home'


def sections(path, blocks):
    title, lede, out, eyebrow, cur, group, when = '', '', [], name(path), None, None, ''
    blocks = [b for b in blocks if not re.fullmatch(r'\d+|Showing .*|Explorer', b[1])]

    def add(kind, text):
        nonlocal group
        if cur is None:
            return
        if group is None:
            group = {'h': '', 'body': []}
            cur['groups'].append(group)
        group['body'].append([kind, text])

    def head(text):
        nonlocal group, when
        if cur is None:
            return
        group = {'h': text, 'body': [['p', when]] if when else []}
        when = ''
        cur['groups'].append(group)

    for i, (kind, text) in enumerate(blocks):
        nxt = blocks[i + 1] if i + 1 < len(blocks) else ['', '']
        if kind == 'h1':
            title = text
        elif kind == 'h2':
            cur = {'eyebrow': eyebrow, 'title': text, 'lede': '', 'groups': []}
            out.append(cur)
            group, eyebrow = None, name(path)
        elif nxt[0] == 'h2' and len(text) < 45:
            eyebrow = text
        elif cur is None:
            if kind == 'p' and not lede:
                lede = text
        elif kind == 'p' and not cur['groups'] and not cur['lede']:
            cur['lede'] = text
        elif kind == 'h3':
            head(text)
        elif kind == 'li' and re.match(r'\d\d(?!\d)', text):
            rest = text[2:].strip()
            if nxt[0] == 'h3':
                when = rest
            else:
                head(rest)
        elif kind == 'loose' and len(text) < 45:
            if nxt[0] == 'p' or (nxt[0] == 'loose' and len(nxt[1]) >= 45):
                head(text)
            else:
                add('li', text)
        else:
            add('li' if kind == 'li' else 'p', text)
    return title, lede, [s for s in out if s['groups'] or s['lede']]


built = {}
for path, page in pages.items():
    title, lede, secs = sections(path, page['blocks'])
    built[path] = {'meta': page['meta'], 'nav': name(path), 'title': title, 'lede': lede, 'sections': secs}
json.dump(built, open(OUT, 'w'), indent=1, ensure_ascii=False)
