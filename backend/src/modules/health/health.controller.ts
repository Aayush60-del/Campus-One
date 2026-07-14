import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { HealthService, ReadinessHealth } from './health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Basic API health check' })
  @ApiOkResponse({ description: 'API is reachable' })
  getHealth(): Record<string, unknown> {
    return this.healthService.getHealth();
  }

  @Get('liveness')
  @ApiOperation({ summary: 'Container liveness check' })
  @ApiOkResponse({ description: 'Application process is alive' })
  getLiveness(): Record<string, unknown> {
    return this.healthService.getLiveness();
  }

  @Get('readiness')
  @ApiOperation({ summary: 'Dependency readiness check' })
  @ApiOkResponse({ description: 'Application dependencies are ready' })
  @ApiServiceUnavailableResponse({ description: 'One or more dependencies are unavailable' })
  async getReadiness(): Promise<ReadinessHealth> {
    const readiness = await this.healthService.getReadiness();

    if (readiness.status !== 'ready') {
      throw new ServiceUnavailableException({
        message: 'Service is not ready',
        details: readiness,
      });
    }

    return readiness;
  }
}
