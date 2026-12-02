import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  async redirects() {
    return ["/admin", "/employee"].map((source) => ({
      source,
      destination: "/workspace",
      permanent: false,
    }));
  },
};
export default config;
