import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Data is read from the browser with supabase-js (RLS enforces access), so the
  // server only renders the shell. Cache Components stays off to keep auth simple.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
