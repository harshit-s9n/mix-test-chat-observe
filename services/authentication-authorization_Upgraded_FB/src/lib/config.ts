import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Configuration schema with environment variable validation
 * Extracted from case management backend
 */

const configSchema = z.object({
  // Database
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid URL'),

  // JWT
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  // Email
  EMAIL_HOST: z.string().min(1, 'EMAIL_HOST is required'),
  EMAIL_PORT: z.string().transform((val) => parseInt(val, 10)),
  EMAIL_USER: z.string().email('EMAIL_USER must be a valid email'),
  EMAIL_PASS: z.string().min(1, 'EMAIL_PASS is required'),
  EMAIL_FROM: z.string().email('EMAIL_FROM must be a valid email'),

  // Application
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  NEXT_PUBLIC_APP_URL: z.string().url('NEXT_PUBLIC_APP_URL must be a valid URL'),
  PORT: z.string().default('3000'),

  // Redis (optional)
  REDIS_URL: z.string().optional(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.string().default('6379'),
  REDIS_PASSWORD: z.string().optional(),

  // Cookie configuration
  COOKIE_DOMAIN: z.string().optional(),

  // Password Hashing
  BCRYPT_ROUNDS: z
    .string()
    .transform((val) => parseInt(val, 10))
    .default('12'),

  // Feature Bus
  FEATURE_BUS_URL: z.string().url().default('http://localhost:4000'),
});

type Config = z.infer<typeof configSchema>;

function validateConfig(): Config {
  try {
    return configSchema.parse(process.env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('❌ Configuration validation failed:');
      error.errors.forEach((err) => {
        console.error(`  - ${err.path.join('.')}: ${err.message}`);
      });
    }
    throw new Error('Invalid configuration');
  }
}

export const config = validateConfig();

// Export commonly used values
export const DATABASE_URL = config.DATABASE_URL;
export const JWT_SECRET = config.JWT_SECRET;
export const JWT_REFRESH_SECRET = config.JWT_REFRESH_SECRET;
export const JWT_EXPIRY = config.JWT_EXPIRY;
export const JWT_REFRESH_EXPIRY = config.JWT_REFRESH_EXPIRY;
export const IS_PRODUCTION = config.NODE_ENV === 'production';
export const PORT = parseInt(config.PORT);
