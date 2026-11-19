import type { ResumeRecord } from "./store";
import { setState, getState } from "./store";

/**
 * Mock resume service. Files are validated in the UI and kept only as local
 * preview state — nothing is uploaded to a server in this prototype. The
 * validate/select functions are shaped to move to a real upload API later.
 */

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
  if (!extOk || !ACCEPTED_TYPES.includes(file.type)) {
    return { ok: false, error: "Please choose a PDF, DOC or DOCX file." };
  }
  if (file.size > MAX_SIZE_KB * 1024) {
    return { ok: false, error: `File is too large. Maximum size is ${MAX_SIZE_KB / 1024} MB.` };
  }
  return { ok: true };
}

/** Stores only file metadata (name/size), never the file bytes. */
export function saveResumeMetadata(file: File): ResumeRecord {
  const record: ResumeRecord = {
    fileName: file.name,
    sizeKb: Math.round(file.size / 1024),
    uploadedAt: new Date().toISOString(),
  };
  setState({ resume: record });
  return record;
}

export function currentResume(): ResumeRecord | null {
  return getState().resume;
}

export function removeResume() {
  setState({ resume: null });
}

export function hasResume(): boolean {
  return getState().resume !== null;
}
