# -*- coding: utf-8 -*-
"""공식 홈페이지 게시판을 처음 글까지 전부 내려받아 F드라이브에 보관한다.
홈페이지에 올라가는 자료(repo/data)는 건드리지 않는다.
이미 받은 게시판은 건너뛴다. 한 게시판만 받으려면 코드를 뒤에 붙인다."""
import os, sys, json, time

OUT = r'F:\#한성교회\홈페이지 원본'
TOOLS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TOOLS)
import scrape

scrape.ROOT = OUT
scrape.CUTOFF = '1900-01-01'      # 날짜 제한 없음 = 첫 글까지
scrape.MIN_POSTS = 10 ** 9

os.makedirs(os.path.join(OUT, 'data'), exist_ok=True)

codes = sys.argv[1:] or list(scrape.BOARDS)
print()
print('받는 곳:', OUT)
print('게시판', len(codes), '개')
print()
done, skip = [], []
for code in codes:
    name = scrape.BOARDS[code][1]
    f = os.path.join(OUT, 'data', code + '.json')
    if os.path.exists(f) and os.path.getsize(f) > 100:
        n = len(json.load(open(f, encoding='utf-8')).get('posts', []))
        print('  건너뜀  %-16s 이미 받음 %d건' % (name, n))
        skip.append(name); continue
    t = time.time()
    try:
        scrape.scrape(code)
        n = len(json.load(open(f, encoding='utf-8')).get('posts', []))
        print('  받음    %-16s %d건  %d분' % (name, n, (time.time() - t) / 60))
        done.append(name)
    except Exception as e:
        print('  실패    %-16s %s' % (name, e))

tot = sz = 0
for root, _, fs in os.walk(OUT):
    for x in fs:
        tot += 1
        try: sz += os.path.getsize(os.path.join(root, x))
        except OSError: pass
print()
print('새로 받은 게시판', len(done), '개 / 건너뛴 것', len(skip), '개')
print('보관함 전체 파일 %s개, %.1f GB' % (format(tot, ','), sz / 1024 ** 3))
print()
print('다시 돌리면 아직 안 받은 게시판만 이어서 받습니다.')
