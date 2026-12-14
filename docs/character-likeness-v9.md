# 전체 인물의 개별 인물화 보완 — 로컬 v9

> 전체 인물 통합 뒤 학습·시나리오까지 보완한 최신410개 검사와 운영 미반영 상태는 [v10 검증](v10-local-verification.md)에 기록했다.

김구·세종에 이어 나머지46명도 개별 래스터 인물화로 교체했다. 총48명은 역사·전승 인물32명과 창작 주민16명이다. 나이·얼굴형·머리·수염·체형·복식·역할 도구를 구분했다. 로컬 개발본만 수정했으며 운영 데이터·배포·DB 스키마·게임 규칙은 변경하지 않는다.

46개 새 자산의 저장 경로·SHA256·치수·자료 구분·참고 URL·실제 생성 프롬프트는 [전체 자산 명세](character-illustrations-v9-assets.json)에 기록했다. 기존 김구·세종의 생성 입력은 아래에 보존했다. 내장 `image_gen`을 인물마다 별도로 호출했으며 CLI·별도 API 키는 사용하지 않았다.

## 자료와 표현

- 김구: [백범김구기념관 인물 소개](https://www.kimkoomuseum.org/_jpn/sub/sub02_01.asp)에 명시된 단독 사진을 참고했다. 얼굴 윤곽, 짧고 물러난 머리선, 안경, 나이 든 인상과 단정한 근대 복장을 반영한 새 그림이다. 사진 자체를 게임에 넣거나 촬영 연도를 추측하지 않았다.
- 세종: [전통문화포털](https://www.kculture.or.kr/brd/board/275/L/menu/474?bbIdx=8496&brdType=R)의 1973년 표준영정과 [한국학중앙연구원 설명](https://dh.aks.ac.kr/Encyves/wiki/index.php/세종대왕_표준영정)을 확인했다. 사진이 아닌 후대 영정에서 익숙한 인상·붉은 곤룡포·검은 익선관을 참고한 창작 인물화다. 실제 당대 얼굴의 복원이나 표준영정 원본으로 소개하지 않는다.

안창호는 국사편찬위원회의 이름이 명시된 사진, 윤동주는 연세대학교 윤동주기념관의 연희전문학교 졸업 사진, 유관순은 국사편찬위원회에 이름이 명시된 인물카드의 사진을 참고했다. 단체 사진 속 위치를 추측해 특정하지 않았다. 후대 초상을 참고한 사람과 시대·활동만 참고한 창작 얼굴은 자산 메타데이터와 상세 화면 설명으로 구분한다. 단군은 전승 인물이며 주민16명은 게임의 창작 인물이다.

참고 원본은 Git에서 제외한 작업 폴더에만 보관한다. 게임에는 새로 생성한 그림만 포함한다. 원본 사진·표준영정 파일이나 설명 이미지 전체를 배포 소스에 복사하지 않는다.

| 인물 | 프로젝트 자산 | 용도 |
|---|---|---|
| 김구 | `public/game/assets/characters/kimgu-likeness-v1.png` | 카드·상세·담당·산책 선택의 상반신, 마을의 전신 |
| 세종 | `public/game/assets/characters/sejong-likeness-v1.png` | 위와 동일 |
| 나머지46명 | `public/game/assets/characters/<인물ID>-likeness-v1.webp` | 위와 동일, 개별 경로는 전체 자산 명세 |

자산은 모두1024×1536이고 투명 여백을 유지한다. 새46개는 원본PNG의 내용과 치수를 유지한 채 WebP quality86·alphaQuality100으로 인코딩해 전송 용량을 줄였다. 상반신은 같은 파일의 표시 범위를 중첩 SVG로 확대하며 파일을 잘라 저장하지 않는다. `historical-portraits.mjs`의 `portraitCrop`은 정규화된1000×1500 좌표다. 전신은 기존 발 기준 좌표에 놓는다. 작은 마을에서는 이름표와 전설 효과도 함께 사용하고, 상세 화면에서는 얼굴을 크게 보여 준다.

## 유지한 동작

보유 검사 뒤에만 새 그림을 표시한다. 아직 발견하지 않은 인물 카드·산책 선택·마을에 자산을 추가하지 않는다. 산책 선택0~6명과 친구 방문 처리, 전설의 이름·광륜·발밑 문양을 유지한다. 기존 SVG 망토는 전신 그림에 중복으로 그리지 않는다. 플레이어의 꾸미기·장비 SVG는 그대로다. 저장 객체에 그림 경로·얼굴 정보·새 능력을 쓰지 않는다. 인물ID·보유수·레벨·담당·선택 인물·기존 능력은 변경하지 않는다.

## 생성 방식과 선정 프롬프트

Codex 내장 `image_gen` 도구와 `imagegen` 스킬을 사용했다. 출력은 프로젝트 안에 복사했고 생성 원본도 남겼다. 아래는 앞서 선정한 김구·세종 두 자산의 입력이다. 추가46명의 정확한 입력은 전체 자산 명세를 따른다.

공통 생성 프롬프트:

```text
Use case: identity-preserve / historical-scene. Asset type: transparent full-body character art for an existing Korean educational strategy village game, also cropped into face-centered portrait cards. Style: finely painted semi-realistic historical strategy game illustration, recognizable individual facial anatomy, dignified and approachable, restrained warm natural colors, clean crisp silhouette and readable fabric folds, gentle soft daylight. Natural adult anatomy about 5.5 to 6 heads tall. Entire person visible from top of headgear to soles of shoes, standing in a calm three-quarter frontal pose, facing viewer slightly to the left. Portrait 2:3 canvas, exactly one centered person, head near upper 8%, feet near bottom 94%, generous transparent margin. Genuine transparent background, no scenery, no text, no captions, no frame, no letters, no watermark, no gold aura or badge. Not chibi, not baby-face, not oversized cartoon eyes, not a generic young handsome avatar. Render the face sharply enough to recognize when cropped as a portrait.
```

김구: 공통 프롬프트 뒤에 다음을 붙이고 기념관의 이름이 명시된 사진 포함 소개 이미지를 참고 입력으로 사용했다.

```text
Reference image role: identity reference only. The named museum biography explicitly identifies the individual portrait on the upper RIGHT as Kim Gu / Kim Koo (1876–1949). Use ONLY that pictured man for facial identity; ignore all Japanese text, blue panels and layout. Make a new original full-body game illustration of this older Korean independence leader. Preserve his distinctive broad forehead and receding short graying hair, prominent ears, round dark-rimmed spectacles, narrow thoughtful eyes, weathered slightly hollow cheeks, long straight nose and firmly closed modest lips. Keep the reference age and recognizably similar facial proportions; do not rejuvenate or idealize him; clean shaven appearance as in reference. He wears a simple dark charcoal high-collared button-front 1940s tunic jacket, dark matching trousers and plain black shoes, one modest brown closed notebook held at waist. No business necktie, no royal clothes, no medal or invented rank. This is a newly illustrated character, not a restored photograph. Identity accuracy is more important than cuteness.
```

세종: 공통 프롬프트 뒤에 다음을 붙이고 표준영정을 참고 입력으로 사용했다.

```text
Reference image role: recognizable historical visual reference, NOT a photographic likeness. It is the familiar posthumous 1973 standard portrait of King Sejong of Joseon, not a surviving lifetime portrait. Create a new original standing game illustration using its broad mature face, calm narrow eyes, substantial cheeks, restrained dark moustache and short neat beard as recognizability cues. A stout middle-aged Korean king in a clearly RED long gonryongpo robe with restrained round gold dragon insignia on chest and shoulders, a properly tall black ikseongwan with subtle side wings, dark belt and dark shoes. No forehead jewel, no European crown. Keep broad robe and adult proportions; do not make the common generic pointy-faced sage or a cute child with a big head. Hands relaxed, gently holding one small closed traditional blue-bound book against the waist (no lettering). Do not reproduce the throne, seated posture, painted texture or composition of the source. This is a distinct original educational-game illustration, only following the conventional recognizable image of Sejong. No claim to reconstruct his actual face.
```

선정한 세종 자산에는 생성 후보와 표준영정을 함께 입력해 다음 보완을 적용했다.

```text
Image1 is the edit target: the newly created standing full-body game illustration of King Sejong. Image2 is only a familiar later standard-portrait reference for the face, not an actual photograph. Keep Image1's complete standing pose, tall black royal cap, red dragon robe, hands, blue book, belt, fabric, dark shoes and overall layout unchanged. Refine ONLY the facial likeness toward the widely recognized mature Sejong image: slightly broader and fuller cheeks and jaw, naturally narrower calm eyes, more substantial middle-aged face and restrained moustache, no actor-like youthful face and no pointy sage look. Keep it an original painted game illustration, not a copy of the source portrait. Also finish it as a truly CLEAN transparent cutout: remove all colored haze, atmospheric glow, gradient, dark vignette or floor shadow outside the real person silhouette; alpha zero outside the figure with clean anti-aliased edges, no checkerboard/background. No labels or new objects. Entire headgear and both shoes remain visible. Portrait2:3 canvas.
```

## 확인

이전 두 인물 단계에서390개 검사가 통과했으며, 전체48명 통합 후 같은 전체 검사를 다시 실행한다. 자산 검사는48명 경로의 빠짐·중복, PNG/WebP의 형식·완전성·투명 모드·비율·체크섬을 확인한다. 미보유 자산 숨김, 알 수 없는 ID 차단, 플레이어 장비 보존, 선택 인물만 산책, 방문 읽기 전용, 저장 객체 불변성도 검증한다. 인코딩된46개 파일은 디코딩한 픽셀의 투명 영역과 인물 영역을 검사한다.

실제 브라우저에서는 가상 학급의 검토용 인물 보유와 산책 선택으로 카드·상세·산책을 확인한다. 검토 전 가상 저장을 `.local-data/`에 보관하고 기존 건물·땅·자원·학습·시나리오 필드는 유지한다. 전체 그림 검토는 public 밖의 `.local-data/people-review.html`을 로컬 전용 `/__local/people` 경로로 연다. 이 경로와 파일은 운영 게임·학생 도감에 포함되지 않는다. 가상 장면을 실제 학생 플레이나 운영 적용 결과로 보고하지 않는다. 실제 캡처와 최종 실행 결과는 소스에서 제외한 `qa/`에 보관한다.
