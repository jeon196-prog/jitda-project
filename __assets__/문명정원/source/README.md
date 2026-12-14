# 문명정원 — 배움으로 자라는 나의 나라

초등학생이 역사 문제를 풀며 나라를 꾸미고 학급 친구의 나라를 방문하는 한국사 웹게임입니다. 현재 로컬 개발본은 8개 시대, 총576문항(역사560개+창작 넌센스16개), 역사 인물·창작 주민48명, 유물 기반 보물40종, 건축물·장식66종을 제공합니다. 시대별로 기존36개를 보존하고 새36개를 추가했습니다. 고조선 체험은 브라우저에, 학급 기록은 Cloudflare D1에 저장합니다.

2026-10-21 문항 확장은 **로컬에만 반영했으며 배포하지 않았습니다.** 운영 주소·DB·스키마는 변경하지 않았습니다. 구성·기록 보존·검증 내용은 [576문항 개발 문서](docs/question-bank-576-local.md)를 참고하세요.

## v10.1 — 꾸미기 상점과 보행

현재 첫 화면과 게임 안에는 `v10.1 · 정식판`을 표시합니다. 앞서 v11 개발판으로 검토한 내용을 사용자가 지정한 v10.1로 확정했습니다. 8개 시대의 의상·장신구·동행 동물24종을 구입하고 착용할 수 있습니다. 아이템 효과는 모두0이며, 기존 무료 복장·보물 장비·학생 기록은 유지합니다. [가격·학습 조건과 경제 계산](docs/cosmetic-shop-v11.md), [개발 당시 화면·통합 검증 결과](docs/v11-local-verification.md)를 확인하세요.

메뉴의 **꾸미기 상점**, 내 캐릭터 화면, 장터에서 들어갑니다. 하루 서로 다른3문항을 학습한 누적일과 서로 다른 정답 문항수를 함께 확인하며, 같은 날 반복·선물만으로는 조건을 대신할 수 없습니다. 기본 진행에는 구매가 필요 없습니다. 인물화48명의 산책에는 양발·옷자락 분할 보행을 적용했습니다.

개발과 화면 검증은 별도 개발 폴더와 가상 학생21명에서 수행했습니다. v10.1 운영 배포 결과는 별도 배포 보고서에 기록합니다. 로컬 실행 방법은 아래와 같습니다. `node scripts/prepare-shop-showcase.mjs`는 표시된 가상08번만7일 학습·검토 자원으로 준비하며, 원래 가상 기록을 별도로 보관합니다. 운영 자료에는 사용할 수 없습니다.

## v10 개발 및 배포 이력

[당시 전체 점검과 검증 결과](docs/v10-local-verification.md)에 문항·보상·시나리오 권리·지도 성장·복구 방법을 정리했습니다. 기존192문항의 ID·선택지·정답·기록 연결은 유지하고, 추가 탐구96개는 재료·뽑기권을 지급하지 않는 경험치 중심 선택 활동으로 구분합니다. 미해결 심화 문제로 기본 복습이 막히지 않습니다.

전체48명(역사·전승 인물32명, 창작 주민16명)의 개별 인물화 보완은 [자산과 근거](docs/character-likeness-v9.md)에 기록했습니다. 사진·후대 초상·창작 표현을 구분하며 카드·상세에서 얼굴을 확대하고 마을에서는 같은 그림의 전신을 사용합니다. 운영 적용 전 로컬 개발 변경입니다.

v8 운영 소스 `cbaef3acfe2faff92df7a7deb23a6900684b0bde`에서 분리한 개발본입니다. 이 소스의 수정·시험은 운영 배포를 뜻하지 않습니다. 로컬 서버에는 가상 학급과 가상 학생 21명만 사용합니다.

```powershell
$env:MUNMYEONG_LOCAL_PORT='5174'
node scripts/local-game-server.mjs
```

`http://127.0.0.1:5174/__local/start`에서 가상 학생으로 시작합니다. `node scripts/prepare-growth-showcase.mjs`는 명시적으로 표시된 가상 DB만 확인하여 첫 가상 나라를 한 번 꾸미는 시각 검토 도구입니다. 실제 학생 자료를 가져오지 않습니다. 필요 런타임은 Node.js 22.13 이상이며 이 PC의 개발본은 기존 설치 의존성을 연결해 사용합니다.

도시 투자·학습 제작의 수급 계산은 [설계 기록](docs/growth-v9-design.md), 마을 풍경은 [상징 건물 기록](docs/village-identity-v9.md), 인물 복식·도구와 자료의 범위는 [그림 근거](docs/character-visual-basis-v9.md)를 확인하세요. 보물 효과는 예전 README 문구보다 현재 엔진과 [v6 효과 문서](docs/treasure-powers-v6.md)를 우선하며, v9에서는 소유 나라의 시대에 따른 성장과 상한을 적용합니다.

## 성장수첩·땅·학급 장터

발견 제한·진급 확인·옛 원정 연구 권리와 보물 성장 계산의 최신 규칙은 [v9 수집 규칙](docs/collection-v9-rules.md)을 따릅니다.

- **시대 성장:** 해당 시대의 서로 다른 정답 18개, 건물 3종, 보물 2종이 다음 시대의 조건입니다. 과거에 열린 시대는 후퇴하지 않습니다. 로컬 체험은 별도 고조선 24문제를 제공합니다.
- **땅 확장:** 9×9(81칸) → 11×11(121칸) → 13×13(169칸) → 15×15(225칸). 학습과 시대, 자원 조건으로 확장합니다. 기존 건물 좌표를 보존하고 산책 경로도 확장된 경계에 맞춥니다. 확대 지도는 방향 버튼으로 이동할 수 있습니다.
- **성장수첩:** 한국 시간 기준으로 서로 다른 정답 3개/6개, 건설·강화 1회의 일일 의뢰가 갱신됩니다. 역사·건축·보물·땅에 관한 누적 목표 12개도 있습니다. 보상은 직접 받으며 한 번만 지급합니다. 일일 의뢰에는 첫 정답과 당일 보상 대상 복습이 포함됩니다.
- **학급 선물:** 두 학생 모두 쓸 수 있는 건축 자원 10/20/30개를 선물합니다. 보내기 하루 3회, 같은 친구에게 하루 1회, 받는 사람에게 하루 5개까지 생성됩니다. 선물은 보관 후 받기를 누를 때 지급하고, 미수령 선물은 보낸 사람이 취소할 수 있습니다. 취소도 당일 한도에 포함됩니다.
- **학급 교역:** 자원 10/20/30/40/50개 중 서로 다른 두 재료의 교환을 제안합니다. 대기 제안은 최대 3개, 하루 등록·수락은 각 5회입니다. 제안자의 자원은 장터에 맡기고, 수락자는 즉시 교환합니다. 제안자는 완료된 교역에서 정산받습니다. 수락 전 취소하면 보관 자원을 돌려받습니다.
- **마을 상인:** 체험과 학급 모두 하루 5회, 열린 재료 20개를 다른 재료 12개로 교환합니다. 선물·교역은 역사 성장 점수를 주지 않습니다. 두루마리·탐사 도장·인물·보물은 교환하지 않습니다.

## 캐릭터·보물·소리

- **인물 수집:** 등급 확률 55/30/12/3%와 10/30/60회 보장을 유지합니다. 선택된 등급에서는 미보유 인물을 먼저 만나고, 모두 모으면 다른 후보가 있을 때 직전 인물의 반복을 피합니다. 고조선에는 일반 주민 8명과 희귀 주민 4명을 추가했습니다. 창작 주민의 직업·별칭은 실제 인명 기록과 구분해 표시합니다.
- **내 캐릭터:** 피부색·머리·옷과 이미 열린 시대의 복장을 선택합니다. 서로 다른 정답 4개마다 최대 17레벨까지 오르며, 직접 건설을 맡길 수 있습니다. 보유 인물 중 산책할 인물을 0~6명 선택해 서버에 저장하며, 담당 인물의 능력 선택과는 별개입니다. 친구 방문에는 상세 풀이 기록을 제외한 공개 아바타 프로필을 사용합니다.
- **보물 탐사:** 최초 탐사 도장 3개를 받고, 첫 정답 또는 다음 날 보상 대상 복습마다 1개를 모읍니다. 도장 3개로 현재 시대의 미보유 보물 한 점을 확정 획득합니다. 인물도 현재 시대에서만 모집합니다. 진급 전 미발견 인물·보물 수를 확인하고 동의해야 하며, 기존 소유품과 지난 시대의 기록은 유지합니다. 이미 열린 옛 원정의 수집 목표를 막지 않도록 제한된 비무작위 연구 경로를 제공합니다.
- **보물 장비·전시:** 소유한 착용 가능 보물을 손이나 머리에 장착하며, 전시는 세 점을 유지합니다. 착용 능력, 학습·교역 보너스, 해당 건물 할인 등 실제 효과가 있고 소유 나라의 시대에 따라 성장합니다. 미발견 이름·그림·효과는 수집 화면에서 표시하지 않습니다. 건축물 보물의 마을용 복제 모형을 별도로 세워도 원본 보물·착용·전시는 보존합니다. 그림·등급·능력은 게임 표현이며 유물 정보에는 출처를 제공합니다.
- **오디오:** 브라우저 Web Audio로 합성한 배경음과 퀴즈·건설·뽑기·발굴 효과음을 사용합니다. 첫 사용자 조작 후 재생되며, 배경음·효과음·음량을 별도로 조절하고 기기에 저장합니다. 숨겨진 탭에서는 소리를 멈춥니다.

## 소스와 저장 호환성

- `public/game/`: 게임 화면, 공용 엔진, 아바타·보물 렌더링, 오디오. `expansion-data.mjs`에 창작 주민과 유물 자료가 있습니다.
- `lib/historical-data.mjs`, `lib/longplay-questions.mjs`: 정답·해설을 포함한 서버용 학급 학습 자료. `node scripts/sync-game-data.mjs`로 정답·해설을 제외한 공개 자료를 갱신합니다.
- `lib/game-server.mjs`, `app/api/game/[...path]/route.ts`: 학급·인증·보상·건설·수집 API. 서버에서 소유권과 자원을 검증하고 버전 비교로 동시 변경을 보호합니다.
- `normalizeNation(saved)`는 원본을 바꾸지 않고 기존 `version:1` 나라에 `collectionVersion:1`, `avatarVersion:1`, `expansionVersion:1`의 새 필드를 추가합니다. 인물·건물·자원·풀이 기록을 초기화하지 않으며 최초 탐사 도장은 한 번만 지급합니다. 서버는 다음 성공한 변경 때 정규화 상태를 저장합니다. 선물·교역·요청 중복 방지를 위한 새 D1 테이블은 `drizzle/0002_classroom_social.sql`과 정식 Drizzle 메타데이터로 추가합니다. 기존 마이그레이션은 변경하지 않습니다. 여러 SQL 변경은 하나의 D1 batch에서 나라 저장 버전과 보관 자원의 상태를 함께 검증합니다.

## 게임 검증

엔진·실제 SQLite 서버·오디오 검증을 실행합니다. SQLite 검증은 실제 `drizzle/*.sql` 마이그레이션을 사용합니다.

```sh
node --test --test-isolation=none --test-reporter=spec tests/civ-engine.test.mjs tests/server.test.mjs tests/audio.test.mjs
```

검증 범위에는 기존 저장 복원, 기본 건설단으로 전 시대 완주, 확장 지도 경계, KST 일일 목표와 한도, 선물·교역 동시 수락·취소·정산 경합, 요청 재전송과 SQL 실패 시 전체 롤백, 중복 보상·동시 발굴 방지, 인물 반복 완화, 보물 수집·전시·장착, 아바타 성장·건설, 학급 간 접근 분리, 소리 설정·재생 수명 관리가 포함됩니다. 화면에서는 아바타 편집·장착·초안 유지·마을 산책과 375px 모바일 폭을 별도로 확인했습니다.

## Framework

Built on [vinext](https://github.com/cloudflare/vinext), Cloudflare D1, and Drizzle. The starter's runtime and publishing notes follow.

## Prerequisites

- Node.js `>=22.13.0`
- Portable: Windows, macOS, or Linux; no Bash required
- Managed Linux: managed Linux runtime with Bash, `flock`, `curl`, `sha256sum`, and GNU `timeout`
- Git is required only for publishing

## Sites Lifecycle

The Sites initializer copies the shared starter and selects managed-linux only when `SITES_MANAGED_LINUX_CONTAINER=1`; otherwise it selects portable. It saves the selection only in ignored `.sites-runtime/execution-profile.json`. Both profiles copy/configure first, then use the plugin's separate `install-dependencies.mjs` step to measure installation independently. Edit source under `app/` and follow the Sites skill for installation, preview, builds, and publishing.

Run `node <plugin-root>/scripts/configure-execution-profile.mjs` only when the profile is unknown for the current checkout and environment. Profile changes do not alter tracked source or require reinstalling otherwise-valid dependencies; restart an existing preview to use the new selection. Do not commit or upload `.sites-runtime/`.

This starter does not use `wrangler.jsonc`.

`install:ci` runs `npm ci` once against the shared lockfile, disables parent-workspace discovery, and includes required dev/optional dependencies despite production/omit settings. Sharp defaults to prebuilt binaries unless explicitly configured otherwise. Do not overlap installers.

- **Portable:** Preserve host HOME, npm cache, registry, proxy, temporary paths, retry/concurrency settings, and lifecycle-script policy. Use `--prefer-offline --no-audit --no-fund`.
- **Managed Linux:** Use the existing project-local HOME/cache/tmp setup and Linux install lock, tarball preflight, and timeout. Restore the image-seeded npm cache only when its lockfile hash matches; retain network fallback. Builds keep their existing timeout. These helpers are not invoked by the portable profile.

`scripts/sites-env.mjs` preserves the caller's HOME, npm cache, proxy, XDG, and temporary-directory configuration while defaulting Wrangler and Miniflare state to the checkout. If npm reports an unwritable cache, select a writable path with `npm_config_cache` for that install. The `dev` and `start` scripts also keep Wrangler logs inside the checkout. Generated `.sites-runtime/` and `.wrangler/` directories are disposable and ignored by Git.

On portable, `npm run dev` uses `vinext dev` with HMR, starting at port 5173. Vinext records the running server in ignored `.vinext/` state, rejects an ordinary duplicate launch, and recovers stale state after a stopped process; exactly simultaneous starts can race. Pass `--port <port>` or `--hostname <host>` after `npm run dev --` when needed; keep portable previews on loopback.

For browser QA on managed Linux, use `sites-preview start`. The project's dev script runs Vite and accepts the supervisor's `--host 0.0.0.0 --port 4173 --strictPort` arguments. The internal browser uses `http://terminal.local:4173/`; it is not a user-facing URL. The supervisor owns the preview lifecycle. The ignored local profile survives the supervisor's cleared process environment.

The portable profile simulates ChatGPT sign-in only for loopback development requests. Visit `/signin-with-chatgpt?return_to=/` to sign in as `local_seedy` (`seedy@sites.test`, display name `Seedy`) and `/signout-with-chatgpt?return_to=/` to sign out. The development cookie preserves that identity across server restarts. Mock auth is disabled in the managed-linux profile and is not included in production builds; hosted authentication remains dispatch-owned.

The Worker uses `vinext/server/fetch-handler`, including Vinext's config-aware image handling. After building, `npm start` runs that Worker locally through Wrangler on `127.0.0.1`, sharing `.wrangler/state` with dev preview and local D1 migrations; it does not deploy the site or simulate sign-in. Use the URL printed by the server. Pass `npm start -- --port <port>` to select a different built-preview port.

Local previews use Miniflare's placeholder `Request.cf` metadata without a network lookup. Set `CLOUDFLARE_CF_FETCH_ENABLED=true` to opt into fetching preview metadata; this setting does not change hosted request metadata.

Local tool usage metrics are disabled by default. Set `WRANGLER_SEND_METRICS=true` to opt in.

## Included Shape

- edit site code under `app/`
- `app/chatgpt-auth.ts` provides optional dispatch-owned ChatGPT sign-in helpers
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `db/index.ts` reads the D1 binding from the Cloudflare Worker environment
- `db/schema.ts` defines classroom, player, session, quiz challenge, reaction, resource gift, trade, and idempotent social request records
- `@cloudflare/workers-types` provides Worker types; `cloudflare-env.d.ts` declares optional `DB`/`BUCKET` bindings—update these declarations if binding names change
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

Signed-in visitors receive both `oai-authenticated-user-id` and `oai-authenticated-user-email`. Private Sites require every visitor to sign in; public Sites may also have anonymous visitors, for whom neither header is present.

The user ID is stable for the same user on the same Site and different across Sites. Use it as the durable user key; use email and name for display or contact purposes.

SIWC-authenticated workspace sites may also receive `oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty `name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by `oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use the returned `userId` as the stable user key for user-owned records; do not use email as a durable identifier.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send anonymous visitors through Sign in with ChatGPT.
- In a Server Component, start sign-in with `<a href={chatGPTSignInPath(returnTo)} target="_top">`. The auth helper module is server-only; do not import it into a Client Component.
- Do not use `fetch`, XHR, a client-side router, or a framework link that can prefetch the sign-in route. SIWC must start as a top-level navigation.
- Never request the AuthAPI authorization endpoint directly. The dispatch-owned `/signin-with-chatgpt` route must start the SIWC flow.
- Use `chatGPTSignOutPath(returnTo)` for browser sign-out links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the OAuth cookies, and identity header injection. Do not implement app routes for those reserved paths. Routes that do not import and call the helper remain anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the Sites hosting platform's access policy controls for workspace-wide restrictions, or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write actions tied to the current ChatGPT user. Leave public content anonymous.

## Local D1 migrations

For a D1-backed local preview, generate SQL with `npm run db:generate`. Build once through the Sites skill's build entrypoint (or `npm run build` for standalone use) to generate `dist/server/wrangler.json`, rebuilding if bindings change. From the project root, apply each pending migration in order:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_example.sql
```

Replace the filename with the pending migration and `DB` with your D1 binding name if different. Use `.wrangler/state`, not `.wrangler/state/v3`; Wrangler adds the versioned directories. Do not replay migrations already applied locally. This updates only the preview database; publishing applies production migrations separately.

## Diagnostic Commands

- `npm run install:ci`: perform the one locked dependency install
- `npm run dev`: start the Vite/Vinext development server
- `npm run build`: build the deployable Sites artifact
- `npm run start`: preview the built Worker locally with D1/R2 support
- `npm run db:generate`: generate Drizzle migrations after schema changes

When using the Sites plugin, follow its skill instructions for installation, builds, and publishing. These npm commands remain available for standalone use.

The portable build runs Vinext directly without a host `timeout` command. The managed-linux build uses `scripts/build-verified.sh` and its existing `SITES_BUILD_TIMEOUT` setting.

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)
