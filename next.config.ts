import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  async headers() {
    return [
      {
        // Apply these headers to all routes in your app.
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            // Allow framing from systeme.io and its subdomains
            value: 'frame-ancestors https://*.systeme.io',
          },
          // It's often recommended to remove X-Frame-Options when using CSP frame-ancestors
          // as it is a more modern and flexible standard. However, if you need to support
          // older browsers, you might leave it. For this case, we will rely on CSP.
        ],
      },
    ];
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
