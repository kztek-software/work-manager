import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bắt buộc cho Docker image: sinh ra .next/standalone (server.js + node_modules
  // đã được trace) mà Dockerfile stage `runner` copy vào image production.
  output: "standalone",

  // Ẩn dev indicator badge (nút tròn N) để không che khuất bottom navigation trên mobile
  devIndicators: false,

  // Cho phép kết nối WebSocket HMR và truy cập từ mọi máy trong mạng nội bộ (LAN / Wi-Fi)
  allowedDevOrigins: [
    "localhost",
    "localhost:3000",
    "127.0.0.1",
    "127.0.0.1:3000",
    "192.168.21.48",
    "192.168.21.48:3000",
    "192.168.*",
    "10.*",
    "172.16.*",
    "*.local",
    "*.lan",
  ],

  // Tệp người dùng upload được phục vụ qua route handler (đọc trực tiếp từ đĩa) — bản build production
  // chỉ phục vụ tệp có trong public/ lúc khởi động nên tệp upload sau đó sẽ 404 nếu dùng static.
  async rewrites() {
    return {
      beforeFiles: [{ source: "/uploads/:name", destination: "/api/uploads/:name" }],
      afterFiles: [],
      fallback: [],
    };
  },

  // Cấu hình security headers nghiêm ngặt cho tệp tĩnh tải lên chống thực thi mã / XSS / sniffing
  // Cho phép SAMEORIGIN để nhúng xem trước PDF/tài liệu ngay trong ứng dụng; CSP chi tiết theo MIME được đặt tại /api/uploads/[name]
  // Vùng cách ly cổng khách hàng công khai (/uploads/portal-quarantine/*) bắt buộc khóa cứng CSP sandbox + DENY iframe
  async headers() {
    return [
      {
        source: "/uploads/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/uploads/portal-quarantine/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; sandbox" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
