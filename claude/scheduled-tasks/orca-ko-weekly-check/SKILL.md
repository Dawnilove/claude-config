---
name: orca-ko-weekly-check
description: Orca 최신 main의 빠진 한국어 키와 영어로 남은 값을 세어 한국어로 보고한다 (읽기만 함)
---

Orca(stablyai/orca) 데스크톱 앱의 한국어 번역 상태를 점검하고 한국어로 짧게 보고한다. 읽기만 한다.

1. 다음 명령을 실행한다: `node C:\Users\KCCISTC\orca-ko-tools\check-ko.mjs`
   - 이 스크립트는 `C:\Users\KCCISTC\orca-ko-pr` 클론에서 origin main을 받아 en.json과 ko.json을 비교한다. 파일을 고치거나 push하지 않는다.
   - 실패하면 오류 첫 줄과 원인 추정 1줄만 보고하고 끝낸다.
2. 다음 명령으로 봇 화면 번역 PR 상태를 확인한다: `gh pr view 45740 -R stablyai/orca --json state,mergedAt --jq '"#45740 \(.state) \(.mergedAt // "")"'`
3. 다음 명령으로 최신 공개 판을 확인한다: `gh release list -R stablyai/orca --limit 1`
4. 한국어로 5줄 이내로 보고한다:
   - 번역 비율과 빠진 키 수 (봇 화면 `bots.*`과 그 밖을 나눠서)
   - 봇 밖에서 빠진 키가 많은 영역 3개
   - 영어 그대로 남은 문장형 값 수
   - #45740 상태와 최신 공개 판
   - 할 일 1줄: 봇 밖 빠진 키가 30개 이상이거나 영어로 남은 값이 20개 이상이면 "새 번역 PR을 준비할 만하다", 아니면 "할 일 없음"

하지 말 것: 번역, 파일 수정, 커밋, push, PR·이슈·댓글 생성. 문장은 짧게, 결론부터 쓴다.