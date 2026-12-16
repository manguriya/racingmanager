/* 테스트용 시작 파일. index-test.html 이 이 설정으로 바로 시작합니다.
   주소 뒤에 ?screen=race&track=monaco 처럼 붙이면 파일을 고치지 않고 값만 바꿀 수 있습니다. */
window.TEST_START={
  screen:'hub',     /* hub=본부 · fp=프랙티스 · q=예선 · st=전략 · race=레이스 · editor=트랙 도감 · home=시작 화면 */
  track:'monza',    /* 이번 경기 트랙 id (data/tracks/index.json) */
  seed:1,           /* 난수 시드. 0 = 매번 무작위 */
  team:'테스트 팀',
  teams:8,
  races:8,
  money:800,
  diff:'normal',
  speed:1,          /* 레이스 시작 배속: 0(정지) 1 2 4 8 */
  save:null         /* 특정 상황 재현: 게임에서 내보낸 JSON 내용을 그대로 붙여 넣으면 그 세이브로 시작 (team·teams 등은 무시, track 은 '' 로 두면 세이브 일정 유지) */
};
