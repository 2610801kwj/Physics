# 64th Physics Club — GitHub-only edition

용산고등학교 물리탐구부 운영 페이지입니다.

## 저장소 간 공유 파일 자동 동기화

- `Physics` (Public): 웹사이트와 `public/shared-data.json`
- `Physics-PRIVATE` (Private): 비공개 원본 `shared-data.json`

두 저장소의 `shared-data.json`은 GitHub Actions로 양방향 동기화됩니다.

- `Physics/public/shared-data.json`에 커밋하면 `Physics-PRIVATE/shared-data.json`으로 복사됩니다.
- `Physics-PRIVATE/shared-data.json`에 커밋하면 `Physics/public/shared-data.json`으로 복사됩니다.
- 자동 생성된 동기화 커밋에는 `[skip sync]`가 붙어 무한 반복을 막습니다.
- Public 저장소의 파일은 공개됩니다. 비밀정보·회원정보·비밀번호 해시·연락처·비공개 제출물은 절대 넣지 마세요.

## GitHub Secrets 설정

두 저장소 모두 `Settings → Secrets and variables → Actions → New repository secret`에서 설정합니다.

### `Physics` (Public)

- Secret 이름: `PRIVATE_REPO_TOKEN`
- Fine-grained PAT 대상 저장소: `Physics-PRIVATE`만 선택
- Repository permissions: `Contents: Read and write`

### `Physics-PRIVATE` (Private)

- Secret 이름: `PUBLIC_REPO_TOKEN`
- Fine-grained PAT 대상 저장소: `Physics`만 선택
- Repository permissions: `Contents: Read and write`

토큰은 workflow에서만 사용하며 웹사이트 JavaScript에는 포함하지 않습니다. 토큰을 코드나 JSON에 직접 입력하지 마세요.

## 동기화 사용법

1. 두 저장소의 `main` 브랜치에 수정본을 반영합니다.
2. 위의 두 Secrets를 등록합니다.
3. 양쪽 저장소에서 Actions가 활성화되어 있는지 확인합니다.
4. 어느 저장소에서든 해당 JSON을 수정하고 커밋하면 반대쪽 저장소에도 자동으로 복사됩니다.
5. `Physics`에 반영된 변경은 GitHub Pages 배포 workflow도 실행합니다.

## 중요한 한계

이 기능은 **두 GitHub 저장소의 JSON 파일을 양방향으로 복사하는 기능**입니다. 두 저장소 전체를 미러링하는 것은 아니며, 동시에 양쪽 파일을 수정하면 마지막으로 동기화된 내용이 다른 쪽을 덮어쓸 수 있습니다.

현재 웹사이트의 로그인·회원·기록 데이터는 기존 `localStorage` 기반 코드에 남아 있습니다. 따라서 이 저장소 동기화만으로 브라우저에서 입력한 모든 데이터가 자동으로 GitHub에 저장되거나, 모든 회원 기기 사이에서 자동 공유되는 것은 아닙니다. 웹사이트 기능과 이 JSON 파일을 연결하는 작업은 별도로 필요합니다.

## 최초 배포

1. 이 폴더 내용을 `Physics` Public 저장소의 `main`에 올립니다.
2. Private 폴더 내용을 `Physics-PRIVATE` Private 저장소의 `main`에 올립니다.
3. 두 Secrets를 등록합니다.
4. `Physics`의 `Settings → Pages → Build and deployment → Source`를 **GitHub Actions**로 설정합니다.

필요: Node.js 22 이상.

```bash
npm ci
npm run dev
npm run typecheck
npm run build
npm test
```
