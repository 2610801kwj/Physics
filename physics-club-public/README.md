# 64th Physics Club — GitHub-only edition

용산고등학교 물리탐구부 운영 페이지. GitHub Pages 정적 배포만 사용하며 Cloudflare, 외부 API, 별도 서버는 사용하지 않습니다.

## 저장소 구성

- `physics-club-public` (Public): 웹사이트 소스와 GitHub Pages 배포 workflow.
- `physics-club-private` (Private): 관리자 화면에서 내려받은 암호화 백업 파일을 보관하는 저장소.

## 중요한 동작 방식과 한계

GitHub Pages는 정적 파일 호스팅입니다. 브라우저에서 Private 저장소에 안전하게 로그인하거나 데이터를 직접 읽고 쓸 수 없습니다. 따라서 이 버전은 다음과 같이 동작합니다.

- 회원 계정과 사이트 데이터는 **각 사용자의 현재 브라우저에 로컬 저장**됩니다.
- 최초 관리자는 `https://계정.github.io/저장소/?setup` 에서 생성합니다.
- 비밀번호는 브라우저 Web Crypto의 PBKDF2-SHA-256으로 해시해 저장합니다. 비밀번호 원문은 저장하지 않습니다.
- 관리자는 Admin Dashboard의 **비공개 데이터 백업**에서 암호화 백업을 내보내고, 파일을 Private 저장소에 직접 업로드합니다.
- 백업 복원은 같은 화면에서 백업 파일과 암호를 지정합니다. 복원하면 현재 브라우저 데이터가 백업 내용으로 교체됩니다.
- 백업 암호는 12자 이상으로 설정하고, Private 저장소와 다른 안전한 장소에 별도 보관합니다.
- 로그인은 해당 브라우저 안에서만 유효합니다. 다른 기기·브라우저와 계정 및 데이터가 자동 동기화되지 않습니다.

**중요:** 이 방식은 서버 기반 계정 시스템이 아닙니다. 브라우저 저장 데이터를 지우거나 기기를 잃으면 백업이 없는 데이터는 복구할 수 없습니다. 브라우저 로컬 저장소는 사이트 방문자에게 공개되지는 않지만, 기기 관리자나 같은 브라우저 프로필에 접근할 수 있는 사람으로부터 완전한 보안을 제공하지 않습니다. 민감한 개인정보를 불필요하게 수집하지 마세요.

## Public 저장소 배포

1. 이 폴더 내용을 새 GitHub **Public** 저장소(예: `physics-club`)의 `main` 브랜치에 올립니다.
2. 저장소 `Settings → Pages → Build and deployment → Source`에서 **GitHub Actions**를 선택합니다.
3. `main`에 push하면 `.github/workflows/deploy.yml`이 빌드와 배포를 진행합니다.
4. `https://<계정>.github.io/<저장소>/` 로 접속합니다.
5. 최초 접속 시 주소 뒤에 `?setup`을 붙여 관리자 계정을 생성합니다. 생성 후 일반 주소로 다시 접속합니다.

저장소 이름이 `<계정>.github.io`인 사용자/조직 사이트라면 `NEXT_PUBLIC_BASE_PATH`는 workflow에서 자동 설정되며 Pages가 제공하는 base path를 사용합니다.

## Private 저장소 설정 및 백업

1. 별도 GitHub **Private** 저장소(예: `physics-club-private`)를 만듭니다.
2. `backups/` 폴더에 Admin Dashboard에서 생성한 `*.pcbackup.json` 파일을 업로드합니다.
3. 백업 파일은 AES-256-GCM으로 암호화되어 있습니다. 암호 없이는 내용을 복원할 수 없습니다.
4. 백업 암호를 Private 저장소, GitHub 계정, 백업 파일과 같은 위치에 기록하지 마세요.
5. 복원할 때는 Private 저장소에서 백업 파일을 내려받아 웹사이트 Admin Dashboard에서 선택합니다.

## 개발 및 빌드

필요: Node.js 22 이상.

```bash
npm ci
npm run dev
npm run typecheck
npm run build
npm test
```

## 사진과 첨부파일

사진(JPG/JPEG/PNG/GIF/WEBP/AVIF)은 자료 목록에서 작은 미리보기를 표시합니다. PDF/DOCX/XLSX/PPTX 등은 파일명과 다운로드 기능을 제공합니다. 현재 브라우저 저장소 방식에서는 첨부파일을 작게 유지하는 것이 좋습니다.

## 개인정보 및 데이터 주의

- 회원의 연락처 등 개인정보는 꼭 필요한 경우에만 저장하고, 이용 목적과 보관 기간을 구성원에게 안내하세요.
- 암호화 백업 파일도 GitHub 저장소에 영구 이력이 남을 수 있습니다. 삭제·정정 요청과 보관 정책을 따로 관리하세요.
- Public 저장소에는 실제 회원 데이터, 백업 파일, 비밀번호, 개인 연락처를 절대 커밋하지 마세요.
- GitHub Pages 주소와 브라우저 로컬 로그인은 비공개 웹서비스 인증을 대체하지 않습니다.
