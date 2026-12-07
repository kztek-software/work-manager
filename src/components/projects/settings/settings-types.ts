export type SettingsTabId =
  | "smtp"
  | "branding"
  | "notifications"
  | "zalo"
  | "discord"
  | "diagnostics";

export type SystemConfigState = {
  smtp: {
    host: string;
    port: number;
    user: string;
    pass: string;
    secure: boolean;
    from: string;
    fromName: string;
  };
  branding: {
    systemName: string;
    companyName: string;
    hotline: string;
    supportEmail: string;
    website: string;
    appUrl: string;
  };
  notifications: {
    notifyOnAssign: boolean;
    notifyOnStatusChange: boolean;
    notifyOnComment: boolean;
    enableRealtimeSse: boolean;
  };
  zalo: {
    enabled: boolean;
    appId: string;
    appSecret: string;
    oaId: string;
    oaSecretKey: string;
    accessToken: string;
    refreshToken: string;
    tokenExpiresAt: string | null;
    znsTemplateId: string;
    notifyOnAssign: boolean;
    notifyOnStatusChange: boolean;
    notifyOnComment: boolean;
  };
  discord: {
    enabled: boolean;
    clientId: string;
    clientSecret: string;
    botToken: string;
    webhookUrl: string;
    notifyOnAssign: boolean;
    notifyOnStatusChange: boolean;
    notifyOnComment: boolean;
    webhookOnAssign: boolean;
    webhookOnStatusChange: boolean;
    webhookOnComment: boolean;
  };
  updatedAt?: string;
  updatedBy?: string;
};

export const DEFAULT_SYSTEM_CONFIG: SystemConfigState = {
  smtp: {
    host: "",
    port: 587,
    user: "",
    pass: "",
    secure: false,
    from: "no-reply@kztek.net",
    fromName: "KZTEK Work Management",
  },
  branding: {
    systemName: "KZTEK Work Management",
    companyName: "CÔNG TY CỔ PHẦN CÔNG NGHỆ KZTEK",
    hotline: "024 3782 2288",
    supportEmail: "support@kztek.net",
    website: "https://kztek.net",
    appUrl: "http://localhost:3000",
  },
  notifications: {
    notifyOnAssign: true,
    notifyOnStatusChange: true,
    notifyOnComment: true,
    enableRealtimeSse: true,
  },
  zalo: {
    enabled: false,
    appId: "",
    appSecret: "",
    oaId: "",
    oaSecretKey: "",
    accessToken: "",
    refreshToken: "",
    tokenExpiresAt: null,
    znsTemplateId: "",
    notifyOnAssign: false,
    notifyOnStatusChange: false,
    notifyOnComment: false,
  },
  discord: {
    enabled: false,
    clientId: "",
    clientSecret: "",
    botToken: "",
    webhookUrl: "",
    notifyOnAssign: false,
    notifyOnStatusChange: false,
    notifyOnComment: false,
    webhookOnAssign: false,
    webhookOnStatusChange: false,
    webhookOnComment: false,
  },
};
