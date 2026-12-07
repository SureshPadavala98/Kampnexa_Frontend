import { api } from "@/lib/apiClient";
import type {
  CollegeVerificationResponse,
  ProfileUpdatePayload,
  Skill,
  StudentProfileData,
} from "@/types/student";
import { setState } from "./store";

/** Fetch current authenticated student's profile. */
export async function getStudentProfile(): Promise<StudentProfileData> {
  const res = await api.get<{ success: boolean; profile: StudentProfileData }>("/student/profile/");
  const p = res.profile;

  // Synchronize with reactive client store
  setState({
    collegeId: p.college?.id || null,
    college: p.college || null,
    verification: p.college_verification_status || null,
    profile: {
      fullName: p.full_name,
      course: p.course,
      year: p.academic_year,
      graduationYear: p.graduation_year ? String(p.graduation_year) : "",
      skills: p.skills.map((s) => s.name),
      contactEmail: p.contact_email || p.email || "",
      contactPhone: p.contact_phone || "",
      showEmail: p.is_contact_email_public,
      showPhone: p.is_contact_phone_public,
    },
  });

  return p;
}

/** Update student profile fields (course, year, skills, contact). */
export async function updateStudentProfile(
  payload: ProfileUpdatePayload,
): Promise<StudentProfileData> {
  const res = await api.put<{
    success: boolean;
    message: string;
    profile: StudentProfileData;
  }>("/student/profile/", payload);
  const p = res.profile;

  setState({
    collegeId: p.college?.id || null,
    college: p.college || null,
    verification: p.college_verification_status || null,
    profile: {
      fullName: p.full_name,
      course: p.course,
      year: p.academic_year,
      graduationYear: p.graduation_year ? String(p.graduation_year) : "",
      skills: p.skills.map((s) => s.name),
      contactEmail: p.contact_email || p.email || "",
      contactPhone: p.contact_phone || "",
      showEmail: p.is_contact_email_public,
      showPhone: p.is_contact_phone_public,
    },
  });

  return p;
}

/** Send a 6-digit OTP to the given email to verify the student's college. */
export async function sendCollegeVerificationOtp(
  collegeId: string,
  email: string,
): Promise<{ success: boolean; message: string; dev_otp?: string }> {
  return await api.post<{ success: boolean; message: string; dev_otp?: string }>(
    "/student/verify-college/send-otp/",
    {
      college_id: collegeId,
      email: email.trim().toLowerCase(),
    },
  );
}

/** Verify 6-digit OTP code to confirm college affiliation. */
export async function verifyCollegeOtp(
  collegeId: string,
  email: string,
  otp: string,
): Promise<CollegeVerificationResponse> {
  const res = await api.post<CollegeVerificationResponse>(
    "/student/verify-college/verify-otp/",
    {
      college_id: collegeId,
      email: email.trim().toLowerCase(),
      otp: otp.trim(),
    },
  );

  setState({
    collegeId: res.college.id,
    college: res.college,
    verification: res.verification_status,
  });

  return res;
}

/** Submit a request to verify college affiliation (manual or note-based). */
export async function submitCollegeVerification(
  collegeId: string,
  verificationNotes = "",
): Promise<CollegeVerificationResponse> {
  const res = await api.post<CollegeVerificationResponse>("/student/verify-college/", {
    college_id: collegeId,
    verification_notes: verificationNotes,
  });

  setState({
    collegeId: res.college.id,
    college: res.college,
    verification: res.verification_status,
  });

  return res;
}

/** List all active skills with optional keyword search. */
export async function getSkills(search = ""): Promise<Skill[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  const res = await api.get<{ success: boolean; results: Skill[] }>(`/student/skills/${query}`);
  return res.results || [];
}

/** Create or retrieve a skill by name. */
export async function createSkill(name: string): Promise<Skill> {
  const res = await api.post<{ success: boolean; skill: Skill }>("/student/skills/", {
    name: name.trim(),
  });
  return res.skill;
}
