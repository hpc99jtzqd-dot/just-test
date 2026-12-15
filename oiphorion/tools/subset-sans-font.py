#!/usr/bin/env python3
"""본문 글꼴(Pretendard 가변 글꼴)을 추려 src/font-sans.css로 만든다.

  python3 tools/subset-sans-font.py     (pip install fonttools brotli, npm 필요)

아티팩트는 Google Fonts 말고는 글꼴을 내려받지 못해서(CSP) data: URI로 페이지 안에 넣는다.
Pretendard 전체(가변 woff2 약 2MB)는 너무 커서 다음 글자만 남긴다.
  - KS X 1001 한글 2,350자와 한글 자모: 책상·주차장·채석장에 민이 직접 쓰는 글도 같은 글꼴로 보이게
  - 페이지 원본(src/의 html·js)에 나오는 모든 글자: 2,350자 밖의 글자도 빠지지 않게
  - 영문·숫자·문장 부호
글을 고쳐 새 글자가 생기면 build.py가 "본문 글꼴에 없는 글자"를 알려 준다. 그때 이 스크립트를 다시 돌린다.
@chars에는 살펴본 글자를 모두 적는다(Pretendard에 없는 ▸ ✕ 같은 글자는 다른 글꼴로 보이고, 빌드가 다시 알리지 않는다).
원본은 npm pretendard (SIL OFL 1.1, © Kil Hyung-jin, 예약 이름 Pretendard).
예약 이름 조항에 따라 추린 글꼴의 이름은 'Oi Sans'로 바꾼다. 굵기 축(wght)은 그대로 둔다.
"""
import base64, pathlib, subprocess, tarfile, tempfile
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
VERSION = "1.3.9"

page = "".join(p.read_text(encoding="utf-8") for p in sorted(SRC.iterdir())
               if p.suffix in (".html", ".js", ".css", ".svg") and not p.name.startswith("font-"))
ks = {bytes([a, b]).decode("euc-kr") for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
jamo = {chr(c) for c in range(0x3131, 0x3164)}
latin = {chr(c) for c in range(0x20, 0x7F)} | set("·…–—‘’“”«»→←↑↓↗×÷±≈≠≤≥°%‰※✓✕◆◇○●■□▲△▶▸▾ⓘ①②③④⑤ıﬁﬂ  ")
want = sorted({c for c in page if c > " "} | ks | jamo | latin)

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["npm", "pack", f"pretendard@{VERSION}", "--silent"], cwd=tmp, check=True, stdout=subprocess.DEVNULL)
    with tarfile.open(next(pathlib.Path(tmp).glob("*.tgz"))) as t:
        t.extract("package/dist/public/variable/PretendardVariable.ttf", tmp, filter="data")
    font = TTFont(pathlib.Path(tmp) / "package/dist/public/variable/PretendardVariable.ttf")
    have = set(font.getBestCmap())
    chars = [c for c in want if ord(c) in have]
    opts = subset.Options(flavor="woff2", layout_features=["kern", "tnum", "case", "ccmp", "locl", "mark", "mkmk", "liga", "calt"],
                          name_IDs=["*"], name_languages=["*"], notdef_outline=True, hinting=False)
    sub = subset.Subsetter(opts); sub.populate(text="".join(chars)); sub.subset(font)
    for rec in font["name"].names:
        s = rec.toUnicode()
        if rec.nameID in (1, 4, 16, 21): rec.string = s.replace("Pretendard Variable", "Oi Sans").replace("Pretendard", "Oi Sans")
        elif rec.nameID in (3, 6, 20, 25): rec.string = s.replace("PretendardVariable", "OiSans").replace("Pretendard", "OiSans")
    out = pathlib.Path(tmp) / "sans.woff2"
    font.flavor = "woff2"; font.save(out)
    data = out.read_bytes()

css = ("/* 본문 글꼴: Pretendard 가변 글꼴(굵기 축 그대로). tools/subset-sans-font.py가 만든 파일이다(손으로 고치지 말 것).\n"
       "   KS X 1001 한글 2,350자 + 페이지에 나오는 글자 + 영문·숫자·부호만 추렸다.\n"
       "   © Kil Hyung-jin, SIL Open Font License 1.1. 예약 이름(Pretendard) 조항에 따라 추린 글꼴의 이름은 'Oi Sans'다. */\n"
       "/*@chars " + "".join(c for c in want if ord(c) > 0x7E and c not in ks).replace("*/", "* /") + " @*/\n"
       '@font-face{font-family:"Oi Sans";font-weight:45 920;font-style:normal;font-display:swap;'
       'src:url(data:font/woff2;base64,' + base64.b64encode(data).decode() + ') format("woff2")}\n')
(SRC / "font-sans.css").write_text(css, encoding="utf-8")
print(f"src/font-sans.css: 글자 {len(chars)}개(한글 {sum('가' <= c <= '힣' for c in chars)}), woff2 {len(data):,} bytes")
