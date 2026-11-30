import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The app is fully dynamic (live weather + saved showings), so nothing here
  // needs build-time configuration. Keys and URLs come from env vars at runtime.
};

export default nextConfig;
