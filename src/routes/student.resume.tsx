import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { FileText, Trash2, UploadCloud, SendHorizontal, RefreshCw, Lock } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { DemoNote } from "@/components/StatusBadges";
import { Badge, Card } from "@/components/ui/kampnexa-badge";
import {
  validateResumeFile,
  saveResumeMetadata,
  removeResume,
  MAX_SIZE_KB,
  ACCEPTED_EXTENSIONS,
} from "@/services/resumeService";
import { useKampnexa } from "@/hooks/useKampnexa";
import { formatDateTime } from "@/utils/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/resume")({
  head: () => ({
    meta: [
      { title: "Resume — Kampnexa" },
      {
        name: "description",
        content:
          "Upload and manage your resume for Kampnexa applications. PDF, DOC and DOCX supported.",
      },
      { property: "og:title", content: "Resume — Kampnexa" },
      {
        property: "og:description",
        content: "Upload and manage your resume for Kampnexa applications.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: ResumePage,
});

function ResumePage() {
  const state = useKampnexa();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");

  const handleFile = (file: File | undefined | null) => {
    if (!file) return;
    setError("");
    const check = validateResumeFile(file);
    if (!check.ok) {
      setError(check.error ?? "That file can't be used.");
      return;
    }
    saveResumeMetadata(file);
    toast.success(`Resume “${file.name}” ready (stored locally in this prototype).`);
  };

  const resume = state.resume;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Resume"
        description="Upload once, apply everywhere. Your resume is attached to every application you submit."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-6">
          {resume ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-secondary/50 p-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <FileText className="h-7 w-7" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {resume.fileName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {resume.sizeKb} KB · added {formatDateTime(resume.uploadedAt)}
                  </p>
                </div>
                <Badge tone="success">Ready</Badge>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => inputRef.current?.click()}>
                  <RefreshCw className="h-4 w-4" aria-hidden /> Replace file
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    removeResume();
                    toast.info("Resume removed from your local demo data.");
                  }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden /> Remove
                </Button>
              </div>
              <p className="rounded-xl bg-secondary px-4 py-3 text-xs text-secondary-foreground">
                Preview upload state: in this prototype only the file name, size and time are kept —
                the file itself never leaves your device.
              </p>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={cn(
                "flex flex-col items-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-colors",
                dragActive ? "border-primary bg-primary/5" : "border-border bg-secondary/40",
              )}
            >
              <span className="gradient-primary mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-primary-foreground shadow-glow">
                <UploadCloud className="h-7 w-7" aria-hidden />
              </span>
              <h2 className="text-base font-semibold text-foreground">
                Drag &amp; drop your resume here
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                PDF, DOC or DOCX · up to {MAX_SIZE_KB / 1024} MB
              </p>
              <Button className="mt-5" onClick={() => inputRef.current?.click()}>
                <SendHorizontal className="h-4 w-4" aria-hidden /> Choose File
              </Button>
              {error ? <p className="mt-4 text-xs font-medium text-destructive">{error}</p> : null}
            </div>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
            aria-label="Choose resume file"
          />
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-foreground">Privacy &amp; storage</h2>
            <ul className="mt-3 space-y-2.5 text-xs text-muted-foreground">
              <li className="flex items-start gap-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                Recruiters only see your resume when you apply to their opportunity.
              </li>
              <li className="flex items-start gap-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                Accepted types: {ACCEPTED_EXTENSIONS.join(", ")}. Max size {MAX_SIZE_KB / 1024} MB.
              </li>
              <li className="flex items-start gap-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                You can replace or delete your resume at any time.
              </li>
            </ul>
          </Card>
          <DemoNote>
            Prototype: file handling is local UI state only. No file is uploaded to a server, and
            the upload step is built to swap to a real API later.
          </DemoNote>
        </div>
      </div>
    </div>
  );
}
