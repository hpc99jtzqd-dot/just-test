#!/usr/bin/env python3
"""루틴 페이지 빌드: routines/<이름>/src.html → routines/<이름>/index.html (한 파일로 열리는 페이지).

src.html 안의 자리표시자 두 개를 채운다(둘 다 <head> 안에 정확히 한 번).
  <!--@FONT@-->    oiphorion/src/font-sans.css (Pretendard를 추린 'Oi Sans', data: URI)
  <!--@TOKENS@-->  shared/tokens.css (점·선·면 토큰과 바탕)
사용: python3 routines/build.py            # 모든 루틴
      python3 routines/build.py yoga sleep # 고른 루틴만
"""
import re
import sys
from pathlib import Path

R = Path(__file__).resolve().parent
TOKENS = (R / "shared" / "tokens.css").read_text(encoding="utf-8")
FONT = (R.parent / "oiphorion" / "src" / "font-sans.css").read_text(encoding="utf-8")
extra = re.search(r"/\*@chars (.*?) @\*/", FONT, re.S)
KS = {bytes([a, b]).decode("euc-kr") for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
HAVE = KS | set(extra.group(1) if extra else "")

names = sys.argv[1:] or sorted(p.parent.name for p in R.glob("*/src.html"))
bad = 0
for name in names:
    src = R / name / "src.html"
    if not src.exists():
        print(f"{name}: {src} 없음")
        bad += 1
        continue
    html = src.read_text(encoding="utf-8")
    ok = True
    for mark in ("<!--@FONT@-->", "<!--@TOKENS@-->"):
        if html.count(mark) != 1:
            print(f"{name}: {mark}가 정확히 한 번 있어야 한다")
            ok = False
    if re.search(r"""(?:src|href)\s*=\s*["']?(?:https?:)?//""", html) or "@import" in html:
        print(f"{name}: 외부 자원을 부른다(src/href가 http). 페이지 안에 넣는다")
        ok = False
    if not ok:
        bad += 1
        continue
    out = (html.replace("<!--@FONT@-->", "<style>\n" + FONT + "\n</style>")
               .replace("<!--@TOKENS@-->", "<style>\n" + TOKENS + "\n</style>"))
    for asset in ("panel.css", "local.js"):
        out = out.replace("<!--@" + asset + "@-->", (R / "shared" / asset).read_text(encoding="utf-8"))
    (R / name / "index.html").write_text(out, encoding="utf-8")
    missing = sorted({c for c in html if ord(c) > 0x7E and not c.isspace()} - HAVE)
    msg = f"{name}: index.html {len(out.encode('utf-8')):,}바이트"
    if missing:
        msg += f" · 본문 글꼴에 없는 글자 {len(missing)}개(시스템 글꼴로 보임, 되도록 다른 말로): {''.join(missing)}"
    print(msg)
sys.exit(1 if bad else 0)
