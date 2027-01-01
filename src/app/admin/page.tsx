"use client";
import Link from "next/link";
import { useSession } from "@/components/Shell";
import { formatDateTime, useData } from "@/lib/api";
import type { Assignment, Submission } from "@shared/schema";
import BackupPanel from "@/components/BackupPanel";

const LINKS = [
  ["회원 관리", "계정 등록 및 관리", "/club/?tab=members"],
  ["공지 관리", "공지 작성 및 수정", "/announcements/"],
  ["일정 관리", "일정 등록 및 수정", "/schedules/"],
  ["과제 관리", "과제 생성 및 제출 확인", "/submissions/"],
  ["조 관리", "조 편성 및 변경", "/club/"],
  ["연구·프로젝트 관리", "연구 기록 · 프로젝트", "/research/"],
  ["대회 관리", "대회 및 참가자", "/competitions/"],
  ["자료 관리", "파일 업로드 및 분류", "/resources/"],
  ["아카이브 관리", "활동 기록", "/archive/"],
];

export default function Admin() {
  const { isAdmin, names } = useSession();
  if (!isAdmin) return <p className="card text-sm text-muted">관리자만 접근할 수 있습니다.</p>;
  return <AdminHome names={names} />;
}

function AdminHome({ names }: { names: Record<string, string> }) {
  const assignments = useData<(Assignment & { overview: (Submission & { memberId: string })[] })[]>("assignments", []).data;
  return (
    <div className="space-y-6">
      <BackupPanel />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {LINKS.map(([title, sub, href]) => (
          <Link key={title} href={href} className="card hover:border-accent">
            <p className="font-semibold">{title}</p><p className="text-xs text-muted">{sub}</p>
          </Link>
        ))}
      </div>
      <section className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">전체 제출 현황</h2>
        {!assignments.length ? <p className="text-sm text-muted">등록된 과제가 없습니다.</p> : (
          <table className="table">
            <thead><tr><th>과제</th><th>마감</th><th>제출</th><th>미제출자</th></tr></thead>
            <tbody>
              {assignments.map((a) => {
                const missing = a.overview.filter((r) => r.status === "미제출");
                return (
                  <tr key={a.id}>
                    <td><Link className="text-accent" href="/submissions/">{a.title}</Link></td>
                    <td className="whitespace-nowrap">{formatDateTime(a.dueAt)}</td>
                    <td>{a.overview.length - missing.length}/{a.overview.length}</td>
                    <td>{missing.map((r) => names[r.memberId]).join(", ") || "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
