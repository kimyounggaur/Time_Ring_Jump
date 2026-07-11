# CSS·모션 변경 계약

## 범위

- 이 작업은 01 「박자 고리 점프」의 UI, CSS, 시각 효과, 접근성 모션, 개발용 Motion Lab에 한정한다.
- 게임 규칙, 음악이론 정답, AudioContext 판정, Perfect/Good/Miss 경계, 점수 공식, 레벨 해금 조건, localStorage 키와 저장 스키마는 변경하지 않는다.
- Canvas 효과는 기존 게임 상태와 판정 결과를 읽기 전용으로만 사용한다.

## 불변 계약

- `AudioContext.currentTime` 기반 타이밍을 유지한다.
- CSS `animationend` 또는 `transitionend`를 판정·점수·박 진행에 사용하지 않는다.
- 레벨 데이터와 문제 정답을 수정하지 않는다.
- 새 API, DB, 인증, 온라인 랭킹, 결제, 광고를 추가하지 않는다.
- 기능 이벤트는 React 핸들러와 기존 상태 흐름에 남기고, CSS 클래스는 스타일 계약으로만 사용한다.

## CSS 규칙

- 7계층 CSS 파일을 유지한다: `00-tokens`, `10-base`, `20-layout`, `30-components`, `40-pages`, `80-utilities`, `90-overrides`.
- `@layer reset, tokens, base, layout, components, pages, utilities, overrides` 순서를 한 곳에서 선언한다.
- `!important`를 사용하지 않는다.
- 새 ID 선택자를 만들지 않는다.
- 세 단계 이상 깊은 결합 선택자를 만들지 않는다.
- 토큰 파일 밖에서 raw HEX를 반복하지 않는다.
- `data-action`을 스타일 선택자로 사용하지 않는다.
- 새 CSS 프레임워크, Lottie, GSAP, 모션 라이브러리는 명시 승인 없이는 추가하지 않는다.

## 모션·성능 예산

- 입력 시각 반응은 100ms 이내를 목표로 한다.
- 마이크로 인터랙션은 80~220ms 범위에 둔다.
- 장면 전환은 520ms 이하로 유지한다.
- 실시간 모션은 `transform`과 `opacity`를 우선한다.
- 대형 `filter`, `backdrop-filter`, 연속 blur, 전체 화면 flash, 반복 camera shake는 금지한다.
- Canvas DPR은 모바일 성능을 위해 최대 2로 제한한다.
- 박자 고리 점프의 Canvas 파티클 상한은 8개다.

## 접근성

- `prefers-reduced-motion`을 존중한다.
- 앱 내 모션은 전체, 줄임, 최소 세 단계를 제공하되 저장 스키마는 바꾸지 않는다.
- 색만으로 상태를 구분하지 않는다.
- 48px 이상 터치 영역과 명확한 `focus-visible`을 유지한다.
- 장식 SVG와 아이콘은 `aria-hidden`, 의미 SVG는 `title`과 `desc`를 사용한다.

## 검증 게이트

- `npm run test`
- `npm run build`
- `npm audit --omit=dev`
- 360×640, 390×844, 430×932, 768×1024 모바일/태블릿 시각 회귀 캡처
- 브라우저 콘솔 error 0개

## 롤백

- CSS 변경은 계층 파일 단위로 되돌린다.
- 시각 효과 문제는 `40-pages.css` 또는 `30-components.css`에서 해당 효과 클래스만 비활성화한다.
- Canvas 시각 효과 문제는 `GameCanvas`의 파티클/피드백 렌더만 되돌리고 판정 시스템은 건드리지 않는다.
