"use client";
import { Download, KeyRound, Pencil, Plus, Upload } from "lucide-react";
import { FormEvent, useState } from "react";
import { readSheet } from "read-excel-file/browser";
import { api, saveBlob, useData } from "@/lib/api";
import type { Member } from "@shared/schema";
import { useSession } from "./Shell";
import { Modal, State, useAction } from "./ui";

const COLUMNS: [keyof Member, string][] = [
  ["username", "아이디"], ["name", "이름"], ["generation", "기수"], ["grade", "학년"], ["classNo", "반"], ["number", "번호"],
  ["contact", "연락처"], ["position", "직책"], ["role", "권한"], ["history", "활동 이력"], ["memo", "기타"],
];
interface Credential { name: string; username: string; password: string }

export default function Members() {
  const { config, user, refreshDirectory } = useSession();
  const { data, loading, error, reload } = useData<Member[]>("members", []);
  const [editing, setEditing] = useState<Member | "new" | null>(null);
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const { busy, run } = useAction();
  const list = data.filter((m) => m.generation === config.generation)
    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, "ko"));
  const refresh = async () => { await reload(); await refreshDirectory(); };

  const importExcel = (file: File) => run(async () => {
    const [header, ...rows] = await readSheet(file);
    const keys = header.map((h) => COLUMNS.find(([, label]) => label === String(h).trim())?.[0]);
    if (!keys.includes("name")) throw new Error("첫 행에 '이름' 열이 필요합니다. 양식을 내려받아 사용하세요.");
    const members = rows.filter((r) => r.some((c) => c !== null)).map((r) => {
      const m: Record<string, unknown> = { generation: config.generation };
      keys.forEach((k, i) => { if (k && r[i] !== null && r[i] !== undefined) m[k] = String(r[i]).trim(); });
      if (m.role === "관리자") m.role = "ADMIN";
      return m;
    });
    if (!confirm(`${members.length}명을 등록할까요?`)) return;
    setCredentials(await api<Credential[]>("members", "POST", { members }));
    await refresh();
  });

  const saveCredentials = () => {
    // 수식으로 해석될 수 있는 값은 앞에 ' 를 붙입니다.
    const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
    const csv = ["이름,아이디,임시 비밀번호", ...credentials.map((c) => [c.name, c.username, c.password].map(cell).join(","))].join("\r\n");
    saveBlob(new Blob(["\ufeff" + csv], { type: "text/csv" }), "임시비밀번호.csv");
  };

  return (
    <section>
      <div className="mb-3 flex flex-wrap gap-2">
        <h2 className="mr-auto text-lg font-semibold">{config.generation}기 부원 {list.filter((m) => m.active).length}명</h2>
        <a className="btn" href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/members_template.xlsx`} download><Download size={14} />엑셀 양식</a>
        <label className="btn">
          <Upload size={14} />{busy ? "처리 중…" : "엑셀 일괄 등록"}
          <input type="file" accept=".xlsx" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void importExcel(f); e.target.value = ""; }} />
        </label>
        <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={14} />부원 추가</button>
      </div>
      <State loading={loading} error={error} empty={!list.length} />
      {list.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>이름</th><th>아이디</th><th>학년/반/번호</th><th>연락처</th><th>직책</th><th>상태</th><th /></tr></thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id} className={m.active ? "" : "text-muted"}>
                  <td className="whitespace-nowrap">{m.name} {m.role === "ADMIN" && <span className="badge">관리자</span>}</td>
                  <td>{m.username}</td>
                  <td className="whitespace-nowrap">{[m.grade, m.classNo, m.number].map((v) => v || "-").join(" / ")}</td>
                  <td>{m.contact}</td>
                  <td>{m.position}</td>
                  <td className="whitespace-nowrap">{m.active ? (m.mustChangePassword ? "첫 로그인 전" : "활성") : "비활성"}</td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button className="btn" aria-label="수정" onClick={() => setEditing(m)}><Pencil size={14} /></button>
                      {m.id !== user.id && (
                        <button className="btn" aria-label="비밀번호 재설정" title="비밀번호 재설정" onClick={() => {
                          if (confirm(`${m.name} 님의 비밀번호를 재설정할까요?`)) void run(async () => { setCredentials(await api(`members/${m.id}/reset`, "POST")); await refresh(); });
                        }}><KeyRound size={14} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <MemberForm member={editing === "new" ? null : editing} onClose={() => setEditing(null)}
          onSaved={async (created) => { setEditing(null); if (created) setCredentials(created); await refresh(); }} />
      )}
      {credentials.length > 0 && (
        <Modal title="임시 비밀번호" onClose={() => { if (confirm("닫으면 다시 볼 수 없습니다. 저장했나요?")) setCredentials([]); }}>
          <table className="table mb-3">
            <thead><tr><th>이름</th><th>아이디</th><th>임시 비밀번호</th></tr></thead>
            <tbody>{credentials.map((c) => <tr key={c.username}><td>{c.name}</td><td>{c.username}</td><td><code>{c.password}</code></td></tr>)}</tbody>
          </table>
          <button className="btn btn-primary" onClick={saveCredentials}><Download size={14} />CSV 저장</button>
          <p className="mt-2 text-xs text-muted">본인에게만 전달하고, 전달 후 파일은 삭제하세요.</p>
        </Modal>
      )}
    </section>
  );
}

function MemberForm({ member, onClose, onSaved }: { member: Member | null; onClose: () => void; onSaved: (c?: Credential[]) => void }) {
  const { config } = useSession();
  const { busy, run } = useAction();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const values: Record<string, unknown> = Object.fromEntries(new FormData(e.currentTarget));
    values.active = values.active !== "false";
    void run(async () => {
      if (member) { await api(`members/${member.id}`, "PUT", values); onSaved(); }
      else onSaved(await api<Credential[]>("members", "POST", values));
    });
  };
  return (
    <Modal title={member ? "부원 정보 수정" : "부원 추가"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        {COLUMNS.map(([key, label]) => (
          <label key={key} className={key === "history" || key === "memo" ? "sm:col-span-2" : ""}>
            <span className="label">{label}</span>
            {key === "role" ? (
              <select className="input" name={key} defaultValue={member?.role ?? "MEMBER"}><option value="MEMBER">부원</option><option value="ADMIN">관리자</option></select>
            ) : key === "history" || key === "memo" ? (
              <textarea className="input" name={key} rows={3} defaultValue={member?.[key] ?? ""} />
            ) : (
              <input className="input" name={key} required={key === "name"} defaultValue={String(member?.[key] ?? (key === "generation" ? config.generation : ""))}
                placeholder={key === "username" ? "비우면 기수+학년+반+번호" : ""} />
            )}
          </label>
        ))}
        {member && (
          <label><span className="label">계정 상태</span>
            <select className="input" name="active" defaultValue={String(member.active)}><option value="true">활성</option><option value="false">비활성</option></select>
          </label>
        )}
        <div className="flex justify-end sm:col-span-2"><button className="btn btn-primary" disabled={busy}>저장</button></div>
      </form>
    </Modal>
  );
}
