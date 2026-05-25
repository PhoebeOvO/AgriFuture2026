export const USER_ROLES = ["inspector", "producer", "distributor", "consumer"] as const;

export type UserRole = (typeof USER_ROLES)[number];

/** 检测方 / 生产方 / 流通方 / 消费方 — keys stored in MongoDB */
export const ROLE_LABELS: Record<UserRole, { zh: string; en: string }> = {
  inspector: { zh: "检测方", en: "Inspector" },
  producer: { zh: "生产方", en: "Producer" },
  distributor: { zh: "流通方", en: "Distributor" },
  consumer: { zh: "消费方", en: "Consumer" },
};

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (USER_ROLES as readonly string[]).includes(value);
}
