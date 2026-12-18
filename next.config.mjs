/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Title and description belong in the head for every reader: link previews and some crawlers never look into the body.
  htmlLimitedBots: /.*/,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // Higgsfield-CDN, bis die Medien via `npm run fetch-media` lokal liegen
      { protocol: "https", hostname: "d8j0ntlcm91z4.cloudfront.net" },
    ],
  },
};

export default nextConfig;
