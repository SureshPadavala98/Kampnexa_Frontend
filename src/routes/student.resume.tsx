import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  FileText,
  Trash2,
  UploadCloud,
  SendHorizontal,
  RefreshCw,
  Lock,
  ExternalLink,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { Badge, Card } from "@/components/ui/kampnexa-badge";
import {
  validateResumeFile,
  getResume,
  uploadResume,
  deleteResume,
  MAX_SIZE_KB,
  ACCEPTED_EXTENSIONS,
} from "@/services/resumeService";
import type { ResumeData } from "@/types/student";
import { cn } from "@/lib/utils";
import { ApiError } from "@/lib/apiClient";
import { ResumeMatches } from "@/components/ResumeMatches";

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
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [resume, setResume] = useState<ResumeData | null>(null);

  useEffect(() => {
    let active = true;
    getResume()
      .then((data) => {
        if (active) setResume(data);
      })
      .catch(() => {
        // Fallback handled in service
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setError("");

    const check = validateResumeFile(file);
    if (!check.ok) {
      setError(check.error ?? "Invalid file chosen.");
      toast.error(check.error ?? "Invalid file chosen.");
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadResume(file);
      setResume(uploaded);
      toast.success(`Resume "${file.name}" uploaded successfully!`);
    } catch (err) {
      let msg = "Failed to upload resume. Please try again.";
      if (err instanceof ApiError) {
        msg = err.message || msg;
      } else if (err instanceof Error) {
        msg = err.message;
      }
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteResume();
      setResume(null);
      toast.info("Resume removed from your profile.");
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message || "Failed to remove resume.");
      } else {
        toast.error("Failed to remove resume.");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Resume"
        description="Upload once, apply everywhere. Your resume is automatically attached when you apply to opportunities."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="mt-3 text-sm">Checking current resume status...</p>
            </div>
          ) : resume ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-secondary/50 p-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <FileText className="h-7 w-7" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{resume.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {Math.round(resume.size / 1024)} KB · Active Profile Resume
                  </p>
                </div>
                <Badge tone="success" className="flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Active
                </Badge>
              </div>

              <div className="flex flex-wrap gap-3">
                {resume.url && (
                  <Button
                    variant="outline"
                    onClick={() => window.open(resume.url, "_blank", "noopener,noreferrer")}
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden /> View / Download
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => inputRef.current?.click()}
                  disabled={uploading || deleting}
                >
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <RefreshCw className="h-4 w-4" aria-hidden />
                  )}
                  Replace file
                </Button>
                <Button variant="danger" onClick={handleDelete} disabled={uploading || deleting}>
                  {deleting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Trash2 className="h-4 w-4" aria-hidden />
                  )}
                  Remove
                </Button>
              </div>

              <p className="rounded-xl bg-secondary px-4 py-3 text-xs text-secondary-foreground">
                Your resume is saved securely on Kampnexa servers and attached to job and internship
                applications that you submit.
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
                {uploading ? (
                  <Loader2 className="h-7 w-7 animate-spin" aria-hidden />
                ) : (
                  <UploadCloud className="h-7 w-7" aria-hidden />
                )}
              </span>
              <h2 className="text-base font-semibold text-foreground">
                {uploading ? "Uploading your resume..." : "Drag & drop your resume here"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                PDF, DOC or DOCX · up to {MAX_SIZE_KB / 1024} MB
              </p>
              <Button
                className="mt-5"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Uploading...
                  </span>
                ) : (
                  <>
                    <SendHorizontal className="h-4 w-4" aria-hidden /> Choose File
                  </>
                )}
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
                Recruiters only receive your resume when you explicitly apply to their
                opportunities.
              </li>
              <li className="flex items-start gap-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                Accepted formats: {ACCEPTED_EXTENSIONS.join(", ").toUpperCase()}. Max size{" "}
                {MAX_SIZE_KB / 1024} MB.
              </li>
              <li className="flex items-start gap-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                You can replace or delete your resume file at any time.
              </li>
            </ul>
          </Card>
        </div>
      </div>

      {!loading ? (
        <div className="mt-6">
          <ResumeMatches refreshKey={resume ? `${resume.name}:${resume.size}` : "none"} />
        </div>
      ) : null}
    </div>
  );
}
