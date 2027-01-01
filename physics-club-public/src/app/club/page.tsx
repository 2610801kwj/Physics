"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Groups from "@/components/Groups";
import Members from "@/components/Members";
import { useSession } from "@/components/Shell";

function Club() {
  const { isAdmin } = useSession();
  const [tab, setTab] = useState(useSearchParams().get("tab") === "members" ? "members" : "groups");
  return (
    <div>
      {isAdmin && (
        <div className="mb-4 flex gap-2">
          <button className={`btn ${tab === "groups" ? "btn-primary" : ""}`} onClick={() => setTab("groups")}>조 편성</button>
          <button className={`btn ${tab === "members" ? "btn-primary" : ""}`} onClick={() => setTab("members")}>부원 관리</button>
        </div>
      )}
      {tab === "members" && isAdmin ? <Members /> : <Groups />}
    </div>
  );
}

export default function Page() {
  return <Suspense><Club /></Suspense>;
}
