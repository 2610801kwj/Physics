"use client";
import { useSession } from "./Shell";

export default function Members() {
  const { user, config } = useSession();
  const example = `python scripts/add_account.py --username newmember --name "부원 이름" --role MEMBER --generation ${config.generation}`;
  return (
    <section className="space-y-4">
      <div className="card space-y-2">
        <h2 className="text-lg font-semibold">회원 계정 관리</h2>
        <p className="text-sm text-muted">
          회원 계정은 Physics-PRIVATE 저장소에서 발급합니다. GitHub Pages는 서버가 아니므로 이 화면에서 계정을 직접 만들거나 전체 회원 명단을 안전하게 조회할 수 없습니다.
        </p>
        <div className="rounded-lg bg-soft p-3 text-sm">
          <p><strong>현재 로그인:</strong> {user.name} ({user.username})</p>
          <p><strong>권한:</strong> {user.role === "ADMIN" ? "관리자" : "부원"}</p>
        </div>
      </div>
      <div className="card space-y-3">
        <h3 className="font-semibold">새 계정 발급</h3>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>GitHub에서 <strong>Physics-PRIVATE</strong> 저장소를 열고 Codespaces 또는 Python 터미널을 실행합니다.</li>
          <li>아래 명령어에서 아이디와 이름을 바꿔 실행합니다.</li>
          <li>비밀번호를 터미널에서 입력한 뒤 `accounts.enc.json`을 커밋·푸시합니다.</li>
          <li>Actions의 계정 동기화와 Pages 배포가 끝나면 새 계정으로 로그인할 수 있습니다.</li>
        </ol>
        <pre className="overflow-x-auto rounded-lg bg-soft p-3 text-xs"><code>{example}</code></pre>
        <p className="text-xs text-muted">관리자 계정은 `--role ADMIN`, 일반 부원은 `--role MEMBER`를 사용합니다. 비밀번호는 12자 이상이어야 합니다. 기존 아이디로 다시 실행하면 계정 정보와 비밀번호가 갱신됩니다.</p>
      </div>
    </section>
  );
}
