# 전체 그래픽 개선 · 로컬 개발본

2026-10-20, 기존 v6에서 분리한 map-v7 개발 사본에 적용했습니다. 운영 사이트·DB·마이그레이션·배포는 변경하지 않았습니다. 실행은 START_LOCAL_PREVIEW.cmd 또는 node scripts/local-game-server.mjs이며, 기존 가상 학급을 유지합니다.

## 바뀐 화면과 그림

- 캐릭터: 얼굴·눈·헤어·복식·신발의 형태와 명암을 개선했습니다. 역사 인물32명은 관모·수염·안경·역할별 소품으로 구분하고, 창작 백성을 포함한48명의 카드·상세·산책에 공통 적용합니다. 꾸미기·장비·걷기·발 기준 좌표는 유지합니다.
- 건물:40종의 기와·목구조·석재 기단과 주요 집·공방·시장·궁궐의 형태를 개선했습니다. 레벨2/3의 기단·화분·등불 차이를 추가했습니다. 기존 건물 ID, 배치 좌표와 레벨 기록은 그대로입니다.
- 마을·보물: 물빛·해안·잔디·나무의 색과 명암을 통일하고 보물의 색 대비를 높였습니다.
- 공통 조작창: 크림색 종이, 짙은 청록색 머리글, 테라코타 행동 버튼, 진한 본문을 사용합니다. 건설·인물·보물·퀴즈·도감·장터·시나리오와 HUD/도크에 적용했습니다.
- 성장 창: 인물 초상, 능력 충족 여부, 성장 후 문화, 보유/필요 재료를 구분합니다. 할인 설명은 한 번만 표시하며 성장 버튼을 고정했습니다. 역사 설명은 펼쳐 읽을 수 있습니다. 실제 엔진 견적을 그대로 표시합니다.
- 인물 수집: 그림 카드를 먼저 보여 주고 뽑기·확률 설명은 접어서 표시합니다.

## 수정 파일

기존 파일: public/game/app.mjs, artifact-art.mjs, avatar-art.mjs, avatar.css, building-art.mjs, world-art.mjs, world-art.css, index.html.

추가 파일: public/game/building-ui.mjs, public/game/graphics-upgrade.css, tests/building-ui.test.mjs. 모든 그림은 기존 SVG 원본을 직접 개선했습니다. 외부 이미지 서비스 호출이나 새 래스터 에셋 추가는 없습니다.

## 검증

전체 테스트293개 통과, 실패·생략0개. 실제 출력은 qa/graphics-test-results.txt입니다. 건물120개 SVG XML과 인물·외모·장비176개 조합을 별도 검사했습니다. 새 비용 표시가 엔진 견적·능력 조건을 따르고 표시만으로 나라/견적을 수정하지 않는지도 검사했습니다.

실제 브라우저1366×900/375×812에서 건설·성장·인물·꾸미기·보물·퀴즈를 확인했습니다. 모바일 성장창 폭355px이며 가로 넘침 없이 닫기/성장 버튼이 보입니다. 13.5% 절약 예시의 목재24/곡식11은 기존 엔진 견적과 같습니다. 퀴즈는 표시만 확인하고 답을 제출하지 않았습니다. 꾸미기는 임시 미리보기만 확인하고 저장하지 않았습니다.

가상 학생21명의 나라 JSON·저장 버전과 지도 위치21개는 기존 checkpoint 해시와 같습니다. v6 원본187개 파일의 크기/SHA-256도 일치합니다. 엔진·문항·보물 효과·음향·배치·지도 기하 등 보호 대상 public/game28개 파일은 변경하지 않았습니다. 이 기록은 운영 데이터 백업 검증이 아닙니다.

실제 화면: qa/graphics-avatar-desktop.png, graphics-characters-desktop.png, graphics-buildings-desktop.png, graphics-building-desktop.png, graphics-building-mobile.png, graphics-town-desktop.png, graphics-quiz-desktop.png. 파일별 SHA-256과 자세한 결과는 qa/graphics-verification.json입니다.

## 되돌리기

그래픽 직전 public/game61개 파일을 qa/pre-graphics-20261020/game에 복사하고 manifest.json에 크기·SHA-256을 남겼습니다. 로컬 서버를 종료한 뒤, graphics-verification.json의 changed8개 파일을 이 백업에서 같은 경로로 복사하면 이전 화면으로 복구할 수 있습니다. 추가된 building-ui.mjs와 graphics-upgrade.css는 이전 index/app에서 참조하지 않아 사용되지 않습니다. 로컬 DB를 복원하거나 초기화할 필요가 없습니다.

운영 반영은 별도 승인 후에만 진행합니다. 배포 전에 기존 프로젝트ID·주소·DB연결 확인, 전체 운영 DB의 생략 없는 백업과 격리 복원 검증 조건을 유지합니다.
