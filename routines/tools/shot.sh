#!/bin/sh
# 루틴 페이지 캡처. 브라우저는 모든 작업자가 한 줄로 선다(이 VM은 2코어·4GB). 오이포리온 e2e도 같은 잠금 파일을 쓴다.
# 사용법은 shot.cjs 머리 주석.
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
LOCK="${BROWSER_LOCK:-$ROOT/.git/browser.lock}"
exec flock -w 1800 "$LOCK" node "$ROOT/routines/tools/shot.cjs" "$@"
