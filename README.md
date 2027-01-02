# 64th Physics Club — GitHub-only edition

용산고등학교 물리탐구부 운영 페이지입니다. 별도 서버나 외부 인증 서비스 없이 GitHub Pages와 GitHub Actions를 사용합니다.

## 저장소 구성

- `Physics` (Public): 웹사이트 소스, 공개용 `public/shared-data.json`, 암호화된 회원 인증 파일.
- `Physics-PRIVATE` (Private): 회원 인증 원본(암호화 계정 파일)과 공유 데이터 원본을 보관합니다.

## 저장소 간 동기화

`shared-data.json`은 양방향으로 동기화됩니다.

- `Physics/public/shared-data.json` 변경 → `Physics-PRIVATE/shared-data.json`
- `Physics-PRIVATE/shared-data.json` 변경 → `Physics/public/shared-data.json`
- `Physics-PRIVATE/accounts.enc.json` 변경 → `Physics/public/accounts.enc.json` (암호문만 공개 저장소로 전달)

자동 동기화 커밋에는 `[skip sync]`가 포함되어 반복 실행을 막습니다. 같은 파일을 양쪽에서 동시에 수정하면 마지막 동기화가 앞선 변경을 덮어쓸 수 있으므로, 한 번에 한쪽에서만 수정하세요.

## GitHub Actions Secrets

두 저장소의 `Settings → Secrets and variables → Actions`에서 설정합니다.

### `Physics` (Public)

- Secret 이름: `PRIVATE_REPO_TOKEN`
- Fine-grained PAT 대상 저장소: `Physics-PRIVATE`만 선택
- Repository permissions: `Contents: Read and write`

### `Physics-PRIVATE` (Private)

- Secret 이름: `PUBLIC_REPO_TOKEN`
- Fine-grained PAT 대상 저장소: `Physics`만 선택
- Repository permissions: `Contents: Read and write`

토큰은 GitHub Actions에서만 사용하며 웹사이트 코드나 JSON에 직접 입력하지 마세요.

## 회원 계정과 로그인

- 회원 계정은 Private 저장소의 `accounts.enc.json`에 AES-256-GCM 암호문 형태로 저장합니다.
- 비밀번호 원문은 저장하지 않습니다. 회원별 무작위 salt와 IV를 사용하고 PBKDF2-HMAC-SHA256 600,000회로 키를 만듭니다.
- Private 저장소의 `sync-accounts.yml`이 암호문만 Public 저장소로 복사합니다.
- 브라우저는 입력한 아이디와 비밀번호로 본인 계정 레코드를 복호화해 로그인합니다. Private 저장소 토큰은 브라우저에 전달되지 않습니다.
- 최초 관리자 계정과 새 회원 계정은 Private 저장소에서 `scripts/add_account.py`로 발급합니다. 웹사이트의 회원 관리 화면에서 새 계정을 발급하는 기능은 이 정적 로그인 구조에서 지원하지 않습니다.

### 계정 발급

Private 저장소에서 Codespaces 또는 Python 환경을 열고 실행합니다.

```bash
pip install -r requirements.txt
python scripts/add_account.py --username admin --name "관리자 이름" --role ADMIN --generation 64
```

새 회원은 `--role MEMBER`로 추가합니다. 필요하면 `--grade`, `--class-no`, `--number`, `--position`, `--contact` 옵션으로 부가 정보를 입력할 수 있습니다. 비밀번호는 실행 중 터미널에서 입력합니다. `accounts.enc.json`을 커밋·푸시하면 Actions가 Public 저장소로 암호문을 전달하고 Pages가 다시 배포됩니다.

## 중요한 보안 한계

GitHub Pages는 정적 호스팅이므로 서버에서 로그인 검증하거나 세션·권한을 강제할 수 없습니다. Public 저장소에는 암호문 파일이 공개되며, 공격자는 이를 내려받아 비밀번호를 오프라인으로 추측할 수 있습니다. 길고 고유한 비밀번호를 사용하세요. 이 방식은 사이트 화면에 접근을 제한하는 간단한 정적 로그인이지, 민감한 정보나 고위험 작업을 보호하는 서버 기반 인증이 아닙니다.

로그인 세션과 운영 데이터(공지·과제·제출물·첨부파일 등)는 현재 브라우저의 `localStorage`에 저장됩니다. 회원 인증 데이터는 Private에서 관리하지만, 사이트 운영 데이터가 모든 기기 사이에서 자동 동기화되는 것은 아닙니다. 브라우저를 바꾸거나 저장 데이터를 지우면 해당 기기의 로컬 데이터는 사라질 수 있으므로 암호화 백업을 별도로 보관하세요.

Public 저장소에는 실제 회원 개인정보, 연락처, 비공개 제출물, 백업 파일을 올리지 마세요. `shared-data.json`은 Public 사이트에 배포되므로 공개해도 되는 컬렉션 내용만 넣어야 합니다.

## 빌드 및 테스트

필요: Node.js 22 이상.

```bash
npm ci
npm run typecheck
npm run build
npm test
```
