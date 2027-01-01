"use client";
import { useCallback, useEffect, useState } from "react";
import type { Assignment, FileRef, GroupSet, Item, Member, Notice, User } from "@shared/schema";

/** GitHub Pages 전용 로컬 모드. 데이터는 현재 브라우저의 localStorage에만 저장됩니다. */
const DB_KEY = "pc.local.database.v1";
const TOKEN_KEY = "pc.local.session.v1";
const GEN_KEY = "pc.gen";
type LocalMember = Member & { salt: string; passwordHash: string; pwVersion: number };
type DB = {
  members: LocalMember[];
  collections: Record<string, Item[]>;
  groups: GroupSet[];
  assignments: Assignment[];
  submissions: Record<string, Record<string, unknown>>;
  notifications: Notice[];
  files: Record<string, { name: string; type: string; data: string }>;
  prefs: Record<string, string>;
};
const emptyDB = (): DB => ({ members: [], collections: {}, groups: [], assignments: [], submissions: {}, notifications: [], files: {}, prefs: {} });

type SharedData = { version?: number; updatedAt?: string; collections?: Record<string, Item[]> };
let sharedDataPromise: Promise<SharedData> | null = null;
async function loadSharedData(): Promise<SharedData> {
  if (!sharedDataPromise) {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
    sharedDataPromise = fetch(`${basePath}/shared-data.json`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return {};
        return await response.json() as SharedData;
      })
      .catch(() => ({}));
  }
  return sharedDataPromise;
}
const readDB = (): DB => { try { return { ...emptyDB(), ...JSON.parse(localStorage.getItem(DB_KEY) || "{}") }; } catch { return emptyDB(); } };
const writeDB = (db: DB) => { try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch { throw new Error("브라우저 저장 공간이 부족합니다. 첨부파일 크기를 줄이거나 백업 후 정리해 주세요."); } };
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const currentGen = () => Number(process.env.NEXT_PUBLIC_GENERATION || 64);
const activeUser = (db: DB): LocalMember => {
  const token = getToken(); const member = db.members.find((m) => m.id === token && m.active);
  if (!member) throw new Error("로그인이 필요합니다."); return member;
};
const publicUser = (m: LocalMember): User => ({ id:m.id, username:m.username, name:m.name, role:m.role, generation:m.generation, mustChangePassword:m.mustChangePassword });
const enc = (s: string) => new TextEncoder().encode(s);
async function passwordHash(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", enc(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name:"PBKDF2", salt:enc(salt), iterations:210_000, hash:"SHA-256" }, key, 256);
  return [...new Uint8Array(bits)].map((x) => x.toString(16).padStart(2,"0")).join("");
}
const adminOnly = (m: LocalMember) => { if (m.role !== "ADMIN") throw new Error("관리자만 할 수 있습니다."); };
const jsonClone = <T,>(v:T):T => JSON.parse(JSON.stringify(v));

export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (t: string | null) => { try { if (t) localStorage.setItem(TOKEN_KEY,t); else localStorage.removeItem(TOKEN_KEY); } catch {} };
export const getGen = () => { try { return localStorage.getItem(GEN_KEY); } catch { return null; } };
export const setGen = (g: string | null) => { try { if (g) localStorage.setItem(GEN_KEY,g); else localStorage.removeItem(GEN_KEY); } catch {} };

function aTargetGeneration(_a: Assignment, _me: LocalMember) { return Number(getGen() || currentGen()); }

async function localRequest(path: string, method = "GET", data?: unknown): Promise<unknown> {
  const route = path.split("?")[0].replace(/^\/+|\/+$/g, ""); const seg = route.split("/");
  const db = readDB();
  const shared = await loadSharedData();
  // 공유 데이터가 있는 컬렉션은 Private 저장소에서 배포된 버전을 기준으로 읽습니다.
  // 계정·비밀번호·연락처·제출 정보는 공유 파일에 포함하지 않습니다.
  if (shared.collections) db.collections = { ...db.collections, ...shared.collections };
  const verb = method.toUpperCase();
  if (route === "setup" && verb === "POST") {
    if (db.members.length) throw new Error("초기 관리자 계정이 이미 만들어졌습니다.");
    const v = data as Record<string,string>; const username = String(v.username || "").trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new Error("아이디는 영문 소문자·숫자 3~30자여야 합니다.");
    if (String(v.password || "").length < 10) throw new Error("비밀번호는 10자 이상으로 설정해 주세요.");
    const salt = id(); const member: LocalMember = { id:id(), username, name:String(v.name || "관리자"), role:"ADMIN", generation:currentGen(), grade:"", classNo:"", number:"", contact:"", position:"", history:"", memo:"", active:true, mustChangePassword:false, salt, passwordHash:await passwordHash(v.password,salt), pwVersion:1 };
    db.members.push(member); writeDB(db); return { username, password:"설정한 비밀번호" };
  }
  if (route === "login" && verb === "POST") {
    const v = data as Record<string,string>; const m = db.members.find((x) => x.username === String(v.username || "").toLowerCase() && x.active);
    if (!m || await passwordHash(String(v.password || ""),m.salt) !== m.passwordHash) throw new Error("아이디 또는 비밀번호가 올바르지 않습니다.");
    setToken(m.id); return { token:m.id, user:publicUser(m) };
  }
  if (route === "logout") { setToken(null); return { ok:true }; }
  if (route === "me") return publicUser(activeUser(db));
  const me = activeUser(db); const isAdmin = me.role === "ADMIN";
  if (route === "password" && verb === "POST") {
    const v = data as Record<string,string>; if (await passwordHash(v.current,me.salt) !== me.passwordHash) throw new Error("현재 비밀번호가 올바르지 않습니다.");
    if ((v.next || "").length < 10) throw new Error("새 비밀번호는 10자 이상이어야 합니다.");
    const salt=id(); Object.assign(me,{salt,passwordHash:await passwordHash(v.next,salt),mustChangePassword:false,pwVersion:me.pwVersion+1}); writeDB(db); return {token:me.id,user:publicUser(me)};
  }
  if (route === "config") return { generation:Number(getGen() || currentGen()), currentGeneration:currentGen(), generations:[...new Set(db.members.map(m=>m.generation).concat(currentGen()))].sort((a,b)=>b-a), maxFileMb:2, extensions:["pdf","doc","docx","xls","xlsx","ppt","pptx","jpg","jpeg","png","gif","webp","txt","zip"] };
  if (route === "directory") return db.members.filter(m=>m.generation===Number(getGen()||currentGen())).map(({id,name,active})=>({id,name,active}));
  if (route === "prefs") { const key=`theme:${me.id}`; if (verb==="PUT") { db.prefs[key]=(data as {theme:string}).theme; writeDB(db); } return {theme:db.prefs[key]||"light"}; }
  if (route === "notifications") { if (verb==="POST") { db.prefs[`seen:${me.id}`]=now(); writeDB(db); return {ok:true}; } return db.notifications.filter(n=>n.audience==="all" || (Array.isArray(n.audience)&&n.audience.includes(me.id))).map(n=>({...n,unread:n.createdAt>(db.prefs[`seen:${me.id}`]||"")})); }
  if (seg[0] === "members") {
    adminOnly(me);
    if (verb === "GET") return db.members.map(({salt,passwordHash: _p,...m})=>m);
    if (verb === "POST" && !seg[1]) {
      const rows = Array.isArray((data as {members?:unknown[]})?.members) ? (data as {members:Record<string,unknown>[]}).members : [data as Record<string,unknown>];
      const creds=[];
      for (const v of rows) { const username=String(v.username||`${v.generation||currentGen()}${v.grade||""}${v.classNo||""}${v.number||""}`).toLowerCase(); if (db.members.some(m=>m.username===username)) throw new Error(`이미 있는 아이디입니다: ${username}`); const password=crypto.randomUUID().replace(/-/g,"").slice(0,12); const salt=id(); const m:LocalMember={id:id(),username,name:String(v.name||"부원"),role:v.role==="ADMIN"?"ADMIN":"MEMBER",generation:Number(v.generation||currentGen()),grade:String(v.grade||""),classNo:String(v.classNo||""),number:String(v.number||""),contact:String(v.contact||""),position:String(v.position||""),history:String(v.history||""),memo:String(v.memo||""),active:true,mustChangePassword:true,salt,passwordHash:await passwordHash(password,salt),pwVersion:1}; db.members.push(m); creds.push({name:m.name,username,password}); }
      writeDB(db); return creds;
    }
    const target=db.members.find(m=>m.id===seg[1]); if(!target) throw new Error("부원을 찾을 수 없습니다.");
    if (seg[2]==="reset" && verb==="POST") { const password=crypto.randomUUID().replace(/-/g,"").slice(0,12); const salt=id(); Object.assign(target,{salt,passwordHash:await passwordHash(password,salt),mustChangePassword:true,pwVersion:target.pwVersion+1}); writeDB(db); return [{name:target.name,username:target.username,password}]; }
    if (verb==="PUT") { Object.assign(target,data,{active:(data as {active?:boolean}).active??target.active}); writeDB(db); return {ok:true}; }
  }
  if (seg[0] === "records") {
    const name=seg[1]; const list=db.collections[name]||[]; const itemId=seg[2];
    if (verb==="GET") { if (!itemId) return list; const item=list.find(x=>x.id===itemId); if (seg[3]==="files") { const f=item?.files.find(x=>x.id===seg[4]); if(!f) throw new Error("파일을 찾을 수 없습니다."); return db.files[f.id]; } return item||null; }
    adminOnly(me);
    if (verb==="POST" && !itemId) { const item={...(data as object),id:id(),files:[],createdAt:now(),updatedAt:now(),createdByName:me.name} as Item; db.collections[name]=[...list,item]; writeDB(db); return item; }
    if (verb==="PUT" && itemId) { const item=list.find(x=>x.id===itemId); if(!item) throw new Error("기록을 찾을 수 없습니다."); Object.assign(item,data,{updatedAt:now()}); writeDB(db); return item; }
    if (verb==="DELETE" && itemId && !seg[3]) { db.collections[name]=list.filter(x=>x.id!==itemId); writeDB(db); return {ok:true}; }
    if (seg[3]==="files" && verb==="POST" && data instanceof FormData) { const item=list.find(x=>x.id===itemId); if(!item) throw new Error("기록을 찾을 수 없습니다."); const files:File[]=[]; data.forEach(v=>{if(v instanceof File) files.push(v);}); for(const f of files){ if(f.size>2*1024*1024) throw new Error("로컬 모드에서는 파일당 2MB 이하를 권장합니다."); const raw=await f.arrayBuffer(); const bytes=new Uint8Array(raw); let binary=""; bytes.forEach(b=>binary+=String.fromCharCode(b)); const dataUrl=`data:${f.type||"application/octet-stream"};base64,${btoa(binary)}`; const fid=id(); db.files[fid]={name:f.name,type:f.type,data:dataUrl}; item.files.push({id:fid,name:f.name,size:f.size,slot:String(data.get("slot")||"files"),uploadedAt:now()}); } writeDB(db); return item; }
    if (seg[3]==="files" && verb==="DELETE") { const item=list.find(x=>x.id===itemId); if(item){item.files=item.files.filter(f=>f.id!==seg[4]);writeDB(db);} return item; }
  }
  if (seg[0] === "groups") { if(verb==="GET") return db.groups; adminOnly(me); if(verb==="DELETE"){db.groups=db.groups.filter(x=>x.id!==seg[1]);writeDB(db);return {ok:true};} const v=data as Partial<GroupSet>; if(verb==="POST"){const item={...v,id:id(),history:[],savedAt:now()} as GroupSet;db.groups.unshift(item);writeDB(db);return item;} if(verb==="PUT"){const item=db.groups.find(x=>x.id===seg[1]);if(!item)throw new Error("조 편성을 찾을 수 없습니다.");item.history.unshift({savedAt:item.savedAt,startDate:item.startDate,endDate:item.endDate,groups:item.groups});Object.assign(item,v,{savedAt:now()});writeDB(db);return item;} }
  if (seg[0] === "assignments") {
    if(verb==="GET"&&!seg[1]) return db.assignments.map(a=>{const rows=(db.submissions[a.id]||{}) as Record<string,Record<string,unknown>>;const empty={status:"미제출",submittedAt:"",note:"",feedback:"",files:[],history:[]};return {...a,mine:rows[me.id]||empty,overview:isAdmin?db.members.filter(m=>m.active&&m.generation===aTargetGeneration(a,me)).map(m=>({memberId:m.id,...(rows[m.id]||empty)})):undefined};});
    if(verb==="POST"&&seg[1]&&seg[2]==="submit") { const a=db.assignments.find(x=>x.id===seg[1]);if(!a)throw new Error("과제를 찾을 수 없습니다.");const fd=data as FormData;const prior=((db.submissions[a.id]||{}) as Record<string,Record<string,unknown>>)[me.id]||{};const row={...prior,status:"제출 완료",submittedAt:now(),note:String(fd.get("note")||""),feedback:"",files:prior.files||[],history:prior.history||[]};db.submissions[a.id]={...(db.submissions[a.id]||{}),[me.id]:row};writeDB(db);return row; }
    if(verb==="PUT"&&seg[1]&&seg[2]==="submissions"&&seg[3]) { adminOnly(me);const rows=(db.submissions[seg[1]]||{}) as Record<string,Record<string,unknown>>;rows[seg[3]]={...(rows[seg[3]]||{}),...(data as object)};db.submissions[seg[1]]=rows;writeDB(db);return rows[seg[3]]; }
    adminOnly(me); if(verb==="POST"){const a={...(data as object),id:id(),createdAt:now()} as Assignment;db.assignments.unshift(a);writeDB(db);return a;} if(verb==="PUT"){const a=db.assignments.find(x=>x.id===seg[1]);if(!a)throw new Error("과제를 찾을 수 없습니다.");Object.assign(a,data);writeDB(db);return a;} if(verb==="DELETE"){db.assignments=db.assignments.filter(x=>x.id!==seg[1]);writeDB(db);return {ok:true};}
  }
  throw new Error(`이 기능은 로컬 모드에서 아직 지원되지 않습니다: ${route}`);
}

export async function api<T = unknown>(path: string, method = "GET", data?: unknown): Promise<T> { return await localRequest(path,method,data) as T; }
export async function download(path: string, name: string) { const db=readDB(); const fid=path.split("/").pop()||""; const f=db.files[fid]; if(!f) throw new Error("파일을 찾을 수 없습니다."); const blob=await (await fetch(f.data)).blob(); saveBlob(blob,name||f.name); }
export function saveBlob(blob: Blob, name: string) { const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10_000); }
export function exportSharedData() {
  const db = readDB();
  const collections: Record<string, Item[]> = {};
  for (const [name, items] of Object.entries(db.collections)) {
    // 첨부파일 바이너리 및 회원/인증 데이터는 공유 파일에서 제외합니다.
    collections[name] = items.map((item) => ({ ...item, files: [] }));
  }
  const payload = { version: 1, updatedAt: now(), collections };
  saveBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }),
    "shared-data.json"
  );
}

export async function exportLocalBackup(passphrase: string) {
  if (passphrase.length < 12) throw new Error("백업 암호는 12자 이상이어야 합니다.");
  const salt=crypto.getRandomValues(new Uint8Array(16)); const iv=crypto.getRandomValues(new Uint8Array(12));
  const material=await crypto.subtle.importKey("raw",enc(passphrase),"PBKDF2",false,["deriveKey"]);
  const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:310_000,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["encrypt"]);
  const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,enc(JSON.stringify(readDB())));
  const bytes=(v:Uint8Array)=>btoa(String.fromCharCode(...v));
  const payload={format:"physics-club-encrypted-backup-v1",salt:bytes(salt),iv:bytes(iv),ciphertext:bytes(new Uint8Array(cipher))};
  saveBlob(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),`physics-club-backup-${new Date().toISOString().slice(0,10)}.pcbackup.json`);
}
export async function importLocalBackup(file: File, passphrase: string) {
  const payload=JSON.parse(await file.text()) as {format:string;salt:string;iv:string;ciphertext:string};
  if(payload.format!=="physics-club-encrypted-backup-v1") throw new Error("지원하지 않는 백업 형식입니다.");
  const bytes=(v:string)=>Uint8Array.from(atob(v),c=>c.charCodeAt(0));
  const material=await crypto.subtle.importKey("raw",enc(passphrase),"PBKDF2",false,["deriveKey"]);
  const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt:bytes(payload.salt),iterations:310_000,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["decrypt"]);
  let plain:ArrayBuffer; try { plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(payload.iv)},key,bytes(payload.ciphertext)); } catch { throw new Error("백업 암호가 틀렸거나 파일이 손상되었습니다."); }
  const parsed=JSON.parse(new TextDecoder().decode(plain)) as DB;
  if(!parsed||!Array.isArray(parsed.members)||typeof parsed.collections!=="object") throw new Error("백업 파일 형식이 올바르지 않습니다.");
  writeDB({...emptyDB(),...parsed});
}
export function getLocalFileUrl(fileId:string) { return readDB().files[fileId]?.data || ""; }
export function useData<T>(path: string, initial: T) { const [data,setData]=useState<T>(initial);const [loading,setLoading]=useState(true);const [error,setError]=useState("");const reload=useCallback(async()=>{try{setData(await api<T>(path));setError("");}catch(e){setError((e as Error).message);}finally{setLoading(false);}},[path]);useEffect(()=>{void reload();},[reload]);return {data,loading,error,reload}; }
export const formatDateTime=(iso:string)=>iso?new Date(iso).toLocaleString("ko-KR",{dateStyle:"medium",timeStyle:"short"}):"-";
export const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60_000).toISOString().slice(0,10);};
