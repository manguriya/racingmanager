# 작업 규칙 (AI 코딩용)

## 테스트 범위 (사용자 방침 · 아래 다른 규칙과 개발 계획의 완료 조건보다 우선)
- 업데이트마다 하는 확인은 오류 테스트만: 고친 JS `node --check` + `index-test.html` 에서 `window.__errors`·`window.__lf` 가 비었는지.
- 저장·마이그레이션을 건드렸으면 `python3 test/test-save.py --no-race`.
- 시뮬레이션·밸런스 측정(wk-balance · race-stat · econ-sim --check · 다시즌 반복)은 하지 않음. 나중에 사용자와 통합적으로 확인.

## 테스트는 index-test.html 로
- 동작 확인은 `index.html` 이 아니라 `index-test.html` 로 합니다. 로딩 화면·시작 배경 없이 `test/test-start.js` 설정으로 바로 시작합니다.
- 화면 지정: `index-test.html?screen=hub|fp|q|st|race|editor|home&track=<id>&seed=1&speed=4`
- 자동화: `window.TEST_READY === true` 를 기다린 뒤 `window.__errors`, `window.__lf` 가 비었는지 확인합니다.
- 저장은 메모리에만 하므로 새로고침하면 초기화됩니다. 저장 후 새로고침·슬롯·백업 기능, 그리고 시작 화면 배경(js/homebg.js)·부팅 로딩(js/main.js)을 고쳤을 때만 `index.html` 로 확인합니다.

## 파일 추가
- 새 js 파일은 `js/files.js` 목록에 추가합니다 (두 index 가 함께 씁니다).

## 세이브 호환 시험
- 저장·마이그레이션·주말 필드를 건드렸으면 `python3 test/test-save.py` (완주까지 약 1분 40초, 빠르게는 `--no-race`). SAVE_VERSION 을 올리면 이 시험의 cv 숫자(9)와 시나리오도 함께 고칩니다.

## 타이어 세트 시험
- 타이어 세트(`js/tyreset.js`)·프랙티스 주행·예선 세트 사용을 건드렸으면 `python3 test/test-tyreset.py` (몇 초). 프랙티스·예선 밸런스를 건드렸으면 `python3 tools/wk-balance.py --n 800` (표본이 적으면 폴 확률이 ±2%p 흔들림)

## 파일을 고쳐서 올릴 때 (순서)
1. 고친 JS 는 `node --check` 로 문법 확인 → `index-test.html` 로 `window.__errors`·`window.__lf` 확인
2. `node tools/bump-ver.js` 로 index.html 의 APP_VER 를 올립니다 (안 올리면 sw.js 가 옛 js·css 를 계속 씁니다)
3. 기록: README.txt 맨 아래에 추가(기존 내용은 고치지 않음) → 개발 계획.txt 의 해당 항목 상태·개정 이력 갱신 (변경 요약은 README.txt 에만 적고 CHANGES.txt 는 만들지 않음)
4. 수정한 파일만 압축해서 전달합니다 (압축을 풀어 같은 경로에 덮어쓰기). 개발목표261218기준.txt 는 12-18 스냅샷이라 고치지 않습니다
