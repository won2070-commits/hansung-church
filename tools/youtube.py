# -*- coding: utf-8 -*-
"""유튜브에 올라온 새 영상을 홈페이지 게시판에 넣는다.

한성교회 Happy People 채널의 공개 목록(RSS, 최근 15개)을 읽어 제목으로 게시판을 가르고,
아직 없는 영상만 data/<code>.json 에 더한다. 제목이 어느 규칙에도 맞지 않으면 건너뛰고 적어 둔다.

  python tools/youtube.py          넣는다
  python tools/youtube.py --dry    넣지 않고 무엇이 들어갈지만 보여 준다
  python tools/youtube.py --check  이미 있는 글 제목으로 가르기·뽑기가 맞는지 대조한다

제목 쓰는 방식이 바뀌면 엉뚱한 게시판으로 가거나 건너뛴다. RULES 를 고치면 된다.
"""
import io, json, os, re, sys, urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHANNEL = 'UCwg1mSaYYvY4zzxyCnjgo7A'          # 한성교회 Happy People
FEED = f'https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL}'
SERMON = {'worship01_1','worship01_2','worship01_3','worship01_4','worship01_5','worship01_7','special02','dawn_daily'}  # 설교자·성경을 적는 게시판
NEW_SEQ_FROM = 900000000                       # 새 글 번호는 여기서부터 (옛 게시판 번호와 겹치지 않게)

# 제목 틀 하나:  [예배이름] 설교제목 (성경구절)_설교자_날짜
# 대괄호 안이 아래 이름이면 바로 그 게시판으로 간다. 이것이 앞으로 쓸 틀이다.
NAMES = {
 '주일설교': 'worship01_1', '새벽예배': 'dawn_daily',
 '수요오전예배': 'worship01_3', '수요저녁예배': 'worship01_3', '수요예배': 'worship01_3',
 '특별집회': 'worship01_4', '금요성령집회': 'worship01_4', '특별새벽기도회': 'worship01_4',
 '청년예배': 'worship01_5', '화요전도예배': 'worship01_7',
 '주일찬양': 'worship02_1', '금요찬양': 'worship02_2', '찬양대': 'worship02_3',
}

# 지금까지 쓰던 제목도 그대로 받는다. 위에서부터 먼저 맞는 규칙을 쓴다.
# (정규식, 게시판 code, 게시판 이름)
RULES = [
 (r'주일예배실황.*찬양',              'worship02_1', '주일찬양'),
 (r'찬양대\s*\(',                     'worship02_3', '찬양대'),
 (r'^\[한성교회 금요성령집회',        'worship01_4', '특별집회'),
 (r'^한성교회 금요성령집회\s*\[',     'worship02_2', '금요찬양'),
 (r'^\[수요(오전|저녁)예배\]',        'worship01_3', '수요예배'),
 (r'^\[청년부 주일예배',              'worship01_5', '청년예배설교'),
 (r'^\[주일예배 \d부\]',             'worship01_5', '청년예배설교'),
 (r'뉴액츠',                          'worship01_5', '청년예배설교'),
 (r'찬양인도',                        'worship02_2', '금요찬양'),
 (r'^\[한성교회 주일예배',            'worship01_1', '주일설교'),
 (r'화요전도예배',                    'worship01_7', '화요전도예배'),
 (r'특별새벽기도회',                  'worship01_4', '특별집회'),   # 2022년 뒤로 특새도 특별집회에 넣는다
 (r'새벽예배',                        'dawn_daily',  '새벽예배'),
 (r'(성탄|부활|추수감사|송구영신|신년).{0,6}예배', 'worship01_4', '특별집회'),
]
# 일부러 넣지 않는 것 (게시판이 없거나 홈페이지에 올리던 것이 아니다)
SKIP = [
 (r'#한성교회|#shorts',   '쇼츠'),
 (r'발표회|예배 안내|예고', '게시판에 올리던 것이 아니다'),
]

def feed(url=FEED):
    """채널의 최근 영상. [(videoId, 제목, 올린날 YYYY-MM-DD, 설명란)]"""
    req = urllib.request.Request(url, headers={'User-Agent': 'hansung-church-site'})
    s = urllib.request.urlopen(req, timeout=30).read().decode('utf-8')
    out = []
    for e in re.findall(r'<entry>(.*?)</entry>', s, re.S):
        vid = re.search(r'<yt:videoId>(.*?)</yt:videoId>', e)
        ttl = re.search(r'<media:title>(.*?)</media:title>', e)
        pub = re.search(r'<published>(\d{4}-\d{2}-\d{2})', e)
        des = re.search(r'<media:description>(.*?)</media:description>', e, re.S)
        if vid and ttl and pub:
            import html as _h
            out.append((vid.group(1), _h.unescape(ttl.group(1)), pub.group(1),
                        _h.unescape(des.group(1))[:400] if des else ''))
    return out

def where(title):
    """제목으로 게시판 고르기. (code, 이름) 또는 (None, 건너뛰는 까닭)"""
    m = re.match(r'\s*\[\s*([^\]]+?)\s*\]', title)       # 맨 앞 대괄호 안이 예배 이름이면 그 게시판
    if m and m.group(1) in NAMES:
        return NAMES[m.group(1)], m.group(1)
    for pat, why in SKIP:
        if re.search(pat, title): return None, why
    for pat, code, name in RULES:
        if re.search(pat, title): return code, name
    return None, '제목이 규칙에 맞지 않는다'

DATE_PATS = [
    (r'(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})',  False),   # 2026.12.20
    (r'_(20\d{2})(\d{2})(\d{2})(?:\D|$)',         False),   # _20261216
    (r'(?:^|[_\s])(\d{2})\.(\d{1,2})\.(\d{1,2})', True),    # 26.11.17
    (r'_(\d{2})(\d{2})(\d{2})(?:\D|$)',           True),    # _261216
]

def when(title, fallback):
    """제목에 적힌 예배 날짜. 없으면 유튜브에 올린 날."""
    for pat, short in DATE_PATS:
        m = re.search(pat, title)
        if not m: continue
        y, mo, d = m.groups()
        y = int(('20' + y) if short else y)
        mo, d = int(mo), int(d)
        if 2000 <= y <= 2100 and 1 <= mo <= 12 and 1 <= d <= 31:
            return f'{y:04d}-{mo:02d}-{d:02d}'
    return fallback

BOOKS = ('창세기|출애굽기|레위기|민수기|신명기|여호수아|사사기|룻기|사무엘[상하]|열왕기[상하]|역대[상하]|에스라|느헤미야|에스더|욥기|시편|잠언|전도서|아가|이사야|예레미야|예레미야애가|에스겔|다니엘|호세아|요엘|아모스|오바댜|요나|미가|나훔|하박국|스바냐|학개|스가랴|말라기|마태복음|마가복음|누가복음|요한복음|사도행전|로마서|고린도[전후]서|갈라디아서|에베소서|빌립보서|골로새서|데살로니가[전후]서|디모데[전후]서|디도서|빌레몬서|히브리서|야고보서|베드로[전후]서|요한[일이삼]서|유다서|요한계시록')

def bible(title):
    """제목 속 성경 구절. 괄호 안에 있든 없든 잡는다."""
    m = re.search(r'\(\s*(' + BOOKS + r')\s*([\d:\-,\s~]+)\)', title)
    if not m:
        m = re.search(r'(' + BOOKS + r')\s*(\d+:[\d\-~,\s]*\d)', title)
    return f'{m.group(1)} {m.group(2).strip()}' if m else ''

DATE_TAIL = r'_\s*(?:20\d{6}|\d{6}|20\d{2}[.\-]\d{1,2}[.\-]\d{1,2}|\d{2}[.\-]\d{1,2}[.\-]\d{1,2})\s*$'
ROLE = r'목사|전도사|강도사|선교사|사모|간사|장로|집사|권사|교수|대표|원장|소장|부사장|담임'

def preacher(title):
    """제목 뒤쪽, 마지막 밑줄 다음의 사람. 「이정규 목사 (시광교회 담임)」처럼 괄호 설명까지 그대로 쓴다."""
    t = re.sub(DATE_TAIL, '', title.strip()).strip()
    if '_' not in t:                       # 새벽예배처럼 밑줄 없이 끝에 이름이 오는 제목
        m = re.search(r'([가-힣]{2,4}\s*(?:' + ROLE + r'))\s*$', t)
        return re.sub(r'\s+', ' ', m.group(1)) if m else ''
    tail = t.rsplit('_', 1)[1].strip()
    if not tail or len(tail) > 60: return ''
    if not re.search(r'[가-힣]', tail): return ''
    if re.search(ROLE, tail) or len(tail) <= 6:
        return re.sub(r'\s+', ' ', tail)
    return ''

def load(code):
    p = os.path.join(ROOT, 'data', f'{code}.json')
    return p, json.load(open(p, encoding='utf-8'))

def run(dry=False):
    vids = feed()
    print(f'유튜브에서 {len(vids)}개를 읽었다.\n')
    added, skipped, changed = [], [], {}
    for vid, title, pub, desc in reversed(vids):            # 오래된 것부터
        code, why = where(title)
        if not code:
            skipped.append((title, why)); continue
        if code not in changed:
            changed[code] = load(code)
        path, d = changed[code]
        if any(vid in (p.get('youtube') or []) for p in d['posts']):
            continue                                   # 이미 있다
        seq = max([NEW_SEQ_FROM] + [int(p['seq']) for p in d['posts'] if str(p['seq']).isdigit()]) + 1
        d['posts'].insert(0, {
            'seq': seq, 'title': title, 'date': when(title, pub), 'views': 0,
            'bible': (bible(title) or bible(desc)) if code in SERMON else '',
            'preacher': preacher(title) if code in SERMON else '',
            'youtube': [vid], 'body': '', 'files': [], 'images': [],
        })
        added.append((d.get('name'), title, when(title, pub)))

    if added:
        print(f'새로 넣을 것 {len(added)}개')
        for name, t, dt in added: print(f'  [{name}] {dt}  {t[:60]}')
    else:
        print('새로 넣을 것 없음')
    if skipped:
        print(f'\n건너뛴 것 {len(skipped)}개')
        for t, why in skipped: print(f'  ({why}) {t[:60]}')

    if added and not dry:
        for code, (path, d) in changed.items():
            if not any(a[0] == d.get('name') for a in added): continue   # 안 바뀐 게시판은 그대로 둔다
            d['posts'].sort(key=lambda p: (p.get('date', ''), int(p['seq']) if str(p['seq']).isdigit() else 0), reverse=True)
            with open(path, 'w', encoding='utf-8', newline='\n') as fp:   # tools/scrape.py 와 같은 모양으로
                json.dump(d, fp, ensure_ascii=False, indent=0)
        print('\n넣었다.')
    return len(added)

RECENT = '2026-07-01'      # 대조는 요즘 쓰는 제목 방식만 본다

def check():
    """이미 있는 글 제목으로 가르기·날짜·성경·설교자 뽑기를 대조한다."""
    import glob
    bad = 0; n = 0
    for f in sorted(glob.glob(os.path.join(ROOT, 'data', '*.json'))):
        code = os.path.basename(f)[:-5]
        if code == 'site': continue
        d = json.load(open(f, encoding='utf-8'))
        if not any(r[1] == code for r in RULES): continue
        for p in d['posts'][:40]:
            if p.get('date', '') < RECENT: continue
            n += 1
            got, _ = where(p['title'])
            if got != code:
                bad += 1
                print(f'  가르기 틀림 {code} <- {got}  {p["title"][:58]}')
            elif when(p['title'], p['date']) != p['date']:
                bad += 1
                print(f'  날짜 {p["date"]} <- {when(p["title"], p["date"])}  {p["title"][:52]}')
            elif p.get('bible') and bible(p['title']).replace(' ', '') != p['bible'].replace(' ', ''):
                bad += 1
                print(f'  성경 「{p["bible"]}」 <- 「{bible(p["title"])}」  {p["title"][:44]}')
            elif p.get('preacher') and preacher(p['title']) != p['preacher']:
                bad += 1
                print(f'  설교자 「{p["preacher"]}」 <- 「{preacher(p["title"])}」  {p["title"][:44]}')
    print(f'\n{n}건 가운데 {bad}건 어긋남')

if __name__ == '__main__':
    if '--check' in sys.argv: check()
    else: sys.exit(0 if run('--dry' in sys.argv) >= 0 else 1)
