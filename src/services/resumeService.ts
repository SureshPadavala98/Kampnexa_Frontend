import { api } from "@/lib/apiClient";
import type { ResumeData } from "@/types/student";
import type { ResumeRecord } from "./store";
import { setState, getState } from "./store";

export const ACCEPTED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
export const ACCEPTED_EXTENSIONS = [".pdf", ".doc", ".docx"];
export const MAX_SIZE_KB = 5 * 1024; // 5 MB

export interface ResumeValidation {
  ok: boolean;
  error?: string;
}

export function validateResumeFile(file: File): ResumeValidation {
  const name = file.name.toLowerCase();
  const extOk = ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext));
  if (!extOk || (!ACCEPTED_TYPES.includes(file.type) && file.type !== "")) {
    return { ok: false, error: "Please choose a PDF, DOC or DOCX file." };
  }
  if (file.size > MAX_SIZE_KB * 1024) {
    return { ok: false, error: `File is too large. Maximum size is ${MAX_SIZE_KB / 1024} MB.` };
  }
  return { ok: true };
}

function toRecord(data: ResumeData): ResumeRecord {
  return { fileName: data.name, sizeKb: Math.max(1, Math.round(data.size / 1024)), url: data.url };
}

/** The signed-in student's resume, or null if none is uploaded. */
export async function getResume(): Promise<ResumeData | null> {
  const res = await api.get<{ success: boolean; resume: ResumeData | null }>("/student/resume/");
  setState({ resume: res.resume ? toRecord(res.resume) : null });
  return res.resume;
}

/** Upload (or replace) the resume. */
export async function uploadResume(file: File): Promise<ResumeData> {
  const check = validateResumeFile(file);
  if (!check.ok) throw new Error(check.error);

  const formData = new FormData();
  formData.append("resume", file);
  const res = await api.post<{ success: boolean; message: string; resume_url: string }>(
    "/student/resume/",
    formData,
  );

  const data: ResumeData = { url: res.resume_url, name: file.name, size: file.size };
  setState({ resume: toRecord(data) });
  return data;
}

export async function deleteResume(): Promise<void> {
  await api.delete("/student/resume/");
  setState({ resume: null });
}

export function currentResume(): ResumeRecord | null {
  return getState().resume;
}

export function hasResume(): boolean {
  return getState().resume !== null;
}
