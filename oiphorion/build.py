#!/usr/bin/env python3
"""오이포리온 빌드: src/ 조각과 cpp/study_os.cpp를 한 장짜리 HTML로 합친다.

  python3 build.py            → dist/artifact.html (claude.ai 아티팩트용, <head>/<body> 없이)
                                 dist/index.html    (브라우저로 바로 여는 독립 파일)
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).parent
S = ROOT / "src"
read = lambda p: (S / p).read_text(encoding="utf-8")

# C++ 앵커: "// @anchor 이름" ~ "// @end 이름" 줄은 페이지에 넣을 때 지우고, 지운 뒤의 줄 번호로 범위를 계산한다.
# 그래서 C++를 고쳐도 두루마리의 발췌가 어긋나지 않는다.
src_lines = (ROOT / "cpp" / "study_os.cpp").read_text(encoding="utf-8").rstrip("\n").split("\n")
MARK = re.compile(r"^\s*// @(anchor|end) (\S+)\s*$")
kept, open_, anchors, errs = [], {}, {}, []
for no, line in enumerate(src_lines, 1):
    m = MARK.match(line)
    if not m:
        kept.append(line); continue
    kind, name = m.groups()
    if kind == "anchor":
        if name in open_ or name in anchors: errs.append(f"{no}행: 앵커 '{name}'가 두 번 열림")
        open_[name] = len(kept) + 1
    elif name not in open_:
        errs.append(f"{no}행: 열리지 않은 앵커 '{name}'를 닫음")
    else:
        anchors[name] = [open_.pop(name), len(kept)]
errs += [f"앵커 '{n}'가 닫히지 않음" for n in open_]
errs += [f"앵커 '{n}'가 비어 있음" for n, (a, b) in anchors.items() if a > b]
cpp = "\n".join(kept) + "\n"
cpp_lines = len(kept)

# 집을 나서는 시각은 C++의 LEAVE_AT 한 줄이 원본이다
lm = re.search(r"LEAVE_AT\s*=\s*\{([\d,\s]+)\}", cpp)
leave = [int(x) for x in lm.group(1).split(",")] if lm else []
if len(leave) != 4: errs.append("LEAVE_AT에서 월~목 출발 시각 4개를 읽지 못함")

head = (read("head.html")
        .replace("/*@NODES_CSS@*/", read("font-sans.css") + "\n" + read("font-hand.css") + "\n" + read("nodes.css") + "\n" + read("week.css") + "\n" + read("desk.css") + "\n" + read("quarry.css") + "\n" + read("morning.css") + "\n" + read("rthub.css"))
        .replace("/*@SCROLL_CSS@*/", read("scroll.css"))
        .replace("/*@ATLAS_CSS@*/", read("atlas.css"))
        .replace("/*@MOTION_CSS@*/", read("motion.css")))
js = "\n".join(read(f) for f in ["data.js", "school.js", "routines.js", "journey.js", "scroll.js", "desk.js", "quarry.js", "experiment.js", "alarm-qr.js", "morning.js", "rthub.js", "map-scenes.js", "atlas.js", "boy.js", "map.js", "week.js"])
# 루틴 일곱 장(../routines/<이름>/src.html): 글꼴·토큰 자리표시자는 남겨 두고(열 때 rthub.js가 채운다) 줄 앞 들여쓰기와 빈 줄을 걷어 넣는다
RT = ROOT.parent / "routines"
rt_pages = {}
for n in ["kitchen", "body", "reading", "writing", "yoga", "oracle", "sleep"]:
    h = (RT / n / "src.html").read_text(encoding="utf-8")
    for a in ("panel.css", "local.js"):
        h = h.replace("<!--@" + a + "@-->", (RT / "shared" / a).read_text(encoding="utf-8"))
    rt_pages[n] = re.sub(r"\n{2,}", "\n", re.sub(r"(?m)^[ \t]+", "", h))
dump = lambda v: json.dumps(v, ensure_ascii=False).replace("</", "<\\/").replace("<!--", "<\\!--")  # 스크립트 안에서 HTML 파서가 끊지 않게
js = js.replace("__RT_PAGES__", dump(rt_pages)).replace("__RT_TOKENS__", dump((RT / "shared" / "tokens.css").read_text(encoding="utf-8")))
js = js.replace("__CPP__", json.dumps(cpp, ensure_ascii=False).replace("</", "<\\/"))
js = js.replace("__ANCHORS__", json.dumps(anchors)).replace("__LEAVE__", json.dumps(leave))

# 두루마리가 부르는 앵커 이름이 C++에 다 있는지 점검: cpp:[["이름","설명"], …]
blocks_src = read("data.js") + read("school.js")
used = set()
for m in re.finditer(r"cpp:\[", blocks_src):
    depth, k = 0, m.end() - 1
    while True:
        depth += {"[": 1, "]": -1}.get(blocks_src[k], 0)
        if depth == 0: break
        k += 1
    used |= set(re.findall(r'\["([^"]+)",', blocks_src[m.end():k]))
errs += [f"없는 앵커를 부름: '{n}'" for n in sorted(used - anchors.keys())]
if errs:
    sys.exit("빌드 중단\n  " + "\n  ".join(errs))
# 손글씨 글꼴(을지로체)은 쓰는 글자만 추려 넣었다. 글을 고쳐 새 글자가 생겼으면 알려 준다(그 글자만 다른 글꼴로 보인다)
hand = re.search(r"/\*@chars (.*?) @\*/", read("font-hand.css"), re.S)
hand_text = read("data.js") + read("school.js") + read("routines.js")
missing = sorted({c for c in hand_text if "가" <= c <= "힣"} - set(hand.group(1) if hand else ""))
if missing: print("참고: 손글씨 글꼴에 없는 글자", "".join(missing), "→ python3 tools/subset-hand-font.py")
# 본문 글꼴(Pretendard → Oi Sans)도 KS X 1001 한글 2,350자 + 페이지 글자만 넣었다. 새 글자가 생겼으면 알려 준다
sans = re.search(r"/\*@chars (.*?) @\*/", read("font-sans.css"), re.S)
ks = {bytes([a, b]).decode("euc-kr") for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
sans_text = "".join(p.read_text(encoding="utf-8") for p in sorted(S.iterdir()) if p.suffix in (".html", ".js", ".css", ".svg") and not p.name.startswith("font-"))
missing = sorted({c for c in sans_text if ord(c) > 0x7E} - ks - set(sans.group(1) if sans else ""))
if missing: print("참고: 본문 글꼴에 없는 글자", "".join(missing), "→ python3 tools/subset-sans-font.py")
unused = sorted(anchors.keys() - used)
if unused: print("참고: 아무 블록도 부르지 않는 앵커", unused)

page = head + "\n" + read("body.html").replace("<!--@BOY@-->", read("boy.svg")) + "\n<script>\n" + js + "\n</script>\n"
dist = ROOT / "dist"; dist.mkdir(exist_ok=True)
(dist / "artifact.html").write_text(page, encoding="utf-8")
skeleton = ('<!doctype html>\n<html lang="ko"><head><meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
            '<style>:root{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}'
            'img{max-width:100%}[hidden]{display:none!important}</style>\n</head><body>\n')
(dist / "index.html").write_text(skeleton + page + "</body></html>\n", encoding="utf-8")
print(f"dist/artifact.html, dist/index.html ({len(page):,} bytes), study_os.cpp {cpp_lines}줄(앵커 {len(anchors)}개 제외)")
# 게임과 같은 모델을 별도 데이터나 저장소 없이 돌려 볼 수 있다.
portrait = read("boy.svg").replace('viewBox="-6 -16 52 66"', 'viewBox="-6 -10 52 62"')
(dist / "boy.html").write_text(
    read("turntable.html").replace("/*@MODEL@*/", read("boy.js")).replace("<!--@PORTRAIT@-->", portrait),
    encoding="utf-8")
