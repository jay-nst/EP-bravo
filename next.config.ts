import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["100.111.49.2", "172.18.128.1", "192.168.1.101"],
  async redirects() {
    return [{ source: '/map', destination: '/pulse', permanent: false }];
  },
};

export default nextConfig;
