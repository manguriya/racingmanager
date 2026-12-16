# 작업 규칙 (AI 코딩용)

## 테스트는 index-test.html 로
- 동작 확인은 `index.html` 이 아니라 `index-test.html` 로 합니다. 로딩 화면·시작 배경 없이 `test/test-start.js` 설정으로 바로 시작합니다.
- 화면 지정: `index-test.html?screen=hub|fp|q|st|race|editor|home&track=<id>&seed=1&speed=4`
- 자동화: `window.TEST_READY === true` 를 기다린 뒤 `window.__errors`, `window.__lf` 가 비었는지 확인합니다.
- 저장은 메모리에만 하므로 새로고침하면 초기화됩니다. 저장 후 새로고침·슬롯·백업 기능, 그리고 시작 화면 배경(js/homebg.js)·부팅 로딩(js/main.js)을 고쳤을 때만 `index.html` 로 확인합니다.

## 파일 추가
- 새 js 파일은 `js/files.js` 목록에 추가합니다 (두 index 가 함께 씁니다).
