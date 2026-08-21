import path from 'node:path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // This project sits under a folder that has a lockfile above it; pin the root
  // so Next does not walk up and pick the wrong workspace.
  outputFileTracingRoot: path.resolve(process.cwd()),
  images: { remotePatterns: [{ protocol: 'https', hostname: '**' }] },
};

export default nextConfig;
