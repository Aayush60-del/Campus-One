import { ProfilesService } from '../services/profiles.service';
import { ProfileVisibilityValue } from '../types/profile.types';

describe('ProfilesService', () => {
  const profilesRepository = {
    findByUserId: jest.fn(),
    findPublicByUserId: jest.fn(),
    createForUser: jest.fn(),
    upsertForUser: jest.fn(),
    updateAvatar: jest.fn(),
    clearAvatar: jest.fn(),
  };

  const mediaService = {
    uploadImage: jest.fn(),
  };

  const auditService = {
    log: jest.fn(),
  };

  let service: ProfilesService;

  const profile = {
    id: 'profile-id',
    userId: 'user-id',
    collegeName: 'CampusOne University',
    skills: ['TypeScript'],
    interests: [],
    visibility: ProfileVisibilityValue.CAMPUS_ONLY,
    createdAt: new Date(),
    updatedAt: new Date(),
    user: { fullName: 'Ayush Negi', username: 'ayush' },
    avatarMedia: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProfilesService(
      profilesRepository as any,
      mediaService as any,
      auditService as any,
    );
  });

  it('creates an empty profile when authenticated user has no profile yet', async () => {
    profilesRepository.findByUserId.mockResolvedValue(null);
    profilesRepository.createForUser.mockResolvedValue(profile);

    const result = await service.getMe('user-id');

    expect(result.id).toBe('profile-id');
    expect(profilesRepository.createForUser).toHaveBeenCalledWith('user-id');
  });

  it('updates profile fields and writes audit log', async () => {
    profilesRepository.upsertForUser.mockResolvedValue({ ...profile, branch: 'CSE' });

    const result = await service.updateMe({ userId: 'user-id', dto: { branch: 'CSE' } });

    expect(result.branch).toBe('CSE');
    expect(auditService.log).toHaveBeenCalledTimes(1);
  });
});
