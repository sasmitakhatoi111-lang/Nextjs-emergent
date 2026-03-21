/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  async redirects() {
    return [
      // Redirect old question URLs to new /q/ format
      {
        source: '/questions/:slug',
        destination: '/q/:slug',
        permanent: true,
      },
      // Redirect old topic URLs to new /t/ format
      {
        source: '/topics/:slug',
        destination: '/t/:slug',
        permanent: true,
      },
      // Redirect old profile URLs to new /u/ format
      {
        source: '/profile/:username',
        destination: '/u/:username',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
