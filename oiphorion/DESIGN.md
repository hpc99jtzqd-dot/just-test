---
version: point-line-plane
name: Euphorion
description: 오이포리온(Euphorion)은 하루를 햇살 든 들판의 산책으로, 한 주를 정상으로 가는 등정으로 보여 주는 공부 운영체제다. 그림은 3D 들판 하나뿐이고, 그 위의 화면은 칸딘스키의 『점·선·면』처럼 세 가지 형태로만 만든다. 점({colors.sun})은 '지금', 선은 구조와 길, 면은 판과 행동이다. 아이콘·삽화·알약 단추·그림자를 쓰지 않는다.

colors:
  sun: "#e0502c"
  sun-deep: "#b8391a"
  primary: "#1d2422"
  primary-bright: "#e0502c"
  on-primary: "#f7f5ef"
  go: "#1d2422"
  go-bright: "#e0502c"
  on-go: "#f7f5ef"
  ink: "#1d2422"
  ink-soft: "#47504c"
  ink-mute: "#5c6561"
  surface: "#ffffff"
  surface-sheet: "#f2f0e9"
  surface-selected: "#e6e3d9"
  surface-glass: "#f7f5ef"
  hairline: "#dcd9d1"
  hairline-strong: "#a9aba4"
  focus-surface: "#1d2422"
  focus-surface-top: "#1d2422"
  on-focus: "#f7f5ef"
  on-focus-soft: "#d6d9d3"
  on-focus-accent: "#f2a48c"
  on-focus-warn: "#ffd59a"
  stone: "#6b5724"
  stone-tint: "#e7e3d4"
  stone-line: "#8a8366"
  danger: "#b3261e"
  danger-tint: "#f8e6e1"
  warn: "#7a3410"
  warn-tint: "#f5e9d6"
  warn-line: "#d9a45f"
  scrim: "#161b1a"
  paper: "#f1ece0"
  paper-ink: "#2e2a22"
  paper-ink-soft: "#5b5344"
  paper-red: "#b8391a"
  paper-blue: "#24504b"

typography:
  display:
    fontFamily: Pretendard
    fontSize: 26px
    fontWeight: 650
    lineHeight: 1
    letterSpacing: -0.02em
  title-lg:
    fontFamily: Pretendard
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.03em
  title-md:
    fontFamily: Pretendard
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.025em
  title-sm:
    fontFamily: Pretendard
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.015em
  clock:
    fontFamily: Pretendard
    fontSize: 84px
    fontWeight: 200
    lineHeight: 1
    letterSpacing: -0.04em
    fontFeature: '"tnum" 1'
  body-lg:
    fontFamily: Pretendard
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: Pretendard
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: Pretendard
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Pretendard
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.45
  caption:
    fontFamily: Pretendard
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
  eyebrow:
    fontFamily: Pretendard
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
  button:
    fontFamily: Pretendard
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.2
  button-sm:
    fontFamily: Pretendard
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.2
  code:
    fontFamily: Nanum Gothic Coding
    fontSize: 14px
    fontWeight: 400
    lineHeight: 24px
  hand:
    fontFamily: BM Euljiro
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.3

rounded:
  none: 0px
  point: 999px

spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
  atlas-gutter: 24px
  atlas-bar: 68px
  atlas-stop: 96px
  gutter: 16px
  panel-pad: 18px
  sheet-pad: 24px
  control-h: 40px
  control-h-sm: 34px
  row-h: 54px
  point: 9px
  point-sm: 7px
  rule: 1px
  rule-strong: 2px

components:
  sun-point:
    backgroundColor: "{colors.sun}"
    rounded: "{rounded.point}"
    size: 9px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    height: 40px
    padding: 0 18px
  button-go:
    backgroundColor: "{colors.go}"
    textColor: "{colors.on-go}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    height: 40px
    padding: 0 20px
  button-secondary:
    backgroundColor: "{colors.surface-glass}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    height: 40px
    padding: 0 14px
  button-secondary-small:
    backgroundColor: "{colors.surface-glass}"
    textColor: "{colors.ink}"
    typography: "{typography.button-sm}"
    rounded: "{rounded.none}"
    height: 34px
    padding: 0 12px
  button-on-focus:
    backgroundColor: "{colors.focus-surface}"
    textColor: "{colors.on-focus}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    height: 40px
  button-quiet:
    backgroundColor: "{colors.surface-selected}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.none}"
    height: 34px
    padding: 0 11px
  tab-selected:
    backgroundColor: "{colors.surface-glass}"
    textColor: "{colors.ink}"
    typography: "{typography.button-sm}"
    rounded: "{rounded.none}"
    height: 40px
  day-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-sm}"
    rounded: "{rounded.none}"
    size: 34px
  panel-plane:
    backgroundColor: "{colors.surface-glass}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 18px
  sheet:
    backgroundColor: "{colors.surface-sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 24px
    width: 600px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 12px 14px
  card-selected:
    backgroundColor: "{colors.surface-selected}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  card-warn:
    backgroundColor: "{colors.warn-tint}"
    textColor: "{colors.warn}"
    rounded: "{rounded.none}"
  card-stop:
    backgroundColor: "{colors.danger-tint}"
    textColor: "{colors.danger}"
    rounded: "{rounded.none}"
  stone-filled:
    backgroundColor: "{colors.stone-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  focus-card:
    backgroundColor: "{colors.focus-surface}"
    textColor: "{colors.on-focus}"
    rounded: "{rounded.none}"
    padding: 18px 20px
  now-strip:
    backgroundColor: "{colors.focus-surface}"
    textColor: "{colors.on-focus}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.none}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.none}"
    height: 40px
    padding: 8px 10px
  list-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-lg}"
    height: 54px
  list-row-now:
    backgroundColor: "{colors.surface-selected}"
    textColor: "{colors.ink}"
  map-tag:
    backgroundColor: "{colors.surface-glass}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
  stop-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
  scroll-paper:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
  scroll-hand:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink-soft}"
    typography: "{typography.hand}"
  scroll-link:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-blue}"
    typography: "{typography.body-sm}"
  scroll-seal:
    backgroundColor: "{colors.paper-red}"
    textColor: "{colors.paper}"
    rounded: "{rounded.point}"
    size: 38px
  text-meta:
    backgroundColor: "{colors.surface-sheet}"
    textColor: "{colors.ink-soft}"
    typography: "{typography.body-sm}"
  text-done:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-mute}"
    typography: "{typography.body-lg}"
  divider:
    backgroundColor: "{colors.hairline}"
    height: 1px
  input-border:
    backgroundColor: "{colors.hairline-strong}"
    height: 1px
  focus-card-top:
    backgroundColor: "{colors.focus-surface-top}"
    textColor: "{colors.on-focus-soft}"
    typography: "{typography.body-md}"
  focus-cap:
    backgroundColor: "{colors.focus-surface}"
    textColor: "{colors.on-focus-accent}"
    typography: "{typography.label}"
  focus-warn:
    backgroundColor: "{colors.focus-surface}"
    textColor: "{colors.on-focus-warn}"
    typography: "{typography.body-sm}"
  stone-edge:
    backgroundColor: "{colors.stone-line}"
    width: 1px
  warn-edge:
    backgroundColor: "{colors.warn-line}"
    width: 1px
  overlay-scrim:
    backgroundColor: "{colors.scrim}"
    textColor: "{colors.on-focus}"
  text-quarry:
    backgroundColor: "{colors.surface-glass}"
    textColor: "{colors.stone}"
    typography: "{typography.label}"
  text-sun-deep:
    backgroundColor: "{colors.surface-glass}"
    textColor: "{colors.sun-deep}"
    typography: "{typography.label}"
---

# Euphorion — DESIGN.md

이 파일은 오이포리온 화면의 디자인 규칙이다. 위의 YAML이 정답 값이고, 아래 글은 그 값을 언제 어떻게 쓰는지 설명한다.
CSS에서는 `src/head.html`의 `:root`에 같은 이름의 변수로 들어 있다(`--c-*` 색, `--fs-*` 글자 크기, `--r-*` 모서리, `--s-*` 간격).
새 화면이나 부품을 만들 때는 여기 없는 값을 새로 지어내지 않는다. 꼭 필요하면 이 파일에 먼저 토큰을 더하고 이유를 적는다.

## Overview

**한 줄 성격: 그림은 들판 하나. 그 위의 글은 점·선·면으로만.**

이 페이지를 여는 사람은 공부하려는 사람이다. 화면이 해야 할 일은 하나, 지금 할 것을 가장 먼저 보여 주고 다른 데로 눈이 새지 않게 하는 것이다.
3D 들판(WebGL)이 이 페이지의 유일한 그림이다. 그 위의 판은 그림과 다투지 않도록 추상적인 형태로만 만든다(2026-12-15 민: "UI가 너무 AI 같다. 조금 더 추상적인 미학으로").

칸딘스키가 『점·선·면』에서 나눈 대로 형태는 셋이다. 각각 맡은 뜻이 있고 섞지 않는다.

1. **점(Point)**: 시간 위의 한 자리. 해처럼 붉은 점({colors.sun})은 언제나 **'지금'** 이다. 하루 띠의 장소, 체크하는 동그라미, 두루마리의 낙관만 동그랗다. 그 밖에 둥근 것은 없다.
2. **선(Line)**: 구조와 길. 판을 나누는 1px 머리카락 선, 고른 탭 밑의 2px 선, 진행 막대, 지도 표지의 끌선. 1·2·3선의 길 색은 선으로만 나온다.
3. **면(Plane)**: 판과 행동. 종이색 판({colors.surface-glass}) 위에 먹색 글씨, 누르면 일이 일어나는 것은 먹색 면({colors.primary}). 모서리는 직각이고, 그림자·광택·유리 흐림·그라데이션이 없다.

하지 않는 것(예전 판이 'AI 같다'고 느껴진 까닭): 글자 옆마다 붙은 선 아이콘, 판 머리의 풍경 삽화, 알약 단추와 알약 칩, 둥근 카드와 푸른 그림자, 청록·초록 두 가지 강조색.

## Colors

색의 역할은 셋이다. 나머지는 모두 먹과 종이의 중립색이다.

- **먹 Ink ({colors.ink}, #1d2422)**: 글자이자 행동. 채운 단추, 고른 요일, 고른 장소, '지금' 판(남색 대신 먹색 면 {colors.focus-surface})이 모두 이 한 색이다. 예전의 물빛(primary)과 잎빛(go)은 먹 하나로 합쳤다.
- **해 Sun ({colors.sun}, #e0502c)**: 점에만 쓴다. 지금 칸의 점, 오늘 요일의 점, 진행 막대, 로고 'ı' 위로 튀어 오른 점. 종이와 3.6:1이라 **글자색으로 쓰지 않는다**. 글자에 붉은 기가 필요하면 {colors.sun-deep}(5.3:1).
- **돌 Stone ({colors.stone}, #6b5724)**: 채석장의 덩이(◆)와 넘긴 돌에만.

중립과 신호:

- 글자: {colors.ink} 본문, {colors.ink-soft} 보조, {colors.ink-mute} 흐린 글(끝낸 조각, 빈칸). ink-mute는 종이 위에서 5.5:1이다. 이보다 옅은 글은 쓰지 않는다.
- 바탕: {colors.surface-glass} 들판 위의 판, {colors.surface-sheet} 책상 종이, {colors.surface} 입력칸, {colors.surface-selected} 고른 줄.
- 선: {colors.hairline} 구분선(CSS는 `rgba(29,36,34,.14)`), {colors.hairline-strong} 입력칸·테 두른 단추(`rgba(29,36,34,.34)`).
- 위험 {colors.danger} on {colors.danger-tint}: 시간 초과, 그만두기 규칙. 주의 {colors.warn} on {colors.warn-tint}: 기록 재촉.
- '지금' 먹색 면 위: 글자 {colors.on-focus}, 보조 {colors.on-focus-soft}, 머리표 {colors.on-focus-accent}(옅은 해 빛), 경고 {colors.on-focus-warn}.
- 1·2·3선 색(큰길 #c6a574, 들꽃 샛길 #729c46, 오솔길 #ac814a 점선)은 지도의 길 색이므로 길을 가리키는 선(14px 짧은 선, 표지 왼쪽 3px 띠)으로만 쓴다.

## Typography

글꼴은 하나다. **Pretendard**(페이지 안에서는 "Oi Sans")가 제목·본문·단추·시각·숫자를 모두 맡는다. 예외는 둘뿐이다.

- **Pretendard — 모든 글.** 가변 글꼴이라 굵기로만 위계를 만든다: 시계 200, 본문 400, 표지·머리표 500, 제목·단추 600, 로고 650. 제목은 자간을 조금 좁힌다(-0.015 ~ -0.03em). 숫자가 바뀌는 곳(시각, 남은 분, 횟수)에는 모두 `font-variant-numeric: tabular-nums`.
  - 아티팩트 CSP 때문에 원격 글꼴을 못 받아서, `tools/subset-sans-font.py`가 KS X 1001 한글 2,350자 + 페이지에 나오는 글자 + 영문·숫자·부호만 추려 `src/font-sans.css`에 data: URI로 넣는다. 예약 이름 조항 때문에 이름은 'Oi Sans'다. 모든 기기에서 같은 글꼴로 보인다.
- **배민 을지로체(BM Euljiro, 페이지 안에서는 "Oi Hand") — 손글씨**: 두루마리의 한 줄 이야기와 계획 목록에서만. 쓰는 글자만 잘라 넣었으니 새 문장을 넣으면 `tools/subset-hand-font.py`를 다시 돌린다.
- **Nanum Gothic Coding — 코드**: 두루마리의 C++·수도코드 줄에서만. 줄 맞춤 때문에 고정폭이 필요하다.

크기 단계는 아래 열 개뿐이다(`--fs-*`). 사이값(13.5px, 14.5px 같은)은 쓰지 않는다.

| 토큰 | 크기 | 쓰는 곳 |
|---|---|---|
| clock | clamp(56px, 16vw, 84px) | 책상의 남은 시간 하나. 굵기 200, 가는 숫자가 면처럼 보이게 |
| title-lg | 28px | 안내판의 블록 이름, 책상의 지금 할 것 |
| display | 26px | 로고 "Euphorion" 하나 |
| title-md | 24px | 화면(오버레이) 제목 |
| title-sm | 18px | 화면 안의 소제목(h3) |
| body-lg | 16px | 입력칸, 조각 이름, 강조 본문. 폰에서 입력칸이 16px보다 작으면 화면이 확대된다 |
| body-md | 15px | 기본 본문 |
| body-sm | 14px | 보조 설명, 작은 단추, 표 |
| label | 13px | 메타 정보, 지도 표지, 하루 띠의 장소 이름 |
| caption | 12px | 머리표, 시각 꼬리표 |

머리표(eyebrow)는 자간을 벌리지 않는다. 한글은 자간을 벌리면 흩어져 보인다. 대신 굵기 500과 ink-soft 색으로 낮춘다.

## Layout

간격은 4px 바탕의 여섯 단계다: xs 4, sm 8, md 12, lg 16, xl 24, xxl 32(`--s-*`).

- **데스크톱(900px 이상)**: 상단 68px 막대(로고 · 하루/한 주 탭 · 요일 · 풍경만 보기), 왼쪽 판에 고른 장소, 오른쪽 판에 지금 할 일과 기상 기록, 아래 96px(높은 화면 110px) 하루 띠. 한 주 보기에서는 오른쪽에 등정 기록을 둔다. 판들의 자리와 크기는 지도 구도(표지 배치·하얀 문 자리)가 기대는 값이라 바꾸지 않는다.
- **폰(900px 미만)**: 막대, 지도, 가로로 넘기는 하루 띠, 고른 장소와 기상 기록 순이다.
- **책상 종이**: 가운데 한 장, 폭 `min(600px, 100%)`, 안쪽 여백 xl(24px, 폰에서는 16px까지). 구역 사이 xl, 구역 안 sm~md. 구역은 상자로 감싸지 않고 머리카락 선으로 나눈다.
- 누르는 것은 최소 34px(작은 단추), 보통 40px, 목록 줄 54px.

## Elevation & Depth

그림자를 쓰지 않는다. 층은 면의 색과 선으로 나눈다.

- 들판 위의 판은 96% 불투명한 종이색 면에 1px 선({colors.hairline}). 들판은 밝아서 반투명이 낮은 판에 글을 올리면 묻힌다(80% 미만 금지).
- 책상·채석장·실험은 먹색 막({colors.scrim}, 84%)으로 지도를 덮고 그 위에 종이 한 장을 둔다.
- 두루마리 뒤의 풍경은 흐림 필터 없이 어둡게 한다(`backdrop-filter`는 애니메이션마다 다시 계산된다. 함정 8).

## Shapes

모서리는 직각 하나({rounded.none})와 점 하나({rounded.point}, 원)뿐이다. CSS의 `--r-xs`…`--r-full`은 예전 이름을 남겨 둔 것으로 모두 0이고, 원은 `--r-point`(50%)로만 만든다.

- **원(점)**: 하루 띠의 장소 점(7~9px), 체크 동그라미(26px), 로고와 '지금'의 해 점, 두루마리 낙관(38px). 다른 것에 원을 쓰지 않는다.
- **직각(면)**: 판, 책상 종이, 단추, 입력칸, 지도 표지, 요일, 표.

## Components

### 단추
- **채운 단추** `button-primary`: 먹색 면 + 종이색 글자. 한 판에 하나만(두루마리 펼치기, 책상의 했음, 저장, 시작).
- **테 두른 단추** `button-secondary`: 종이색 바탕 + {colors.hairline-strong} 1px 테 + 먹색 글자. 그 밖의 모든 행동. 작은 것은 `button-secondary-small`(34px, 13px).
- **조용한 단추** `button-quiet`: 줄 안의 도구(쪼개기, 위로, 지우기). 옅은 면({colors.surface-selected}), 테 없음.
- **먹색 면 위의 단추**: 투명 바탕 + 옅은 흰 테(35%).
- 아이콘을 넣지 않는다. 기호가 꼭 필요하면 글자 기호(× ✓ ◆ ↑)만.
- 누르면 `scale(.97)`, 0.06초. 마우스를 올리면 테 두른 단추는 먹색 면으로 뒤집힌다. 비활성은 투명도 .4.

### 탭과 요일
- **하루/한 주** `tab-selected`: 글자 단추 둘. 고른 쪽 밑에 2px 먹 선, 고르지 않은 쪽은 ink-soft.
- **요일** `day-selected`: 고른 요일은 먹색 정사각 면 34px. 오늘은 글자 위에 해 점(5px).

### 판
- **들판 위의 판** `panel-plane`: 종이색 면. 머리에 그림을 넣지 않는다.
- **지금 판** `now-strip`·`focus-card`: 먹색 면. 머리표(on-focus-accent) → 할 것 → 남은 시간 → 2px 진행 선(해 색).
- **책상 종이** `sheet`: 책상·채석장·실험이 같은 틀(`.desk`)을 쓴다. 머리: 제목(title-md) + 메타(body-sm, ink-soft) + 닫기(40px 정사각, ×).
- **카드** `card`: 흰 면 + 1px 선. 고른 상태 `card-selected`, 주의 `card-warn`, 그만두기 `card-stop`.

### 하루 띠
- 장소마다 점 하나 · 이름 · 시각. 점은 그 장소의 시각에 해가 떠 있는 높이에 놓인다(새벽·저녁은 낮게, 한낮은 높게). 그래서 띠 전체가 하루의 해 길이 된다. 밑에는 1px 지평선.
- 지금 장소의 점은 해 색, 끝낸 장소는 먹색으로 채운 점, 나머지는 테만 있는 점. 꺼진 칸(2·3선에서 지운 칸)은 점선 테.
- 고른 장소 `stop-selected`는 먹색 면으로 뒤집힌다.

### 목록과 입력
- **시간표 줄** `list-row`: 체크 동그라미(26px) · 시작 시각 · 할 일 · 길이. 높이 54px. 지금 줄은 `list-row-now` 바탕 + 왼쪽 2px 해 선.
- **입력칸** `input`: 흰 면, hairline-strong 테, 직각, 16px 글자.
- **초점 고리**: 모든 누를 수 있는 것에 `outline: 2px solid {colors.ink}; outline-offset: 2px`(`--focus`). 먹색 면 위에서는 종이색 고리(`--focus-on-dark`).

### 들판 위의 것
- **지도 표지** `map-tag`: 종이색 직각 면 + 먹색 글자. 아래로 1px 끌선을 내리고 끝에 점을 찍어 그 자리를 가리킨다. 2·3선인 날의 길은 왼쪽 3px 띠에 그 길 색.
- **한 주 보기 표지**: 같은 직각 면. 오늘은 먹색 면, 기록이 빈 날은 점선 테. 정상은 작은 세모(면)와 '일요일'.

### 두루마리
- 위아래 먹색 막대(평평한 면), 무늬 없는 종이, 해 색 낙관(닫기). 제목은 Pretendard, 이야기와 계획은 손글씨, 코드는 코딩 글꼴. 두루마리 밖의 화면에 이 재질을 쓰지 않는다.

## Do's and Don'ts

### Do
- 판 하나에 채운 단추는 하나만 둔다. 나머지는 테 두른 단추나 글자 단추.
- '지금'은 해 색 점과 먹색 면으로, 언제나 맨 위에 둔다. 페이지를 열면 첫눈에 보여야 한다.
- 크기·모서리·간격은 `:root`의 토큰만 쓴다. 새 값이 필요하면 이 파일부터 고친다.
- 글자 대비는 WCAG AA(본문 4.5:1)를 지킨다.
- 입력칸은 16px 이상. 숫자는 tabular-nums.
- 움직임은 transform과 opacity만. `prefers-reduced-motion`에서는 움직임을 빼고 나타남만 남긴다.
- 글은 이름표와 상태 한 줄까지. 설명은 짧은 한 문장으로 줄이고, 이름표·단추가 이미 말하는 것은 다시 쓰지 않는다.

### Don't
- 선 아이콘(해·산·가위·책 같은 픽토그램)과 판 머리 삽화를 넣지 않는다. 들판이 유일한 그림이다.
- 알약 모양(999px) 단추·칩을 만들지 않는다. 둥근 것은 점뿐이다.
- 그림자(box-shadow, drop-shadow), 광택 그라데이션, 유리 흐림을 쓰지 않는다.
- 해 색을 글자색이나 큰 면으로 쓰지 않는다. 점과 2px 선까지만.
- 13.5px, 14.5px 같은 사이 크기를 새로 만들지 않는다. 한글 머리표의 자간을 벌리지 않는다.
- 3D 들판 위에 반투명이 낮은(80% 미만) 판을 띄워 글을 올리지 않는다.
- 손글씨 글꼴을 두루마리 밖에서 쓰지 않는다.
- 판·입력칸마다 사용법 문장을 붙이지 않는다. 다른 판을 여는 단추에 '열기'를 붙이지 않는다(`채석장`, `실험`).
