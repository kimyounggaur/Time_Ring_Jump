# 박자 고리 점프

초등 고학년부터 성인 초보자까지 박, 강박, 약박, 2/4·3/4·4/4 박자표를 소리로 익히는 2D 모바일 게임 웹앱입니다. React는 화면과 설정을 맡고, 게임 장면은 360×640 논리 해상도의 Canvas 2D 한 장에서 렌더링합니다. 판정은 CSS 애니메이션이 아니라 `AudioContext.currentTime` 기준으로 계산합니다.

## 실행

```bash
npm install
npm run dev
```

검증용 빌드는 다음 명령을 사용합니다.

```bash
npm run test
npm run build
```

## 조작법

- 첫 화면에서 `오디오 준비`를 누르면 모바일 브라우저의 AudioContext가 해제됩니다.
- `시범 후 시작`을 누르면 1마디 시범을 들은 뒤 레벨이 시작됩니다.
- 하단의 큰 `점프` 버튼을 누르거나 키보드 `Space`/`Enter`를 누릅니다.
- 한 마디 흐름 뒤에는 강박 위치 또는 박자표를 고르는 질문이 나옵니다.
- 결과 화면은 연주 정확도, 이론 점수, 응용 점수를 분리해서 보여 줍니다.

## 오디오 지연 보정

기기마다 소리와 터치 반응이 조금 다를 수 있습니다. 설정 패널에서 `오디오 지연 보정`을 -200ms부터 +200ms까지 조절할 수 있습니다. 값은 localStorage에 저장됩니다. 사용자가 소리를 듣고 항상 늦게 누르는 느낌이면 양수 방향으로, 항상 빠르게 판정되면 음수 방향으로 조금씩 조절합니다.

## 레벨 데이터 추가

레벨 원본은 사람이 읽기 쉬운 TypeScript 데이터로 유지합니다. `src/game/data/levels.ts`에 아래 형태를 추가하면 됩니다.

```ts
{
  id: "level-9",
  title: "새 레벨",
  subtitle: "짧은 설명",
  meter: { beatsPerBar: 4, beatUnit: 4 },
  bpm: 96,
  bars: 4,
  guideMode: "first-bar",
  accentBeats: [1, 3],
  learningGoal: "학습 목표",
  question: {
    type: "identify-meter",
    prompt: "몇 박자였나요?",
    choices: ["2/4", "3/4", "4/4"],
    answer: "4/4",
    explanation: "4/4박자는 네 박이 한 마디예요."
  }
}
```

## 저장 데이터

로그인, 서버, 결제, 광고, 온라인 랭킹은 없습니다. `beat-ring-jump-progress-v1` localStorage 키에 다음 값만 저장합니다.

- 레벨별 `bestAccuracy`, `bestStars`
- 박자표별 `meterMastery`
- `latencyOffsetMs`
- 소리, 진동, 저감각 설정

## CSS·모션 구조

스타일은 `src/styles/global.css`에서 7계층 CSS 파일을 순서대로 불러옵니다. 개발 빌드에서는 레벨·설정 패널 아래에 `Motion Lab`이 표시되며, 테마 토큰, 버튼, 재질, 판정 효과, SVG path draw를 확인할 수 있습니다.
