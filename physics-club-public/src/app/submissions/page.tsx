"use client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { FormEvent, useState } from "react";
import { useSession } from "@/components/Shell";
import { FileList, MemberPicker, Modal, State, useAction } from "@/components/ui";
import { api, formatDateTime, useData } from "@/lib/api";
import type { Assignment, GroupSet, Submission } from "@shared/schema";

type Row = Assignment & { mine: Submission | null; overview?: (Submission & { memberId: string })[] };

export default function Submissions() {
  const { isAdmin } = useSession();
  const { data, loading, error, reload } = useData<Row[]>("assignments", []);
  const [editing, setEditing] = useState<Assignment | "new" | null>(null);
  const { run } = useAction();

  return (
    <div className="space-y-4">
      {isAdmin && <div className="flex justify-end"><button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={14} />과제 생성</button></div>}
      <State loading={loading} error={error} empty={!data.length} />
      {data.map((a) => (
        <article key={a.id} className="card space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">{a.title}</h2>
            {a.mine && <span className="badge">{a.mine.status}</span>}
            {isAdmin && (
              <span className="ml-auto flex gap-2">
                <button className="btn" onClick={() => setEditing(a)}><Pencil size={14} />수정</button>
                <button className="btn btn-danger" onClick={() => {
                  if (confirm(`"${a.title}" 과제를 삭제할까요?`)) void run(async () => { await api(`assignments/${a.id}`, "DELETE"); await reload(); });
                }}><Trash2 size={14} />삭제</button>
              </span>
            )}
          </div>
          <p className="whitespace-pre-wrap text-sm">{a.description}</p>
          <p className="text-xs text-muted">
            {formatDateTime(a.startAt)} ~ {formatDateTime(a.dueAt)} · 파일 {a.maxFiles}개 · {a.extensions.length ? a.extensions.join(", ") : "기본 허용 형식"} · 수정 제출 {a.allowResubmit ? "가능" : "불가"}
          </p>
          {a.mine && <MySubmission a={a} mine={a.mine} reload={reload} />}
          {a.overview && <Overview a={a} rows={a.overview} reload={reload} />}
        </article>
      ))}
      {editing && <AssignmentForm a={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void reload(); }} />}
    </div>
  );
}

function MySubmission({ a, mine, reload }: { a: Assignment; mine: Submission; reload: () => Promise<void> }) {
  const { user, config } = useSession();
  const { busy, run } = useAction();
  const now = Date.now();
  const can = now >= Date.parse(a.startAt) &&
    (mine.status === "수정 요청" ||
      (now <= Date.parse(a.dueAt) && (mine.status === "미제출" || (mine.status === "제출 완료" && a.allowResubmit))));
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void run(async () => {
      await api(`assignments/${a.id}/submit`, "POST", new FormData(form));
      form.reset();
      await reload();
    });
  };
  return (
    <div className="rounded-lg bg-soft p-3">
      <p className="mb-1 text-sm font-medium">내 제출물 {mine.submittedAt && <small className="text-muted">({formatDateTime(mine.submittedAt)})</small>}</p>
      {mine.feedback && <p className="mb-2 text-sm text-danger">관리자 의견: {mine.feedback}</p>}
      <FileList files={mine.files} base={`assignments/${a.id}/submissions/${user.id}/files`} />
      {can && (
        <form onSubmit={submit} className="mt-3 space-y-2">
          <input type="file" name="files" className="input" required multiple={a.maxFiles > 1}
            accept={(a.extensions.length ? a.extensions : config.extensions).map((e) => `.${e}`).join(",")} />
          <input name="note" className="input" placeholder="메모 (선택)" />
          <button className="btn btn-primary" disabled={busy}>{busy ? "업로드 중…" : mine.status === "미제출" ? "제출" : "다시 제출"}</button>
          <span className="ml-2 text-xs text-muted">파일당 {config.maxFileMb}MB</span>
        </form>
      )}
    </div>
  );
}

function Overview({ a, rows, reload }: { a: Assignment; rows: (Submission & { memberId: string })[]; reload: () => Promise<void> }) {
  const { names } = useSession();
  const { run } = useAction();
  const done = rows.filter((r) => r.status !== "미제출").length;
  const review = (memberId: string, status: string) => {
    const feedback = status === "수정 요청" ? prompt("수정 요청 사유를 적어 주세요.") : "";
    if (feedback === null) return;
    void run(async () => { await api(`assignments/${a.id}/submissions/${memberId}`, "PUT", { status, feedback }); await reload(); });
  };
  return (
    <details>
      <summary className="cursor-pointer text-sm font-medium">전체 제출 현황 {done}/{rows.length}</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="table">
          <thead><tr><th>부원</th><th>상태</th><th>파일</th><th>메모 · 이력</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.memberId}>
                <td className="whitespace-nowrap">{names[r.memberId]}</td>
                <td>
                  {r.status === "미제출" ? <span className="badge">미제출</span> : (
                    <select className="input w-28" value={r.status} onChange={(e) => review(r.memberId, e.target.value)} aria-label="제출 상태">
                      <option>제출 완료</option><option>확인 완료</option><option>수정 요청</option>
                    </select>
                  )}
                </td>
                <td><FileList files={r.files} base={`assignments/${a.id}/submissions/${r.memberId}/files`} /></td>
                <td>
                  {r.note && <p>{r.note}</p>}
                  {r.history.length > 0 && (
                    <details>
                      <summary className="cursor-pointer text-muted">이력 {r.history.length}건</summary>
                      {r.history.map((h, i) => (
                        <div key={i} className="mt-2 text-xs">
                          <p>{formatDateTime(h.at)} · {h.by} · {h.action}</p>
                          {h.files.length > 0 && <FileList files={h.files} base={`assignments/${a.id}/submissions/${r.memberId}/files`} />}
                        </div>
                      ))}
                    </details>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

const toLocalInput = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

function AssignmentForm({ a, onClose, onSaved }: { a: Assignment | null; onClose: () => void; onSaved: () => void }) {
  const groupSets = useData<GroupSet[]>("groups", []).data;
  const [targetType, setTargetType] = useState(a?.targetType ?? "all");
  const [groupSetId, setGroupSetId] = useState(a?.groupSetId ?? "");
  const [groupIds, setGroupIds] = useState(a?.groupIds ?? []);
  const [memberIds, setMemberIds] = useState(a?.memberIds ?? []);
  const { busy, run } = useAction();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    void run(async () => {
      await api(`assignments${a ? `/${a.id}` : ""}`, a ? "PUT" : "POST", {
        ...v, targetType, groupSetId, groupIds, memberIds,
        startAt: new Date(v.startAt).toISOString(), dueAt: new Date(v.dueAt).toISOString(),
        extensions: v.extensions.split(/[\s,]+/).filter(Boolean), allowResubmit: v.allowResubmit === "on",
      });
      onSaved();
    });
  };

  return (
    <Modal title={a ? "과제 수정" : "과제 생성"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <label className="block"><span className="label">과제명 *</span><input className="input" name="title" defaultValue={a?.title} required /></label>
        <label className="block"><span className="label">설명</span><textarea className="input" name="description" rows={3} defaultValue={a?.description} /></label>
        <label className="block"><span className="label">제출 대상</span>
          <select className="input" value={targetType} onChange={(e) => setTargetType(e.target.value as Assignment["targetType"])}>
            <option value="all">전체 부원</option><option value="groups">특정 조</option><option value="members">특정 부원</option>
          </select>
        </label>
        {targetType === "members" && <MemberPicker value={memberIds} onChange={setMemberIds} />}
        {targetType === "groups" && (
          <div className="rounded-lg border border-line p-3">
            <select className="input mb-2" value={groupSetId} onChange={(e) => { setGroupSetId(e.target.value); setGroupIds([]); }} required aria-label="활동">
              <option value="">활동 선택</option>
              {groupSets.map((s) => <option key={s.id} value={s.id}>{s.activity}</option>)}
            </select>
            {groupSets.find((s) => s.id === groupSetId)?.groups.map((g) => (
              <label key={g.id} className="mr-4 inline-flex items-center gap-1.5 text-sm">
                <input type="checkbox" checked={groupIds.includes(g.id)} onChange={(e) => setGroupIds(e.target.checked ? [...groupIds, g.id] : groupIds.filter((x) => x !== g.id))} />
                {g.name}
              </label>
            ))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="label">시작일 *</span><input type="datetime-local" className="input" name="startAt" defaultValue={toLocalInput(a?.startAt ?? new Date().toISOString())} required /></label>
          <label><span className="label">마감일 *</span><input type="datetime-local" className="input" name="dueAt" defaultValue={toLocalInput(a?.dueAt)} required /></label>
          <label><span className="label">허용 확장자</span><input className="input" name="extensions" placeholder="예: pdf, hwp (비우면 기본)" defaultValue={a?.extensions.join(", ")} /></label>
          <label><span className="label">파일 개수 (1~5)</span><input type="number" min={1} max={5} className="input" name="maxFiles" defaultValue={a?.maxFiles ?? 1} /></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="allowResubmit" defaultChecked={a?.allowResubmit ?? true} />마감 전 수정 제출 허용</label>
        <div className="flex justify-end"><button className="btn btn-primary" disabled={busy}>저장</button></div>
      </form>
    </Modal>
  );
}
