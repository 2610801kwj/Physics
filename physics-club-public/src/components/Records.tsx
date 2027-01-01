"use client";
/** 공지·일정·연구·프로젝트·대회·자료·아카이브가 함께 쓰는 목록/상세/편집 화면. */
import { ArrowLeft, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { FormEvent, useState } from "react";
import { api, formatDateTime, useData } from "@/lib/api";
import { COLLECTIONS, CollectionDef, CollectionName, Field, Item, LogEntry, Team } from "@shared/schema";
import { useSession } from "./Shell";
import { FileList, LogEditor, MemberPicker, Modal, State, TeamsEditor, TeamsView, useAction } from "./ui";

export function sortItems(items: Item[], def: CollectionDef) {
  const dir = def.sortDir === "asc" ? 1 : -1;
  return [...items].sort((a, b) => dir * String(a[def.sortBy] ?? "").localeCompare(String(b[def.sortBy] ?? "")));
}

export default function Records({ name, filterField }: { name: CollectionName; filterField?: string }) {
  const def: CollectionDef = COLLECTIONS[name];
  const { isAdmin, names } = useSession();
  const { data, loading, error, reload } = useData<Item[]>(`records/${name}`, []);
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const selected = data.find((x) => x.id === params.get(name));
  const open = (id?: string) => router.push(id ? `${path}?${name}=${id}` : path);
  const options = def.fields.find((f) => f.name === filterField)?.options;
  const items = sortItems(data, def).filter((x) => !filter || x[filterField!] === filter);

  const meta = (x: Item) =>
    [x.date, x.time, x.location, x.startDate, x.category, x.kind, x.mode].filter(Boolean).join(" · ") ||
    formatDateTime(x.createdAt).split(" 오")[0];

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {selected ? (
          <button className="btn" onClick={() => open()}><ArrowLeft size={14} />목록</button>
        ) : (
          <>
            <h2 className="mr-2 text-lg font-semibold">{def.title}</h2>
            {options && ["", ...options].map((o) => (
              <button key={o} className={`btn ${filter === o ? "btn-primary" : ""}`} onClick={() => setFilter(o)}>{o || "전체"}</button>
            ))}
          </>
        )}
        {isAdmin && !selected && <button className="btn btn-primary ml-auto" onClick={() => setEditing("new")}><Plus size={14} />등록</button>}
      </div>

      {selected ? (
        <Detail name={name} item={selected} reload={reload} onEdit={() => setEditing(selected)} onDeleted={() => open()} />
      ) : (
        <>
          <State loading={loading} error={error} empty={!items.length} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((x) => (
              <button key={x.id} className="card cursor-pointer text-left hover:border-accent" onClick={() => open(x.id)}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{String(x.title)}</h3>
                  {!!x.status && <span className="badge">{String(x.status)}</span>}
                </div>
                <p className="mt-1 text-xs text-muted">{meta(x)}</p>
                <p className="mt-2 line-clamp-2 text-sm text-muted">{String(x.description || x.content || x.purpose || "")}</p>
                {Array.isArray(x.participants) && x.participants.length > 0 && (
                  <p className="mt-2 truncate text-xs">{(x.participants as string[]).map((id) => names[id]).filter(Boolean).join(", ")}</p>
                )}
              </button>
            ))}
          </div>
        </>
      )}

      {editing && (
        <ItemForm name={name} item={editing === "new" ? null : editing} onClose={() => setEditing(null)}
          onSaved={async (id) => { setEditing(null); await reload(); open(id); }} />
      )}
    </section>
  );
}

function Value({ field, value }: { field: Field; value: unknown }) {
  const { names } = useSession();
  if (field.type === "members") {
    const ids = value as string[] | undefined;
    return <p>{ids?.length ? ids.map((id) => names[id] ?? "(알 수 없음)").join(", ") : field.name === "target" ? "전체" : "-"}</p>;
  }
  if (field.type === "teams") return <TeamsView teams={(value as Team[]) ?? []} />;
  if (field.type === "log") {
    const log = (value as LogEntry[]) ?? [];
    return log.length ? (
      <ul className="space-y-1">
        {[...log].sort((a, b) => a.date.localeCompare(b.date)).map((e, i) => (
          <li key={i} className="flex gap-3"><span className="w-24 shrink-0 text-muted">{e.date || "-"}</span><span className="whitespace-pre-wrap">{e.text}</span></li>
        ))}
      </ul>
    ) : <p>-</p>;
  }
  return <p className="whitespace-pre-wrap break-words">{String(value || "-")}</p>;
}

function Detail({ name, item, reload, onEdit, onDeleted }: {
  name: CollectionName; item: Item; reload: () => Promise<void>; onEdit: () => void; onDeleted: () => void;
}) {
  const def: CollectionDef = COLLECTIONS[name];
  const { isAdmin, config } = useSession();
  const { busy, run } = useAction();
  const base = `records/${name}/${item.id}`;

  const upload = (slot: string, list: FileList | null) => {
    if (!list?.length) return;
    const form = new FormData();
    form.set("slot", slot);
    for (const f of list) form.append("files", f);
    return run(async () => { await api(`${base}/files`, "POST", form); await reload(); });
  };
  const remove = () => {
    if (!confirm(`"${item.title}" 기록을 삭제할까요?`)) return;
    return run(async () => { await api(base, "DELETE"); onDeleted(); await reload(); });
  };

  return (
    <article className="card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-xl font-semibold">{String(item.title)}</h2>
        {isAdmin && (
          <div className="flex gap-2">
            <button className="btn" onClick={onEdit}><Pencil size={14} />수정</button>
            <button className="btn btn-danger" disabled={busy} onClick={remove}><Trash2 size={14} />삭제</button>
          </div>
        )}
      </div>
      <p className="mb-5 text-xs text-muted">{item.createdByName} · 수정 {formatDateTime(item.updatedAt)}</p>
      <dl className="space-y-4 text-sm">
        {def.fields.filter((f) => f.name !== "title" && (f.name !== "target" || isAdmin)).map((f) => (
          <div key={f.name}>
            <dt className="mb-1 font-medium text-muted">{f.label}</dt>
            <dd><Value field={f} value={item[f.name]} /></dd>
          </div>
        ))}
        {def.fileSlots.map((slot) => (
          <div key={slot.name}>
            <dt className="mb-1 font-medium text-muted">{slot.label}</dt>
            <dd>
              <FileList files={item.files.filter((f) => f.slot === slot.name)} base={`${base}/files`}
                onRemove={isAdmin ? (f) => {
                  if (confirm(`${f.name} 파일을 삭제할까요?`)) void run(async () => { await api(`${base}/files/${f.id}`, "DELETE"); await reload(); });
                } : undefined} />
              {isAdmin && (
                <label className="btn mt-2">
                  <Upload size={14} />{busy ? "처리 중…" : `업로드 (파일당 ${config.maxFileMb}MB)`}
                  <input type="file" multiple hidden disabled={busy} onChange={(e) => { void upload(slot.name, e.target.files); e.target.value = ""; }} />
                </label>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function ItemForm({ name, item, onClose, onSaved }: {
  name: CollectionName; item: Item | null; onClose: () => void; onSaved: (id: string) => void;
}) {
  const def: CollectionDef = COLLECTIONS[name];
  const { busy, run } = useAction();
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(def.fields.map((f) => [f.name, item?.[f.name] ?? (["members", "teams", "log"].includes(f.type) ? [] : f.required && f.options ? f.options[0] : "")])));
  const set = (key: string, v: unknown) => setValues((prev) => ({ ...prev, [key]: v }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const saved = await api<Item>(`records/${name}${item ? `/${item.id}` : ""}`, item ? "PUT" : "POST", values);
      onSaved(saved.id);
    });
  };

  return (
    <Modal title={`${def.title} ${item ? "수정" : "등록"}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {def.fields.map((f) => (
          <div key={f.name}>
            <span className="label">{f.label}{f.required && " *"} {f.help && <small className="font-normal text-muted">({f.help})</small>}</span>
            {f.type === "members" ? <MemberPicker value={values[f.name] as string[]} onChange={(v) => set(f.name, v)} />
              : f.type === "teams" ? <TeamsEditor value={values[f.name] as Team[]} onChange={(v) => set(f.name, v)} />
              : f.type === "log" ? <LogEditor value={values[f.name] as LogEntry[]} onChange={(v) => set(f.name, v)} />
              : f.type === "textarea" ? <textarea className="input" rows={4} aria-label={f.label} required={f.required} value={String(values[f.name])} onChange={(e) => set(f.name, e.target.value)} />
              : f.type === "select" ? (
                <select className="input" aria-label={f.label} required={f.required} value={String(values[f.name])} onChange={(e) => set(f.name, e.target.value)}>
                  {!f.required && <option value="">선택 안 함</option>}
                  {f.options!.map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : <input className="input" aria-label={f.label} type={f.type === "datetime" ? "datetime-local" : f.type} required={f.required} value={String(values[f.name])} onChange={(e) => set(f.name, e.target.value)} />}
          </div>
        ))}
        {!item && def.fileSlots.length > 0 && <p className="text-xs text-muted">파일은 저장한 뒤 상세 화면에서 올릴 수 있습니다.</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>취소</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
        </div>
      </form>
    </Modal>
  );
}
