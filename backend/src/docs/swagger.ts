import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication, configService: ConfigService): void {
  const swaggerConfig = new DocumentBuilder()
    .setTitle(configService.get<string>('swagger.title') ?? 'CampusOne API')
    .setDescription(
      configService.get<string>('swagger.description') ??
        'Production backend API for CampusOne college super app.',
    )
    .setVersion(configService.get<string>('swagger.version') ?? '1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(configService.get<string>('swagger.path') ?? 'api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
}
