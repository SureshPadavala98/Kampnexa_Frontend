export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email: string | null;
  phone_number: string | null;
  role: "STUDENT" | "EMPLOYER" | "ADMIN";
  gender?: string | null;
  date_of_birth?: string | null;
  profile_pic?: string | null;
  is_logged_in?: boolean;
  company_name?: string | null;
  created_at: string;
}

export interface LoginPayload {
  login: string;
  password: string;
}

export interface RegisterPayload {
  username?: string;
  name: string;
  email: string;
  phone_number?: string;
  password: string;
  password_confirm: string;
  /** Code from /auth/signup/send-otp/. */
  otp_code: string;
  role?: "STUDENT" | "EMPLOYER";
  company_name?: string;
  company_website?: string;
}

export interface SendOtpPayload {
  email: string;
  role?: "STUDENT" | "EMPLOYER";
  name?: string;
  phone_number?: string;
  password?: string;
  password_confirm?: string;
  company_name?: string;
  company_website?: string;
}

export interface SendOtpResponse {
  success: boolean;
  message: string;
  dev_otp?: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp_code: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  tokens: AuthTokens;
  user: AuthUser;
}

export interface ApiErrorResponse {
  success?: boolean;
  message?: string;
  errors?: Record<string, string[] | string>;
  detail?: string;
  /** e.g. "profile_incomplete" when selling/applying needs a 100% profile. */
  code?: string;
  missing_fields?: string[];
  profile_completion_percentage?: number;
  external_apply_url?: string;
}
