/** @type {import('next').NextConfig} */
const nextConfig = {
  compress: true,
  experimental: {
    serverActions: { allowedOrigins: ['localhost:3000'] },
  },
  async headers() {
    return [
      {
        source: '/api/user/cars',
        headers: [{ key: 'Cache-Control', value: 'private, max-age=300, stale-while-revalidate=600' }],
      },
      {
        source: '/api/user/session',
        headers: [{ key: 'Cache-Control', value: 'private, max-age=60' }],
      },
    ];
  },
};

module.exports = nextConfig;