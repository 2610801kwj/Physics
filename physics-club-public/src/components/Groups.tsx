"use client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { FormEvent, useState } from "react";
import { api, formatDateTime, useData } from "@/lib/api";
import type { GroupSet, GroupVersion, Team } from "@shared/schema";
import { useSession } from "./Shell";
import { Modal, State, TeamsEditor, TeamsView, useAction } from "./ui";

const period = (v: GroupVersion) => (v.startDate || v.endDate ? `${v.startDate} ~ ${v.endDate}` : "기간 미정");

export default function Groups() {
  const { isAdmin, user } = useSession();
  const { data, loading, error, reload } = useData<GroupSet[]>("groups", []);
  const [editing, setEditing] = useState<GroupSet | "new" | null>(null);
  const { run } = useAction();
  const sorted = [...data].sort((a, b) => b.savedAt.localeCompare(a.savedAt));

  return (
    <section className="space-y-4">
      <div className="flex items-center">
        <h2 className="text-lg font-semibold">{isAdmin ? "활동별 조 편성" : "내 조"}</h2>
        {isAdmin && <button className="btn btn-primary ml-auto" onClick={() => setEditing("new")}><Plus size={14} />조 편성</button>}
      </div>
      <State loading={loading} error={error} empty={!sorted.length} />
      {sorted.map((s) => (
        <article key={s.id} className="card">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{s.activity}</h3>
            <span className="badge">{period(s)}</span>
            {isAdmin && (
              <span className="ml-auto flex gap-2">
                <button className="btn" onClick={() => setEditing(s)}><Pencil size={14} />변경</button>
                <button className="btn btn-danger" onClick={() => {
                  if (confirm(`"${s.activity}" 조 편성과 이력을 모두 삭제할까요?`)) void run(async () => { await api(`groups/${s.id}`, "DELETE"); await reload(); });
                }}><Trash2 size={14} />삭제</button>
              </span>
            )}
          </div>
          {isAdmin || s.groups.some((g) => g.memberIds.includes(user.id))
            ? <TeamsView teams={s.groups} />
            : <p className="text-sm text-muted">현재 편성된 조가 없습니다.</p>}
          {s.history.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-muted">이전 편성 {s.history.length}건</summary>
              {s.history.map((v) => (
                <div key={v.savedAt} className="mt-3">
                  <p className="mb-2 text-xs text-muted">{period(v)} · 저장 {formatDateTime(v.savedAt)}</p>
                  <TeamsView teams={v.groups} />
                </div>
              ))}
            </details>
          )}
        </article>
      ))}
      {editing && <GroupForm set={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void reload(); }} />}
    </section>
  );
}

function GroupForm({ set, onClose, onSaved }: { set: GroupSet | null; onClose: () => void; onSaved: () => void }) {
  const [activity, setActivity] = useState(set?.activity ?? "");
  const [startDate, setStart] = useState(set?.startDate ?? "");
  const [endDate, setEnd] = useState(set?.endDate ?? "");
  const [groups, setGroups] = useState<Team[]>(set?.groups ?? []);
  const { busy, run } = useAction();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await api(`groups${set ? `/${set.id}` : ""}`, set ? "PUT" : "POST", { activity, startDate, endDate, groups });
      onSaved();
    });
  };
  return (
    <Modal title={set ? "조 편성 변경" : "조 편성 등록"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <input className="input" placeholder="활동명 (예: 실험 A)" value={activity} onChange={(e) => setActivity(e.target.value)} required />
        <div className="grid grid-cols-2 gap-2">
          <input type="date" className="input" aria-label="시작일" value={startDate} onChange={(e) => setStart(e.target.value)} />
          <input type="date" className="input" aria-label="종료일" value={endDate} onChange={(e) => setEnd(e.target.value)} />
        </div>
        <TeamsEditor value={groups} onChange={setGroups} />
        {set && <p className="text-xs text-muted">저장하면 기존 편성은 이력으로 보존됩니다.</p>}
        <div className="flex justify-end"><button className="btn btn-primary" disabled={busy}>저장</button></div>
      </form>
    </Modal>
  );
}
