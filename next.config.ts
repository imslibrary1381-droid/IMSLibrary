import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* 🎯 Move it here to the main root level */
  allowedDevOrigins: ['192.168.1.6:3000', '192.168.1.6'],
  
  // Any other options you already have go below...
};

export default nextConfig;