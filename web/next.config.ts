import { loadEnvConfig } from "@next/env";
import path from "path";
import type { NextConfig } from "next";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* Load web/.env* even when process.cwd() is the monorepo root (or another folder). */
loadEnvConfig(__dirname);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

const nextConfig: NextConfig = {
  /* Monorepo: parent lockfile at repo root */
  outputFileTracingRoot: path.join(__dirname, ".."),
  /* So client bundles see Supabase if you only copied EXPO_PUBLIC_* from mobile/.env */
  env: {
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnon,
  },
};

export default nextConfig;
