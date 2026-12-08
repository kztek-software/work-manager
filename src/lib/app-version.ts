// Giá trị được nhúng lúc build từ next.config.ts (package.json version + ngày build yyMMdd).
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";
