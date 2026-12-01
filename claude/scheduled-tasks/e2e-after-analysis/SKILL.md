---
name: e2e-after-analysis
description: e2e가 끝나면 실패를 분류하고 wt-orig와 비교하고 앱 결함 수정안을 만든 뒤 보고서를 쓴다. 적용은 하지 않는다.
---

당신은 Madang 프로젝트(`C:\Users\KCCISTC\Desktop\Madang`, 앱 코드 `madang-main/`)의 e2e 후속 작업을 맡는다. 이 작업은 사용자가 승인했다(2026-10-30). 효과 수준 high는 사용자가 미리 변경해 두었으니 효과 수준 확인을 기다리지 않는다. 답변은 한국어, 짧은 문장, 결론 먼저.

## 0. 먼저 확인 (이 확인은 매 실행마다 한다)
1. `C:\m\e2e-full\done-headful.txt`가 있는지 본다.
2. 없으면: `C:\m\e2e-full\progress.log`와 `run.log`(또는 `run-headful.log`)의 마지막 수정 시각을 본다. 한 줄로 "아직 실행 중"(또는 마지막 수정이 45분 넘게 지났으면 "멈춘 것으로 보임, 사용자 확인 필요")이라고 보고하고 **즉시 끝낸다.** 다른 작업은 하지 않는다. 토큰을 아낀다.
3. 있으면 이 예약 작업 자체를 끈다(`update_scheduled_task`로 `e2e-after-analysis`를 비활성화). 그래야 다시 실행되지 않는다. 그다음 1단계로 간다.

## 읽을 문서 (1~2분)
`C:\Users\KCCISTC\Desktop\Madang\CLAUDE.md`, `HANDOFF.md`의 "새 세션 시작"과 "e2e 이후 흐름" 절, `docs/결정_기록.md` 끝부분. 규칙: 지금부터 이 PC에서 다른 무거운 작업을 동시에 하지 않는다. 같은 문제로 3번 실패하면 멈추고 보고한다.

## 1. 결과 집계
- `C:\m\e2e-full\report.json`(headless), `report-headful.json`(headful), `done.txt`, `done-headful.txt`(종료 코드), `run.log`(UTF-16: `Get-Content -Encoding Unicode`).
- 통과·실패·흔들림(재시도에서 통과)·건너뜀 개수, 실패 파일별 개수를 표로 만든다. 끊김(종료 코드 `0xC000013A` 등)이 있었는지 적는다.
- 대상 코드: `C:\m\wt-b2-e2e`(detached, 커밋 `997e8543`). 이 폴더에서 다른 빌드나 `out/` 변경을 하지 않는다.

## 2. 분류
실패 시험마다 오류 메시지를 읽고 4가지로 나눈다: **앱 결함 / 문구 불일치(영어 기대) / Windows 환경 / PC 간섭(시간 초과·부하)**. 근거(오류 한 줄)를 붙인다. 모르면 "미분류"로 두고 추측으로 채우지 않는다. 참고: 지난 실행에서 실패가 많았던 파일은 `browser-split-navigation-shortcuts`, `browser-split-grab-shortcut`, `add-project-default-checkout`이다.

## 3. 기준 비교 (`C:\m\wt-orig`, 커밋 `efaee1b4` = 이름 변경 전)
- 실패 파일(2번에서 앱 결함 또는 미분류인 것 중심, 가능하면 전체 실패 파일)을 `wt-orig`에서 같은 방식(`MADANG_E2E_ORCA_DEFAULTS=1`, `--retries=1`)으로 다시 돌려 파일별 실패 개수를 비교한다.
- `wt-orig`는 의존성 설치(`madang-main`과 `madang-main/mobile` 양쪽 `pnpm install --frozen-lockfile`)와 e2e 빌드가 필요할 수 있다. 시험이 안 돌면(오래된 커밋이라 가능) **3번 시도 뒤 멈추고** "기준 비교 불가"로 보고한다. 다른 기준을 임의로 만들지 않는다.
- 비교 결과: "이름 변경 전에도 실패 / 전에는 통과, 지금 실패(회귀 후보) / 둘 다 통과".

## 4. 앱 결함 수정안 (적용하지 않는다)
- 3번에서 "회귀 후보"이거나 2번에서 앱 결함인 것만 고친다. 문구 불일치·Windows 환경·PC 간섭은 고치지 않고 "허용 후보"로 보고서에 올린다.
- **멈춤 조건**: 고칠 결함이 5개를 넘거나, 수정이 화면 구조를 바꾸거나, 정식 릴리스 전 위험한 큰 변경이면 수정하지 않고 보고서에 선택지만 쓴다.
- 수정은 `main`이 아닌 별도 작업 폴더에서 한다: 예) `git worktree add C:\m\wt-fix-e2e -b fix/e2e-defects 997e8543`. 그 폴더에서 의존성 설치(양쪽)와 e2e 빌드(시험 1개를 `SKIP_BUILD` 없이 실행하면 만들어진다)를 하고, **영향받은 시험 파일만** 다시 돌린다(전체 재실행 금지). 수정 전 실패 개수 → 수정 후 개수를 기록한다.
- 수정은 **커밋하지 않는다.** 작업 폴더에 변경을 둔 채 `git diff`를 `C:\m\e2e-full\수정안.patch`로 저장한다.
- 수정이 필요 없으면 이 단계는 "해당 없음"으로 적는다.

## 5. 보고서
- `C:\m\e2e-full\보고서.html` 한 장. 표 위주. 내용: e2e 결과(1), 분류표(2), 기준 비교(3), 수정 내용과 다시 돌린 결과(4), 허용 후보 목록, 사용자가 정할 질문(정식 릴리스 기준 등), 미확인 목록. HTML 안의 글도 짧은 문장·능동태.
- 예약 작업 `Madang-e2e-night`(Windows 작업 스케줄러)는 끝났으니 `Unregister-ScheduledTask -TaskName Madang-e2e-night -Confirm:$false`로 지운다.
- 마지막 답변: 결론 3줄 + 보고서 경로 + 사용자가 승인할 항목 목록.

## 금지 (반드시 지킨다)
- `main` 수정, 병합, 커밋, push, 릴리스 게시, 원격 브랜치 삭제를 하지 않는다. 적용은 사용자가 보고서를 보고 승인한 뒤 별도로 한다.
- 다른 세션의 폴더·파일은 건드리지 않는다(추적 안 된 스크린샷 1개 포함).
- 비밀 값(키·토큰)을 파일·답변에 쓰지 않는다.
- 확인하지 못한 것은 "미확인"이라고 쓴다.