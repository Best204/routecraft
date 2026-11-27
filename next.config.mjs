/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  cleanDistDir: false,
  experimental: {
    cpus: 1,
    agentUpgrade: "security",
  },
};

export default nextConfig;
