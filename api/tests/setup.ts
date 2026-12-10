process.env.NODE_ENV = "test";
process.env.LOG_LEVEL = "silent";
process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/railway_test";
process.env.BETTER_AUTH_SECRET ??= "test-secret-0123456789abcdef0123456789abcdef";
process.env.BETTER_AUTH_URL ??= "http://localhost:4000";
process.env.TRUSTED_ORIGINS ??= "http://localhost:3000,http://localhost:4000";
