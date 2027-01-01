"use client";
import { useState } from "react";
import { Download, Upload, ShieldCheck } from "lucide-react";
import { exportLocalBackup, exportSharedData, importLocalBackup } from "@/lib/api";

export default function BackupPanel() {
  const [password,setPassword]=useState(""); const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
  const runExport=async()=>{setBusy(true);setMessage("");try{await exportLocalBackup(password);setMessage("암호화된 백업 파일을 만들었습니다. Private 저장소에 직접 업로드하세요.");}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}};
  const runImport=async(file:File)=>{setBusy(true);setMessage("");try{await importLocalBackup(file,password);setMessage("복원했습니다. 새로고침합니다.");setTimeout(()=>location.reload(),500);}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}};
  return <section className="card space-y-3">
    <div className="flex items-center gap-2"><ShieldCheck size={18}/><h2 className="font-semibold">비공개 데이터 백업</h2></div>
    <p className="text-sm text-muted">회원 계정, 저장 기록, 첨부파일을 암호화해 백업합니다. 백업 파일은 Private 저장소에 직접 올리고, 암호는 저장소와 별도로 보관하세요.</p>
    <p className="text-xs text-muted">공유 데이터는 최종적으로 Public 웹사이트에 공개됩니다. 내보내기 전에 이름·개인정보·비공개 내용을 포함하지 않았는지 확인하세요.</p>
    <label className="block"><span className="label">백업 암호 (12자 이상)</span><input className="input" type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} minLength={12}/></label>
    <div className="flex flex-wrap gap-2">
      <button className="btn" disabled={busy} onClick={()=>{exportSharedData();setMessage("공유용 shared-data.json을 만들었습니다. Physics-PRIVATE 저장소 루트에 올리고 커밋하면 사이트 배포가 자동 실행됩니다.");}}><Download size={15}/>공유 데이터 내보내기</button>
      <button className="btn btn-primary" disabled={busy||password.length<12} onClick={runExport}><Download size={15}/>암호화 백업 내보내기</button>
      <label className={`btn ${busy||password.length<12?"pointer-events-none opacity-50":"cursor-pointer"}`}><Upload size={15}/>백업 복원<input type="file" accept=".json,.pcbackup.json,application/json" hidden disabled={busy||password.length<12} onChange={e=>{const f=e.target.files?.[0];if(f)void runImport(f);e.currentTarget.value="";}}/></label>
    </div>
    {message&&<p className="text-xs text-muted" role="status">{message}</p>}
  </section>;
}
