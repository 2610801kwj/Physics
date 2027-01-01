"use client";
import { Download, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { download, getLocalFileUrl } from "@/lib/api";
import type { FileRef, LogEntry, Team } from "@shared/schema";
import { useSession } from "./Shell";

/** 실행 중 표시와 오류 알림을 공통 처리합니다. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      return true;
    } catch (e) {
      alert((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-auto bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="card my-6 w-full max-w-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" className="btn" onClick={onClose} aria-label="닫기"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const State = ({ loading, error, empty }: { loading: boolean; error: string; empty: boolean }) =>
  error ? <p className="card text-sm text-danger">{error}</p>
    : loading ? <p className="p-4 text-sm text-muted">불러오는 중…</p>
      : empty ? <p className="card text-sm text-muted">아직 등록된 내용이 없습니다.</p>
        : null;

export function FileList({ files, base, onRemove }: { files: FileRef[]; base: string; onRemove?: (f: FileRef) => void }) {
  const { run } = useAction();
  if (!files.length) return <p className="text-sm text-muted">파일 없음</p>;
  return (
    <ul className="space-y-1">
      {files.map((f) => {
        const image = /\.(png|jpe?g|gif|webp|avif)$/i.test(f.name);
        const preview = image ? getLocalFileUrl(f.id) : "";
        return <li key={f.id} className="flex flex-wrap items-center gap-2 text-sm">
          {preview && <a href={preview} target="_blank" rel="noreferrer" className="block"><img src={preview} alt={f.name} loading="lazy" className="h-16 w-20 rounded-md border border-line object-cover" /></a>}
          <button className="flex min-w-0 cursor-pointer items-center gap-1.5 text-accent hover:underline"
            onClick={() => run(() => download(`${base}/${f.id}`, f.name))}>
            <Download size={14} className="shrink-0" /><span className="truncate">{f.name}</span>
          </button>
          <span className="shrink-0 text-xs text-muted">{(f.size / 1024).toFixed(0)}KB</span>
          {onRemove && <button className="cursor-pointer text-danger" aria-label={`${f.name} 삭제`} onClick={() => onRemove(f)}><Trash2 size={14} /></button>}
        </li>;
      })}
    </ul>
  );
}

export function MemberPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { members } = useSession();
  const [query, setQuery] = useState("");
  const list = members.filter((m) => (m.active || value.includes(m.id)) && m.name.includes(query));
  return (
    <div className="rounded-lg border border-line p-2">
      <input className="input mb-2" placeholder={`이름 검색 (${value.length}명 선택)`} value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="grid max-h-40 grid-cols-2 gap-1 overflow-auto sm:grid-cols-3">
        {list.map((m) => (
          <label key={m.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={value.includes(m.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, m.id] : value.filter((x) => x !== m.id))} />
            {m.name}
          </label>
        ))}
      </div>
    </div>
  );
}

export function TeamsEditor({ value, onChange }: { value: Team[]; onChange: (v: Team[]) => void }) {
  const { names } = useSession();
  const update = (i: number, patch: Partial<Team>) => onChange(value.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  return (
    <div className="space-y-3">
      {value.map((t, i) => (
        <div key={t.id} className="rounded-lg border border-line p-3">
          <div className="mb-2 flex gap-2">
            <input className="input" value={t.name} placeholder="조 이름" required onChange={(e) => update(i, { name: e.target.value })} />
            <button type="button" className="btn btn-danger" aria-label="조 삭제" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
          </div>
          <MemberPicker value={t.memberIds}
            onChange={(memberIds) => update(i, { memberIds, leaderId: memberIds.includes(t.leaderId) ? t.leaderId : "" })} />
          <select className="input mt-2" value={t.leaderId} onChange={(e) => update(i, { leaderId: e.target.value })} aria-label="조장">
            <option value="">조장 선택</option>
            {t.memberIds.map((id) => <option key={id} value={id}>{names[id]}</option>)}
          </select>
        </div>
      ))}
      <button type="button" className="btn" onClick={() => onChange([...value, { id: crypto.randomUUID(), name: `${value.length + 1}조`, leaderId: "", memberIds: [] }])}>
        <Plus size={14} />조 추가
      </button>
    </div>
  );
}

export function TeamsView({ teams }: { teams: Team[] }) {
  const { names, user } = useSession();
  if (!teams.length) return <p className="text-sm text-muted">편성 없음</p>;
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {teams.map((t) => (
        <div key={t.id} className={`rounded-lg border p-3 ${t.memberIds.includes(user.id) ? "border-accent" : "border-line"}`}>
          <p className="mb-1 text-sm font-semibold">{t.name}</p>
          <ul className="text-sm">
            {t.memberIds.map((id) => (
              <li key={id}>{names[id] ?? "(알 수 없음)"} {id === t.leaderId && <span className="badge">조장</span>}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function LogEditor({ value, onChange }: { value: LogEntry[]; onChange: (v: LogEntry[]) => void }) {
  const update = (i: number, patch: Partial<LogEntry>) => onChange(value.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  return (
    <div className="space-y-2">
      {value.map((e, i) => (
        <div key={i} className="flex flex-col gap-2 sm:flex-row">
          <input type="date" className="input sm:w-40" value={e.date} onChange={(ev) => update(i, { date: ev.target.value })} />
          <textarea className="input" rows={2} value={e.text} onChange={(ev) => update(i, { text: ev.target.value })} />
          <button type="button" className="btn btn-danger" aria-label="삭제" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
        </div>
      ))}
      <button type="button" className="btn" onClick={() => onChange([...value, { date: "", text: "" }])}><Plus size={14} />항목 추가</button>
    </div>
  );
}
