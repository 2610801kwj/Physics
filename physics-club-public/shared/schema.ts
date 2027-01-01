/**
 * 웹(화면)과 Worker(검증)가 함께 사용하는 데이터 정의.
 * 항목을 추가·수정하려면 이 파일만 고치면 입력 폼과 서버 검증에 함께 반영됩니다.
 */
export type Role = "ADMIN" | "MEMBER";

export type FieldType =
  | "text" | "textarea" | "date" | "time" | "datetime"
  | "select" | "members" | "teams" | "log";

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  help?: string;
}

export interface CollectionDef {
  title: string;
  fields: Field[];
  /** 첨부파일 칸 */
  fileSlots: { name: string; label: string }[];
  sortBy: string;
  sortDir: "asc" | "desc";
}

export const PROJECT_STATUS = ["준비", "진행", "완료"];

export const COLLECTIONS = {
  announcements: {
    title: "공지사항",
    sortBy: "createdAt",
    sortDir: "desc",
    fields: [
      { name: "title", label: "제목", type: "text", required: true },
      { name: "content", label: "내용", type: "textarea", required: true },
      { name: "target", label: "대상", type: "members", help: "비워 두면 전체 공개" },
    ],
    fileSlots: [{ name: "files", label: "첨부파일" }],
  },
  schedules: {
    title: "일정",
    sortBy: "date",
    sortDir: "asc",
    fields: [
      { name: "title", label: "제목", type: "text", required: true },
      { name: "date", label: "날짜", type: "date", required: true },
      { name: "time", label: "시간", type: "time" },
      { name: "location", label: "장소", type: "text" },
      { name: "description", label: "설명", type: "textarea" },
    ],
    fileSlots: [],
  },
  research: {
    title: "연구 기록",
    sortBy: "startDate",
    sortDir: "desc",
    fields: [
      { name: "title", label: "연구 제목", type: "text", required: true },
      { name: "purpose", label: "연구 목적", type: "textarea", required: true },
      { name: "participants", label: "연구 참여자", type: "members" },
      { name: "startDate", label: "시작일", type: "date" },
      { name: "endDate", label: "종료일", type: "date" },
      { name: "process", label: "진행 과정", type: "textarea" },
      { name: "results", label: "실험 결과", type: "textarea" },
    ],
    fileSlots: [
      { name: "files", label: "관련 사진 및 자료" },
      { name: "report", label: "최종 보고서" },
    ],
  },
  projects: {
    title: "프로젝트",
    sortBy: "createdAt",
    sortDir: "desc",
    fields: [
      { name: "title", label: "프로젝트 제목", type: "text", required: true },
      { name: "mode", label: "형태", type: "select", options: ["간편형", "상세형"], required: true, help: "상세형은 연구 목적이 필수" },
      { name: "status", label: "진행 상태", type: "select", options: PROJECT_STATUS, required: true },
      { name: "participants", label: "참여 인원", type: "members", required: true },
      { name: "description", label: "기본 정보", type: "textarea" },
      { name: "purpose", label: "연구 목적", type: "textarea" },
      { name: "log", label: "활동 일지", type: "log" },
    ],
    fileSlots: [
      { name: "files", label: "실험 사진" },
      { name: "report", label: "결과 보고서" },
    ],
  },
  competitions: {
    title: "대회 및 외부 활동",
    sortBy: "date",
    sortDir: "desc",
    fields: [
      { name: "title", label: "대회명", type: "text", required: true },
      { name: "date", label: "대회일", type: "date" },
      { name: "description", label: "대회 정보", type: "textarea" },
      { name: "participants", label: "참가자", type: "members" },
      { name: "teams", label: "팀 편성", type: "teams" },
      { name: "prep", label: "준비 일정", type: "log" },
      { name: "report", label: "활동 보고서", type: "textarea" },
      { name: "result", label: "결과 및 성과", type: "textarea" },
    ],
    fileSlots: [{ name: "files", label: "발표 자료 및 제출 파일" }],
  },
  resources: {
    title: "자료",
    sortBy: "createdAt",
    sortDir: "desc",
    fields: [
      { name: "title", label: "제목", type: "text", required: true },
      { name: "category", label: "분류", type: "select", options: ["물리학 분야", "교재 및 학습 자료", "논문 및 학술 자료", "실험 매뉴얼", "대회 자료", "기타 참고 자료"] },
      { name: "description", label: "설명", type: "textarea" },
    ],
    fileSlots: [{ name: "files", label: "파일" }],
  },
  archive: {
    title: "활동 기록",
    sortBy: "date",
    sortDir: "desc",
    fields: [
      { name: "title", label: "활동명", type: "text", required: true },
      { name: "kind", label: "구분", type: "select", options: ["정기 동아리 활동", "실험 및 탐구", "프로젝트", "대회 참가", "주요 성과", "활동 보고서"], required: true },
      { name: "date", label: "활동일", type: "date", required: true },
      { name: "content", label: "내용", type: "textarea" },
    ],
    fileSlots: [{ name: "files", label: "사진 및 첨부파일" }],
  },
} satisfies Record<string, CollectionDef>;

export type CollectionName = keyof typeof COLLECTIONS;

export interface FileRef {
  id: string;
  name: string;
  size: number;
  slot: string;
  uploadedAt: string;
}

export interface Team {
  id: string;
  name: string;
  leaderId: string;
  memberIds: string[];
}

export interface LogEntry {
  date: string;
  text: string;
}

export interface Item {
  id: string;
  files: FileRef[];
  createdAt: string;
  updatedAt: string;
  createdByName: string;
  [key: string]: unknown;
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: Role;
  generation: number;
  mustChangePassword: boolean;
}

export interface Member extends Omit<User, "mustChangePassword"> {
  grade: string;
  classNo: string;
  number: string;
  contact: string;
  position: string;
  history: string;
  memo: string;
  active: boolean;
  mustChangePassword: boolean;
}

export interface GroupVersion {
  savedAt: string;
  startDate: string;
  endDate: string;
  groups: Team[];
}

export interface GroupSet extends GroupVersion {
  id: string;
  activity: string;
  history: GroupVersion[];
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  targetType: "all" | "groups" | "members";
  groupSetId: string;
  groupIds: string[];
  memberIds: string[];
  startAt: string;
  dueAt: string;
  extensions: string[];
  maxFiles: number;
  allowResubmit: boolean;
  createdAt: string;
}

export type SubmissionStatus = "미제출" | "제출 완료" | "확인 완료" | "수정 요청";

export interface Submission {
  status: SubmissionStatus;
  submittedAt: string;
  note: string;
  feedback: string;
  files: FileRef[];
  history: { at: string; by: string; action: string; files: FileRef[] }[];
}

export interface Notice {
  id: string;
  title: string;
  link: string;
  createdAt: string;
  audience: "all" | string[];
}
