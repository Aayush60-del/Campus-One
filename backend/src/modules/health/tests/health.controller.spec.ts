import { ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../health.controller';
import { HealthService } from '../health.service';

describe('HealthController', () => {
  let controller: HealthController;

  const healthServiceMock = {
    getHealth: jest.fn().mockReturnValue({ status: 'ok' }),
    getLiveness: jest.fn().mockReturnValue({ status: 'alive' }),
    getReadiness: jest.fn().mockResolvedValue({
      status: 'ready',
      checks: {
        database: { status: 'up', latencyMs: 1 },
        redis: { status: 'up', latencyMs: 1 },
      },
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: HealthService, useValue: healthServiceMock }],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should return health status', () => {
    expect(controller.getHealth()).toEqual({ status: 'ok' });
  });

  it('should return liveness status', () => {
    expect(controller.getLiveness()).toEqual({ status: 'alive' });
  });

  it('should return readiness status', async () => {
    await expect(controller.getReadiness()).resolves.toMatchObject({ status: 'ready' });
  });

  it('should throw when service is not ready', async () => {
    healthServiceMock.getReadiness.mockResolvedValueOnce({ status: 'not_ready' });

    await expect(controller.getReadiness()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
