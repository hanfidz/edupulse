export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  LOCKER: R2Bucket;
  SESSION_SECRET?: string;
  ADMIN_PROVISION_SECRET?: string;
  ENVIRONMENT?: string;
  APP_NAME?: string;
}

export interface AuthUser {
  id: string;
  full_name: string;
  email: string;
  role: 'student' | 'admin';
  status: 'active' | 'inactive';
  institution: string;
  programme: string;
  current_semester: string;
  academic_year: string;
  currency: string;
  timezone: string;
  onboarding_completed: number;
  created_at: string;
}

export type AppVariables = {
  user: AuthUser;
};
