/**
 * Frontend meneruskan semua panggilan `/api/*` ke backend FastAPI.
 * Ubah BACKEND_URL (atau NEXT_PUBLIC_API_URL) di .env jika backend berjalan di alamat lain.
 * @type {import('next').NextConfig}
 */
const backendUrl = (
  process.env.BACKEND_URL ||
  process.env.SANDILOKAL_BACKEND_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
