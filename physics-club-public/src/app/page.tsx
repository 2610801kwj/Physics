"use client";
import Link from "next/link";
import { useSession } from "@/components/Shell";
import { formatDateTime, today, useData } from "@/lib/api";
import type { Assignment, Item, Submission } from "@shared/schema";

type Row = Assignment & { mine: Submission | null; overview?: (Submission & { memberId: string })[] };

function Box({ title, href, empty, children }: { title: string; href: string; empty: boolean; children: React.ReactNode }) {
  return (
    <section className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        <Link href={href} className="text-xs text-accent">전체 보기</Link>
      </div>
      {empty ? <p className="text-sm text-muted">표시할 항목이 없습니다.</p> : <ul className="divide-y divide-line text-sm">{children}</ul>}
    </section>
  );
}
const Line = ({ href, title, sub }: { href: string; title: unknown; sub: string }) => (
  <li>
    <Link href={href} className="flex justify-between gap-3 py-2 hover:text-accent">
      <span className="truncate">{String(title)}</span><span className="shrink-0 text-xs text-muted">{sub}</span>
    </Link>
  </li>
);
const recent = (list: Item[]) => [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

export default function Dashboard() {
  const { user, isAdmin, members } = useSession();
  const notices = useData<Item[]>("records/announcements", []).data;
  const schedules = useData<Item[]>("records/schedules", []).data;
  const research = useData<Item[]>("records/research", []).data;
  const projects = useData<Item[]>("records/projects", []).data;
  const resources = useData<Item[]>("records/resources", []).data;
  const assignments = useData<Row[]>("assignments", []).data;

  const upcoming = schedules.filter((s) => String(s.date) >= today()).sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(0, 5);
  const ongoing = [
    ...projects.filter((p) => p.status === "진행").map((x) => ({ x, href: `/research/?projects=${x.id}`, kind: "프로젝트" })),
    ...research.filter((r) => !r.endDate || String(r.endDate) >= today()).map((x) => ({ x, href: `/research/?research=${x.id}`, kind: "연구" })),
  ].slice(0, 6);
  const todo = assignments.filter((a) => a.mine && (a.mine.status === "수정 요청" ||
    (a.mine.status === "미제출" && Date.parse(a.dueAt) >= Date.now())));
  const rows = assignments.flatMap((a) => a.overview ?? []);
  const stats = [
    ["활동 부원", members.filter((m) => m.active).length],
    ["확인 대기", rows.filter((r) => r.status === "제출 완료").length],
    ["수정 요청", rows.filter((r) => r.status === "수정 요청").length],
    ["미제출", rows.filter((r) => r.status === "미제출").length],
  ] as const;

  return (
    <div className="space-y-4">
      <p className="text-muted">안녕하세요, <b className="text-ink">{user.name}</b> 님.</p>
      {isAdmin && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map(([label, n]) => (
            <Link key={label} href="/admin/" className="card"><p className="text-xs text-muted">{label}</p><p className="text-2xl font-semibold text-accent">{n}</p></Link>
          ))}
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Box title="최근 공지사항" href="/announcements/" empty={!notices.length}>
          {recent(notices).map((n) => <Line key={n.id} href={`/announcements/?announcements=${n.id}`} title={n.title} sub={n.createdAt.slice(0, 10)} />)}
        </Box>
        <Box title="다가오는 일정 및 행사" href="/schedules/" empty={!upcoming.length}>
          {upcoming.map((s) => <Line key={s.id} href={`/schedules/?schedules=${s.id}`} title={s.title} sub={`${s.date} ${s.time ?? ""}`} />)}
        </Box>
        <Box title="내가 제출해야 할 과제" href="/submissions/" empty={!todo.length}>
          {todo.map((a) => <Line key={a.id} href="/submissions/" title={a.title} sub={a.mine!.status === "수정 요청" ? "수정 요청" : `마감 ${formatDateTime(a.dueAt)}`} />)}
        </Box>
        <Box title="진행 중인 연구·프로젝트" href="/research/" empty={!ongoing.length}>
          {ongoing.map(({ x, href, kind }) => <Line key={x.id} href={href} title={x.title} sub={kind} />)}
        </Box>
        <Box title="최근 업로드된 자료" href="/resources/" empty={!resources.length}>
          {recent(resources).map((r) => <Line key={r.id} href={`/resources/?resources=${r.id}`} title={r.title} sub={r.createdAt.slice(0, 10)} />)}
        </Box>
      </div>
    </div>
  );
}
