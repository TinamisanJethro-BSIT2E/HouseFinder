import { ConfigService } from '@nestjs/config';

export const JWT_EXPIRES_IN_SECONDS = 3600;
const TEST_JWT_SECRET = 'housefinder-test-only-secret-not-for-production';

export function getJwtSecret(config: ConfigService): string {
  if (config.get<string>('NODE_ENV') === 'test') {
    return TEST_JWT_SECRET;
  }

  const secret = config.getOrThrow<string>('JWT_SECRET');
  if (
    Buffer.byteLength(secret, 'utf8') < 32 ||
    secret.includes('replace_with')
  ) {
    throw new Error(
      'JWT_SECRET must be a locally generated secret of at least 32 bytes.',
    );
  }

  return secret;
}
