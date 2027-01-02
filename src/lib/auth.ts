import type { User } from "@shared/schema";

export interface AuthAccount {
  id: string; username: string; name: string; role: "ADMIN" | "MEMBER";
  generation: number; active: boolean; grade?: string; classNo?: string; number?: string;
  contact?: string; position?: string; history?: string; memo?: string;
}
type Envelope = { version: 1; iterations: number; accounts: Record<string, { salt: string; iv: string; data: string }> };
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const bytes = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const enc = (s: string) => new TextEncoder().encode(s);

export async function authenticatePrivateAccount(usernameInput: string, password: string): Promise<AuthAccount> {
  const username = usernameInput.trim().toLowerCase();
  const response = await fetch(`${basePath}/accounts.enc.json`, { cache: "no-store" });
  if (!response.ok) throw new Error("회원 인증 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
  const envelope = await response.json() as Envelope;
  const row = envelope.accounts?.[username];
  if (!row || envelope.version !== 1 || envelope.iterations !== 600_000) throw new Error("아이디 또는 비밀번호가 올바르지 않습니다.");
  try {
    const material = await crypto.subtle.importKey("raw", enc(password), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: bytes(row.salt), iterations: envelope.iterations, hash: "SHA-256" },
      material, { name: "AES-GCM", length: 256 }, false, ["decrypt"]
    );
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(row.iv), additionalData: enc(username) }, key, bytes(row.data));
    const account = JSON.parse(new TextDecoder().decode(plain)) as AuthAccount;
    if (!account.active || account.username !== username) throw new Error("inactive");
    return account;
  } catch {
    throw new Error("아이디 또는 비밀번호가 올바르지 않습니다.");
  }
}

export const toPublicUser = (a: AuthAccount): User => ({
  id: a.id, username: a.username, name: a.name, role: a.role,
  generation: a.generation, mustChangePassword: false,
});
