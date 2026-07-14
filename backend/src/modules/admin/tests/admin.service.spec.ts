import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '@/database/prisma.service';
import { AuditService } from '@/modules/auth/services/audit.service';
import { AdminService } from '../services/admin.service';

describe('AdminService', () => {
  let service: AdminService;
  const prisma = {
    client: {
      user: { count: jest.fn() },
      report: { count: jest.fn() },
      lostItem: { count: jest.fn() },
      marketplaceListing: { count: jest.fn() },
      event: { count: jest.fn() },
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.client.user.count.mockResolvedValueOnce(10).mockResolvedValueOnce(8);
    prisma.client.report.count.mockResolvedValue(2);
    prisma.client.lostItem.count.mockResolvedValue(3);
    prisma.client.marketplaceListing.count.mockResolvedValue(4);
    prisma.client.event.count.mockResolvedValue(5);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { log: jest.fn() } },
      ],
    }).compile();

    service = module.get(AdminService);
  });

  it('returns dashboard metrics', async () => {
    const result = await service.dashboard();

    expect(result.users.total).toBe(10);
    expect(result.users.active).toBe(8);
    expect(result.moderation.pendingReports).toBe(2);
  });
});
