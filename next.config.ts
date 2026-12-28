import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 같은 와이파이의 폰에서 개발 서버를 열 수 있게 한다. 개발 모드에만 적용된다.
  allowedDevOrigins: ["192.168.*.*"],
  cacheComponents: true,
  partialPrefetching: true,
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
