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

/** Get the current student's resume metadata from the Django backend. */
export async function getResume(): Promise<ResumeData | null> {
  try {
    const res = await api.get<{ success: boolean; resume: ResumeData | null }>(
      "/student/resume/",
    );
    if (res.resume) {
      const record: ResumeRecord = {
        fileName: res.resume.name,
        sizeKb: Math.round(res.resume.size / 1024),
        uploadedAt: new Date().toISOString(),
      };
      setState({ resume: record });
      return res.resume;
    }
    setState({ resume: null });
    return null;
  } catch {
    return null;
  }
}

/** Upload a new resume file to the Django backend. */
export async function uploadResume(file: File): Promise<ResumeData> {
  const check = validateResumeFile(file);
  if (!check.ok) {
    throw new Error(check.error);
  }

  const formData = new FormData();
  formData.append("resume", file);

  const res = await api.post<{ success: boolean; message: string; resume_url: string }>(
    "/student/resume/",
    formData,
  );

  const resumeData: ResumeData = {
    url: res.resume_url,
    name: file.name,
    size: file.size,
  };

  const record: ResumeRecord = {
    fileName: file.name,
    sizeKb: Math.round(file.size / 1024),
    uploadedAt: new Date().toISOString(),
  };
  setState({ resume: record });

  return resumeData;
}

/** Delete the current student's resume from the Django backend. */
export async function deleteResume(): Promise<void> {
  await api.delete("/student/resume/");
  setState({ resume: null });
}

export function currentResume(): ResumeRecord | null {
  return getState().resume;
}

export function removeResume() {
  return deleteResume();
}

export function hasResume(): boolean {
  return getState().resume !== null;
}
