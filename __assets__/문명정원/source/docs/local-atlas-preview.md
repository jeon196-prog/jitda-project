# 전체지도 로컬 통합본

이 폴더는 기존 Sites v6 커밋 `945889fcaa5d1732f16f9861eba95b9dd6c7dd5e`의 별도 개발 사본입니다. 원본 작업 폴더와 코드 백업은 유지했습니다. 이번 변경은 전체지도에 한정하며 시나리오·문항·보상·생산 규칙은 바꾸지 않았습니다.

## 실행

`START_LOCAL_PREVIEW.cmd`를 실행하거나 이 폴더에서 다음 명령을 실행합니다.

```sh
node scripts/local-game-server.mjs
```

표시된 [로컬 주소](http://127.0.0.1:5173/)를 열면 가상 학생21명의 지도에 들어갑니다. Ctrl+C로 서버를 종료할 수 있습니다. 이 실행기는 loopback에서만 요청을 받으며, 기존 게임의 public/game 화면과 createGameHandler API를 로컬 SQLite에 연결합니다. Vinext/Cloudflare 배포를 실행하지 않고 전체 프레임워크 의존성 설치 없이 실행됩니다. Node >=22.13.0이 필요합니다. 현재 확인한 Node는 v24.19.0입니다.

가상 학급은 최초 한 번만 생성하며 `.local-data/map-preview.sqlite`에 보존됩니다. 시작할 때 재추첨·학생 초기화를 하지 않습니다. 운영 DB 연결이나 운영 데이터를 포함하지 않습니다. 이 디렉터리는 Git에서 제외했습니다. 가상 세션도 외부 코드 ZIP이나 배포물에 넣지 않습니다.

## 통합 내용

- 실제 한반도·요동·만주 남부 지형과21개 예약 영역을 기존 게임에 연결했습니다.
- class_atlas_maps/slots에 학급별 무작위 seed·지도 버전·불변 학생ID의 슬롯을 저장합니다.
- 최초 조회/늦은 가입 때 자리 없는 학생만 배정하고, 삭제된 학생의 자리도 예약을 유지합니다. 가입 순서나 정렬 변경으로 기존 자리를 다시 뽑지 않습니다.
- 네 단계의 영토는81/121/169/225칸이며, 최대4725칸이 겹치지 않습니다.
- 내부 마을의 건물 좌표와 나라 JSON을 수정하지 않습니다. 시대·보유 대표 건물·전시 상태를 읽어 도시 외형을 표시합니다.
- 나라 선택·확대/이동·전체 보기·내 나라 찾기와 기존 친구 방문을 연결했습니다. 학생 화면에 최대성장·시대변경·재추첨 버튼과 가상 교역선은 없습니다.
-21명 초과, 예약 공간 부족, 지도 migration 미적용 상태에서는 기존 섬 지도로 돌아갑니다. 기존 학급 정원50명을 유지합니다.
- 기하자료의 출처·라이선스·원자료·재현 소스를 public/game/atlas 아래 보존했습니다.
- 새0003 migration은 이 개발 사본의 로컬 DB에만 적용했습니다. 기존0000~0002 SQL은 수정하지 않았습니다.

## 검증

```sh
node --test --test-isolation=none --test-reporter=spec tests/*.test.mjs
```

기존 탐색 테스트가 사용하는 TypeScript5.9.3은 package-lock의 공식 npm tarball과 SHA-512 무결성에 맞춰 로컬 node_modules에 준비했습니다. package-lock은 바꾸지 않았습니다. 다른 PC에서는 정상적인 npm 환경에서 npm run install:ci로 의존성을 준비할 수 있습니다.

실제 테스트 출력은 qa/test-results.txt, 화면은 qa/atlas-desktop.png, atlas-mobile.png, atlas-mobile-selection.png, friend-visit-desktop.png를 확인합니다. 기하검증84단계, 최대영역·연결·포함·접촉, DB 경합·재접속·후가입·권한·원자적 rollback, 기존 나라 byte보존 및 SQLite 재개방 후21개 위치 보존을 검사했습니다. 별도 qa/verification.json에 최종 결과를 기록합니다.

## 지도 가독성 개선 (2026-10-20)

지도 창이 화면 대부분을 쓰도록 넓혔습니다. 지도를 닫거나 친구 마을로 이동하면 기존 자원 표시와 도구 모음이 돌아옵니다. 나라 정보와 나라 목록은 필요할 때 열며, 전체지도·도시 크게·내 나라 찾기를 전환할 수 있습니다. 도시 보기는 지형 밖의 빈 바다가 과도하게 보이지 않도록 시점을 제한합니다.

637×704 화면에서 실제 지도 영역은 579×245에서 623×543으로 커졌습니다. 전체지도에서 21개 나라 이름을 모두 13px로 표시하고 명찰이 겹치지 않도록 배치합니다. 도시 그림의 실제 폭은 약53~55px입니다. 1366×900에서는 지도 영역1348×727, 375×812에서는361×615이며 가로 넘침이 없습니다. 모바일 기본 보기는 도시 확대이고 전체지도로 전환하면21개 이름을 모두 볼 수 있습니다.

추가 파일은 `public/game/atlas/atlas-view.mjs`, `tests/atlas-view.test.mjs`입니다. `public/game/app.mjs`, `public/game/geographic-atlas.mjs`, `public/game/geographic-atlas.css`를 수정했습니다. 서버·저장 스키마·영토 기하·게임 규칙은 이번 가독성 개선에서 변경하지 않았습니다.

전체 테스트289개가 통과했습니다. 실제 브라우저에서 나라 선택·정보 패널·친구 방문·창 닫기·확대 상태를 유지하는 새로고침을 확인했습니다. 현재 화면은 `qa/atlas-readability-panel.png`, PC 화면은 `qa/atlas-readability-desktop.png`, 모바일 화면은 `qa/atlas-readability-mobile.png`입니다. 상세 결과는 `qa/readability-verification.json`에 있습니다. 가상 학생21명의 나라 JSON·저장 버전·지도 위치가 checkpoint와 같고, 원본187개 파일의 크기·SHA-256도 모두 같습니다.

## 운영 반영 조건

현재는 로컬 개발본이며 운영 사이트·DB·설정·배포를 변경하지 않았습니다. 실제 운영 반영 전에 전체 DB의 생략 없는 정식 백업·동일 시점 일관성·격리 복원을 완료하고, 기존 프로젝트ID/주소/DB 바인딩을 재확인한 뒤 사용자 승인을 받아야 합니다. 로컬 SQLite와 가상 학생 자료는 운영 백업이 아닙니다. 운영 migration 적용·배포·운영 복원은 이 실행기에 포함하지 않았습니다.
