import "dotenv/config";

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export const env = {
  isProduction: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: required("CORS_ORIGIN", "http://localhost:5173"),
  db: {
    host: required("DB_HOST", "127.0.0.1"),
    port: Number(process.env.DB_PORT ?? 3306),
    user: required("DB_USER", "pos"),
    password: required("DB_PASSWORD", "pos"),
    database: required("DB_NAME", "pos"),
    // Hosted MySQL (Aiven, TiDB Cloud, etc.) needs TLS: set DB_SSL=true.
    // DB_SSL_CA optionally holds the provider's CA certificate (PEM text).
    ssl: /^(1|true|yes)$/i.test(process.env.DB_SSL ?? "")
      ? { minVersion: "TLSv1.2", rejectUnauthorized: true, ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n") } : {}) }
      : undefined,
    // Without TLS, MySQL 8 sends a key the driver can't verify. That's fine on
    // this machine, where nobody sits in between; anywhere else, use DB_SSL.
    allowPublicKeyRetrieval: ["localhost", "127.0.0.1", "::1"].includes(process.env.DB_HOST ?? "localhost")
  },
  // Optional: without a key only the AI features are unavailable.
  groq: {
    apiKey: process.env.GROQ_API_KEY ?? "",
    model: process.env.GROQ_MODEL ?? "openai/gpt-oss-120b"
  },
  jwt: {
    // If unset, bootstrap() generates them once and keeps them in the database.
    accessSecret: process.env.JWT_SECRET ?? "",
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? "",
    accessTtl: process.env.ACCESS_TOKEN_TTL ?? "15m",
    refreshTtl: process.env.REFRESH_TOKEN_TTL ?? "7d"
  }
};
