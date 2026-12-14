import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
allowedDevOrigins: ["192.168.56.1"],  
};

export default nextConfig;
