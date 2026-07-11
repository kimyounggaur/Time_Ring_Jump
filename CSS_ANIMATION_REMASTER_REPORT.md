# CSS·애니메이션 리마스터 완료 보고서

## 1. 결과 요약

01 「박자 고리 점프」에 마스터 문서의 CSS·모션 원칙을 적용했다. 게임 규칙, 음악이론 데이터, AudioContext 판정, 점수 공식, 저장 키는 변경하지 않았다.

## 2. CSS 구조

- `src/styles/global.css`는 로딩 순서만 담당한다.
- 7계층 정본 파일을 추가했다: `00-tokens.css`, `10-base.css`, `20-layout.css`, `30-components.css`, `40-pages.css`, `80-utilities.css`, `90-overrides.css`.
- Cascade layer 순서: `reset, tokens, base, layout, components, pages, utilities, overrides`.
- raw HEX는 CSS 토큰 파일과 Canvas 팔레트 파일에만 남겼다.

## 3. 모션 시스템

- 버튼 눌림, 카드 등장, 판단 피드백, SVG path draw, float, glow, stagger 프리미티브를 CSS로 구현했다.
- `prefers-reduced-motion`과 앱 내 `전체/줄임/최소` 모션 단계를 지원한다.
- `animationend`와 `transitionend`는 판정·점수·박 진행에 사용하지 않는다.

## 4. 엔진별 사용 범위

- CSS: 버튼, 카드, HUD, 시트, 결과, Perfect·Good·Miss 레이블, Motion Lab.
- SVG: Motion Lab의 경로 draw 샘플.
- Canvas: 고리, 주인공, 오디오 시간 기반 월드 렌더, 착지 먼지 파티클.
- Web Audio: 기존 판정·시범·효과음 구조 유지.

## 5. 01 게임 효과

- 박자 고리 접근은 Canvas에서 AudioContext 시간 기준으로 유지했다.
- 착지 먼지는 최대 8개 object pool로 제한했다.
- Perfect·Good·Miss DOM 레이블은 읽기 전용 판정 상태에서만 표시된다.
- Canvas DPR은 최대 2로 제한했다.
- 화면 전체 흔들림과 전체 flash는 추가하지 않았다.

## 6. 변경 파일

- `CSS_MOTION_CHANGE_CONTRACT.md`
- `CSS_ANIMATION_REMASTER_REPORT.md`
- `src/styles/*`
- `src/components/MotionLab.tsx`
- `src/components/JumpButton.tsx`
- `src/components/LevelPicker.tsx`
- `src/components/MeterQuiz.tsx`
- `src/components/ResultCard.tsx`
- `src/components/SettingsPanel.tsx`
- `src/app/App.tsx`
- `src/game/GameCanvas.ts`
- `src/game/render/palette.ts`
- `src/vite-env.d.ts`

## 7. CSS 크기 전후

| 항목 | 전 | 후 |
|---|---:|---:|
| CSS 번들 | 6.33 kB | 20.00 kB |
| CSS gzip | 2.08 kB | 5.24 kB |

증가분은 20개 테마 토큰, 7계층 구조, Motion Lab, 모션 프리미티브 때문이다.

## 8. 성능 전후

| 항목 | 결과 |
|---|---:|
| DOM 노드 | 207 |
| Long task | 0 |
| Headless RAF 1초 샘플 | 301 frames |
| Canvas DPR | 최대 2 |
| Canvas 파티클 상한 | 8 |

Headless RAF 값은 실제 모바일 FPS가 아니라 회귀용 capacity 샘플이다.

## 9. reduced motion·접근성

- OS reduced motion을 감지해 기본 모션 단계를 최소로 시작한다.
- 앱 설정에서 전체, 줄임, 최소를 선택할 수 있다.
- 48px 이상 터치 영역, focus-visible, 색상 외 아이콘·텍스트 상태 표시를 유지했다.
- Motion Lab SVG는 `title`과 `desc`를 포함한다.

## 10. 시각 회귀

저장 위치: `output/playwright/`

- `motion-360x640-home.png`
- `motion-390x844-home.png`
- `motion-430x932-home.png`
- `motion-430x932-play-feedback.png`
- `motion-768x1024-home.png`
- `motion-lab-768x1024.png`

## 11. 기능 보호 검증

- `npm run test`: 8개 통과.
- `npm run build`: 통과.
- `npm audit --omit=dev`: 취약점 0개.
- 브라우저 콘솔 error: 0개.

## 12. IP·라이선스 검증

외부 상용 이미지, 캐릭터, 음악, UI 자산을 추가하지 않았다. 새 시각 요소는 CSS, Canvas, SVG 코드 기반으로 제작했다.

## 13. 알려진 제한

- 현재 실제 구현된 게임은 01 하나이므로 Phase 10의 02~07과 Phase 11~12의 08~20은 코드가 생긴 뒤 순차 적용해야 한다.
- Motion Lab은 개발 빌드에서만 표시된다.
- Sites 배포는 순수 Vite 정적 앱 구조를 유지하기 위해 수행하지 않았다.

## 14. 구현하지 않은 효과

- Lottie, GSAP, View Transition API는 승인 게이트와 필요 조건을 충족하지 않아 추가하지 않았다.
- 20개 게임 전체의 개별 Canvas 파티클 감사는 실제 게임 코드가 있는 항목부터 진행해야 한다.

## 15. 배포 전 승인 항목

- 20개 게임 전체에 동일 CSS 아키텍처를 적용할지 여부.
- 향후 Sites 배포를 위해 vinext/OpenNext 구조로 전환할지 여부.
