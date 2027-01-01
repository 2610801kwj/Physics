"use client";
import { FormEvent, useState } from "react";
import { FORMULAS, QUOTES } from "@/data/daily";
import { api } from "@/lib/api";
import type { User } from "@shared/schema";

type Done = (token: string, user: User) => void;

export function Login({ onSignedIn, setup }: { onSignedIn: Done; setup: boolean }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ username: string; password: string } | null>(null);
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000);
  const formula = FORMULAS[day % FORMULAS.length];
  const quote = QUOTES[day % QUOTES.length];

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const values = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (setup) setCreated(await api("setup", "POST", values));
      else {
        const res = await api<{ token: string; user: User }>("login", "POST", values);
        onSignedIn(res.token, res.user);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col justify-between gap-10 border-line bg-soft p-8 md:border-r md:p-12">
        <p className="text-xs font-medium tracking-[0.25em] text-muted">PHYSICS · RESEARCH · DISCOVERY</p>
        <div className="text-center">
          <p className="font-serif text-3xl text-accent md:text-4xl">{formula.formula}</p>
          <p className="mt-4 text-sm text-muted">{formula.name}</p>
        </div>
        <figure>
          <blockquote className="text-sm leading-relaxed">“{quote.text}”</blockquote>
          {quote.original && <p className="mt-1 text-xs italic text-muted">{quote.original}</p>}
          <figcaption className="mt-2 text-xs text-muted">— {quote.source}</figcaption>
        </figure>
      </section>

      <section className="flex items-center justify-center p-8">
        <form onSubmit={submit} className="w-full max-w-xs">
          <h1 className="text-2xl font-semibold tracking-tight">64th Physics Club</h1>
          <p className="mb-8 mt-1 text-sm text-muted">{setup ? "최초 관리자 만들기" : "용산고등학교 물리탐구부"}</p>
          {created ? (
            <div className="card text-sm">
              <p className="mb-2 font-semibold">관리자 계정이 만들어졌습니다.</p>
              <p>아이디: <code>{created.username}</code></p>
              <p className="my-2 text-muted">설정한 비밀번호로 로그인하세요. 비밀번호 자체는 저장하지 않습니다.</p>
              <a className="btn w-full" href="./">로그인하러 가기</a>
            </div>
          ) : (
            <>
              {setup && (
                <>
                  <label className="label" htmlFor="setupKey">설정 키 (SETUP_KEY)</label>
                  <input className="input mb-4" id="setupKey" name="setupKey" type="password" required />
                  <label className="label" htmlFor="name">이름</label>
                  <input className="input mb-4" id="name" name="name" required />
                  <label className="label" htmlFor="setupPassword">관리자 비밀번호 (10자 이상)</label>
                  <input className="input mb-4" id="setupPassword" name="password" type="password" autoComplete="new-password" minLength={10} required />
                </>
              )}
              <label className="label" htmlFor="username">아이디</label>
              <input className="input mb-4" id="username" name="username" autoComplete="username" required />
              {!setup && (
                <>
                  <label className="label" htmlFor="password">비밀번호</label>
                  <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
                </>
              )}
              {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
              <div className="mt-8 flex justify-end">
                <button className="btn btn-primary px-8" disabled={busy}>{busy ? "확인 중…" : setup ? "만들기" : "로그인"}</button>
              </div>
              {!setup && <p className="mt-6 text-xs text-muted">비밀번호를 잊었다면 기장·부기장 또는 지도교사에게 재설정을 요청하세요.</p>}
            </>
          )}
        </form>
      </section>
    </main>
  );
}

export function PasswordForm({ onDone }: { onDone: Done }) {
  const [message, setMessage] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (v.next !== v.confirm) return setMessage("새 비밀번호가 서로 다릅니다.");
    try {
      const res = await api<{ token: string; user: User }>("password", "POST", v);
      form.reset();
      setMessage("");
      onDone(res.token, res.user);
    } catch (err) {
      setMessage((err as Error).message);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <input className="input" name="current" type="password" placeholder="현재 비밀번호" autoComplete="current-password" required />
      <input className="input" name="next" type="password" placeholder="새 비밀번호 (8자 이상)" autoComplete="new-password" minLength={8} required />
      <input className="input" name="confirm" type="password" placeholder="새 비밀번호 확인" autoComplete="new-password" required />
      {message && <p className="text-sm text-danger" role="alert">{message}</p>}
      <button className="btn btn-primary w-full">변경</button>
    </form>
  );
}
