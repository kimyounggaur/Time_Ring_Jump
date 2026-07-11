# 수동 QA 체크리스트

## 화면 크기

- [ ] 360×640에서 하단 점프 버튼이 가려지지 않는다.
- [ ] 430×932에서 Canvas, 레벨 정보, 설정 패널이 겹치지 않는다.
- [ ] 가장 긴 한국어 레벨 제목이 버튼 또는 카드 밖으로 튀어나가지 않는다.

## 오디오와 판정

- [ ] 첫 사용자 탭 전에는 레벨 시작 대신 `오디오 준비`가 먼저 보인다.
- [ ] 72BPM 레벨 1에서 Perfect ±70ms, Good ±130ms 체감이 일정하다.
- [ ] 104BPM 레벨 8에서도 판정 창이 흔들리지 않는다.
- [ ] 같은 박에 연타해도 점수가 중복 증가하지 않는다.
- [ ] 소리 끄기 상태에서도 Canvas와 햅틱 중심으로 플레이할 수 있다.

## 레벨 데이터

- [ ] 2/4 레벨은 한 마디에 고리 2개가 나온다.
- [ ] 3/4 레벨은 한 마디에 고리 3개가 나오며 큰-작은-작은 흐름이다.
- [ ] 4/4 레벨 5는 큰-작-중-작 구조가 보인다.
- [ ] `first-bar` 가이드는 첫 마디 이후 희미해진다.
- [ ] `off` 가이드는 박 점 표시 없이 소리를 중심으로 진행된다.

## 결과와 학습

- [ ] 별 3개 조건은 정확도 85% 이상, 퀴즈 정답, 마지막 마디 통과로 분리된다.
- [ ] 퀴즈를 틀렸을 때 정답과 이유가 한 문장으로 표시된다.
- [ ] 결과 화면에서 연주 점수와 이론 점수가 따로 보인다.
- [ ] localStorage를 지우면 진행도와 보정값이 초기화된다.

## 모바일 스크린샷

- [x] `output/playwright/360x640-home.png`
- [x] `output/playwright/430x932-play.png`
- [x] `output/playwright/motion-360x640-home.png`
- [x] `output/playwright/motion-390x844-home.png`
- [x] `output/playwright/motion-430x932-home.png`
- [x] `output/playwright/motion-430x932-play-feedback.png`
- [x] `output/playwright/motion-768x1024-home.png`
- [x] `output/playwright/motion-lab-768x1024.png`
