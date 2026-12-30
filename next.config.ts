import type { NextConfig } from "next";
import { BRAND } from "./src/lib/brand";
import { movedToNewDomain } from "./src/lib/env";

// Allow images served from the configured Supabase Storage project.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHost = supabaseUrl ? new URL(supabaseUrl) : null;
const isLocalSupabase =
  supabaseHost?.hostname === "127.0.0.1" || supabaseHost?.hostname === "localhost";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

/** Sends every page of one host to the same page on www of another, permanently (308). */
const forward = (from: string, to: string) => ({
  source: "/:path*",
  has: [{ type: "host" as const, value: from }],
  destination: `https://www.${to}/:path*`,
  permanent: true,
});

const nextConfig: NextConfig = {
  // We use the classic (stable) caching model: public pages are rebuilt in the
  // background every few minutes and immediately after an admin edits content.
  cacheComponents: false,
  poweredByHeader: false,
  // Page scripts are normally named after their folder, e.g. "(site)/events/[slug]/page.js".
  // Some networks rewrite the brackets on the way to the server, which then can't find
  // the file and the page doesn't load. Plain names avoid that.
  webpack(config, { dev, isServer }) {
    const original = config.output.filename;
    if (!dev && !isServer && typeof original === "string") {
      config.output.filename = ({ chunk }: { chunk?: { name?: string } }) =>
        chunk?.name ? original.replace("[name]", chunk.name.replace(/[()[\]]/g, "_")) : original;
    }
    return config;
  },
  experimental: {
    serverActions: {
      // Vendor logos and article images are uploaded through Server Actions.
      bodySizeLimit: "6mb",
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      ...(supabaseHost
        ? [
            {
              protocol: supabaseHost.protocol.replace(":", "") as "http" | "https",
              hostname: supabaseHost.hostname,
              port: supabaseHost.port || undefined,
              pathname: "/storage/v1/object/public/**",
            },
          ]
        : []),
    ],
    // Only needed when running Supabase on your own computer for development.
    dangerouslyAllowLocalIP: isLocalSupabase,
  },
  // The site lives on www. Send the bare domains there so Google doesn't index
  // two copies of every page. After the move, the former domain forwards to the
  // new one, so old links, emails and search results keep working.
  async redirects() {
    return [
      forward(BRAND.domain, BRAND.domain),
      ...(movedToNewDomain
        ? [forward(BRAND.formerDomain, BRAND.domain), forward(`www.${BRAND.formerDomain}`, BRAND.domain)]
        : [forward(BRAND.formerDomain, BRAND.formerDomain)]),
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Pictures for the homepage. Rename a file when its picture changes.
      { source: "/scene/:file", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
    ];
  },
};

export default nextConfig;
