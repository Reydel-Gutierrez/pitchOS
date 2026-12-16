import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Let phones and other computers on the home network use the dev server.
  allowedDevOrigins: ["192.168.1.*"],
  partialPrefetching: true,
  // Old Golazo-era URLs keep working.
  async redirects() {
    return [
      { source: "/l/:slug", destination: "/:slug", permanent: true },
      { source: "/l/:slug/:path*", destination: "/:slug/:path*", permanent: true },
    ];
  },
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
