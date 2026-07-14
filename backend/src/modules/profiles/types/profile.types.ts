export enum ProfileVisibilityValue {
  PUBLIC = 'PUBLIC',
  CAMPUS_ONLY = 'CAMPUS_ONLY',
  PRIVATE = 'PRIVATE',
}

export interface ProfileEntity {
  id: string;
  userId: string;
  collegeName?: string | null;
  universityName?: string | null;
  campusName?: string | null;
  department?: string | null;
  course?: string | null;
  branch?: string | null;
  year?: number | null;
  semester?: number | null;
  rollNumber?: string | null;
  graduationYear?: number | null;
  bio?: string | null;
  skills: string[];
  interests: string[];
  socialLinks?: Record<string, unknown> | null;
  visibility: ProfileVisibilityValue;
  avatarMediaId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}
