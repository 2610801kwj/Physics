"use client";
import {
  Archive, Bell, BookOpen, FlaskConical, LayoutDashboard, LogOut, Menu, Moon, PanelLeftClose, PanelLeftOpen,
  Send, Settings, Sun, Trophy, Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { api, formatDateTime, getGen, getToken, setGen, setToken } from "@/lib/api";
import type { User } from "@shared/schema";
import { Login, PasswordForm } from "./Login";

export interface Config {
  generation: number;
  currentGeneration: number;
  generations: number[];
  maxFileMb: number;
  extensions: string[];
}
interface Session {
  user: User;
  isAdmin: boolean;
  config: Config;
  names: Record<string, string>;
  members: { id: string; name: string; active: boolean }[];
  refreshDirectory: () => Promise<void>;
}
const SessionContext = createContext<Session | null>(null);
export const useSession = () => useContext(SessionContext)!;

const MENU = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/club/", label: "Club Management", icon: Users },
  { href: "/research/", label: "Research & Projects", icon: FlaskConical },
  { href: "/competitions/", label: "Competitions", icon: Trophy },
  { href: "/resources/", label: "Resources", icon: BookOpen },
  { href: "/archive/", label: "Archive", icon: Archive },
  { href: "/submissions/", label: "Submissions", icon: Send },
];
const TITLES: Record<string, string> = { "/announcements/": "공지사항", "/schedules/": "일정", "/admin/": "Admin Dashboard" };

interface NoticeView { id: string; title: string; link: string; createdAt: string; unread: boolean }

const applyTheme = (theme: string) => {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try { localStorage.setItem("pc.theme", theme); } catch {}
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState<Config | null>(null);
  const [members, setMembers] = useState<Session["members"]>([]);
  const [error, setError] = useState("");
  const setup = useSearchParams().has("setup");

  useEffect(() => {
    try { applyTheme(localStorage.getItem("pc.theme") || "light"); } catch {}
    if (!getToken()) return setReady(true);
    api<User>("me").then(setUser).catch((e) => setError(e.message)).finally(() => setReady(true));
  }, []);

  const loadDirectory = async () => setMembers(await api<Session["members"]>("directory"));

  useEffect(() => {
    if (!user || user.mustChangePassword) return;
    Promise.all([
      api<Config>("config").then(setConfig),
      loadDirectory(),
      api<{ theme: string }>("prefs").then((p) => applyTheme(p.theme)),
    ]).catch((e) => setError(e.message));
  }, [user]);

  if (!ready) return null;
  const signedIn = (token: string, next: User) => {
    setToken(token);
    setGen(null);
    setError("");
    setUser(next);
  };
  if (!user) return <Login onSignedIn={signedIn} setup={setup} />;
  if (user.mustChangePassword)
    return (
      <main className="mx-auto max-w-sm p-6 pt-20">
        <h1 className="mb-2 text-xl font-semibold">비밀번호 변경</h1>
        <p className="mb-5 text-sm text-muted">처음 로그인했습니다. 임시 비밀번호를 새 비밀번호로 바꿔 주세요.</p>
        <PasswordForm onDone={signedIn} />
      </main>
    );
  if (error) return <p className="p-10 text-center text-danger">{error}</p>;
  if (!config) return <p className="p-10 text-center text-muted">불러오는 중…</p>;

  const session: Session = {
    user, config, members,
    isAdmin: user.role === "ADMIN",
    names: Object.fromEntries(members.map((m) => [m.id, m.name])),
    refreshDirectory: loadDirectory,
  };
  return (
    <SessionContext.Provider value={session}>
      <Frame onSignedIn={signedIn}>{children}</Frame>
    </SessionContext.Provider>
  );
}

function Frame({ children, onSignedIn }: { children: React.ReactNode; onSignedIn: (t: string, u: User) => void }) {
  const { user, isAdmin, config } = useSession();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [panel, setPanel] = useState<"" | "notice" | "account">("");
  const [notices, setNotices] = useState<NoticeView[]>([]);

  useEffect(() => {
    setOpen(false);
    setPanel("");
    api<NoticeView[]>("notifications").then(setNotices).catch(() => {});
  }, [path]);

  // 태블릿 폭에서는 사이드바를 기본으로 접습니다.
  useEffect(() => setCollapsed(window.innerWidth < 1100), []);

  const unread = notices.filter((n) => n.unread).length;
  const title = MENU.find((m) => m.href === path)?.label ?? TITLES[path] ?? "";

  const toggleTheme = () => {
    const theme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    applyTheme(theme);
    api("prefs", "PUT", { theme }).catch(() => {});
  };
  const openNotices = () => {
    setPanel(panel === "notice" ? "" : "notice");
    if (unread) api("notifications", "POST").catch(() => {});
    if (panel === "notice") setNotices(notices.map((n) => ({ ...n, unread: false })));
  };
  const logout = async () => {
    await api("logout", "POST").catch(() => {});
    setToken(null);
    setGen(null);
    location.reload();
  };
  const item = (href: string, label: string, Icon: typeof Users) => (
    <Link key={href} href={href} title={label}
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${path === href ? "bg-accent text-accent-ink" : "hover:bg-bg"}`}>
      <Icon size={18} className="shrink-0" />
      <span className={collapsed ? "md:hidden" : ""}>{label}</span>
    </Link>
  );

  return (
    <div className="min-h-screen">
      {open && <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-line bg-soft p-3 transition-transform md:translate-x-0 ${open ? "" : "-translate-x-full"} ${collapsed ? "md:w-16" : "md:w-60"}`}>
        <Link href="/" className="px-3 py-3 font-semibold tracking-tight">
          <span className={collapsed ? "md:hidden" : ""}>64th Physics Club</span>
          <span className={collapsed ? "hidden md:inline" : "hidden"}>64</span>
        </Link>
        <nav className="mt-2 flex flex-col gap-1">{MENU.map((m) => item(m.href, m.label, m.icon))}</nav>
        <div className="mt-auto flex flex-col gap-1">
          {isAdmin && item("/admin/", "Admin Dashboard", Settings)}
          <button className="hidden cursor-pointer px-3 py-2 text-muted md:block" onClick={() => setCollapsed(!collapsed)} aria-label="사이드바 접기">
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
      </aside>

      <div className={collapsed ? "md:pl-16" : "md:pl-60"}>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b border-line bg-bg px-4">
          <button className="btn md:hidden" onClick={() => setOpen(true)} aria-label="메뉴"><Menu size={18} /></button>
          <h1 className="truncate font-semibold">{title}</h1>
          <div className="ml-auto flex items-center gap-2">
            {config.generations.length > 1 && (
              <select className="input w-auto" value={config.generation} aria-label="기수 선택"
                onChange={(e) => { setGen(Number(e.target.value) === config.currentGeneration ? null : e.target.value); location.reload(); }}>
                {config.generations.map((g) => <option key={g} value={g}>{g}기</option>)}
              </select>
            )}
            <button className="btn" onClick={toggleTheme} aria-label="테마 전환">
              <Sun size={16} className="hidden [.dark_&]:block" /><Moon size={16} className="[.dark_&]:hidden" />
            </button>
            <button className="btn relative" onClick={openNotices} aria-label={`알림 ${unread}건`}>
              <Bell size={16} />
              {unread > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-accent px-1.5 text-[10px] text-accent-ink">{unread}</span>}
            </button>
            <button className="btn" onClick={() => setPanel(panel === "account" ? "" : "account")}>{user.name}</button>
          </div>
          {panel === "notice" && (
            <div className="card absolute right-4 top-14 max-h-96 w-80 overflow-auto shadow-lg">
              {getGen() && <p className="badge mb-2">{getGen()}기 알림</p>}
              {!notices.length && <p className="text-sm text-muted">알림이 없습니다.</p>}
              {notices.map((n) => (
                <Link key={n.id} href={`${n.link}/`} className="block border-b border-line py-2 text-sm last:border-0" onClick={() => setPanel("")}>
                  <span className={n.unread ? "font-semibold" : ""}>{n.title}</span>
                  <span className="block text-xs text-muted">{formatDateTime(n.createdAt)}</span>
                </Link>
              ))}
            </div>
          )}
          {panel === "account" && (
            <div className="card absolute right-4 top-14 w-72 shadow-lg">
              <p className="mb-3 text-sm text-muted">{user.username} · {isAdmin ? "관리자" : "부원"} · {user.generation}기</p>
              <details className="mb-3">
                <summary className="cursor-pointer text-sm">비밀번호 변경</summary>
                <div className="pt-3"><PasswordForm onDone={(t, u) => { onSignedIn(t, u); setPanel(""); }} /></div>
              </details>
              <button className="btn w-full" onClick={logout}><LogOut size={16} />로그아웃</button>
            </div>
          )}
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
