import 'dotenv/config';
import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import helmet from 'helmet';
import { AppModule, WEB_DIST } from './app.module';
import { loadEnv } from './config/env';

async function bootstrap() {
  const env = loadEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: env.nodeEnv === 'production' ? ['log', 'warn', 'error'] : undefined,
  });
  // Railway sits behind a proxy: trust it so client IPs in the audit log are real.
  app.set('trust proxy', 1);
  app.setGlobalPrefix('api');
  // Gzip responses: the web app's code and fonts shrink to about a third.
  app.use(compression());
  app.enableShutdownHooks();
  app.use(
    helmet({
      // The web app is a static Expo export; allow its own scripts, fonts and images.
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.enableCors({ origin: env.corsOrigins.length ? env.corsOrigins : false, credentials: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('KHS API')
    .setDescription('Kurdistan Health System. Demo data only on this server.')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));

  await app.listen(env.port, '0.0.0.0');
  const log = new Logger('KHS');
  log.log(`API listening on port ${env.port} (docs at /api/docs)`);
  log.log(WEB_DIST ? `Serving web app from ${WEB_DIST}` : 'Web app not built: only the API is served');
  if (env.demoMode) log.warn('DEMO_MODE is on: fixed sign-in codes, mock payments. Use made-up data only.');
}

void bootstrap();
