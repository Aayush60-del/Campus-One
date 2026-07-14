export class ProfileResponseEntity {
  id: string;
  userId: string;
  fullName?: string;
  username?: string | null;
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
  visibility: string;
  avatar?: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(profile: Record<string, any>) {
    this.id = profile.id;
    this.userId = profile.userId;
    this.fullName = profile.user?.fullName;
    this.username = profile.user?.username;
    this.collegeName = profile.collegeName;
    this.universityName = profile.universityName;
    this.campusName = profile.campusName;
    this.department = profile.department;
    this.course = profile.course;
    this.branch = profile.branch;
    this.year = profile.year;
    this.semester = profile.semester;
    this.rollNumber = profile.rollNumber;
    this.graduationYear = profile.graduationYear;
    this.bio = profile.bio;
    this.skills = profile.skills ?? [];
    this.interests = profile.interests ?? [];
    this.socialLinks = profile.socialLinks;
    this.visibility = profile.visibility;
    this.avatar = profile.avatarMedia
      ? {
          id: profile.avatarMedia.id,
          secureUrl: profile.avatarMedia.secureUrl,
          width: profile.avatarMedia.width,
          height: profile.avatarMedia.height,
        }
      : null;
    this.createdAt = profile.createdAt;
    this.updatedAt = profile.updatedAt;
  }
}
