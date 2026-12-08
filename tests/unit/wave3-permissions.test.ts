import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  ALL_PERMISSION_KEYS,
  DEFAULT_ROLE_PRESETS,
  GLOBAL_ROLE_ONLY_PERMISSIONS,
  PERMISSION_CATEGORIES,
  SECURITY_PERMISSION_KEYS,
  isSystemLevelPermission,
} from "@/lib/permissions";

const NEW_CATEGORIES = ["portfolio", "automations", "security", "timesheet", "docs", "ai"] as const;

const EXPECTED_NEW_KEYS = [
  "portfolio.view",
  "portfolio.manage_okrs",
  "portfolio.export",
  "automations.view",
  "automations.manage",
  "security.manage_sso",
  "security.view_audit",
  "security.remote_wipe",
  "timesheet.log",
  "timesheet.approve",
  "docs.view",
  "docs.edit",
  "docs.publish_kb",
  "ai.use",
] as const;

function getPresetPermissions(roleKey: string): Set<string> {
  const preset = DEFAULT_ROLE_PRESETS.find((r) => r.key === roleKey);
  if (!preset) throw new Error(`Preset ${roleKey} not found`);
  return new Set(preset.permissions);
}

describe("Wave 1-3 RBAC Permission Matrix (permissions.ts)", () => {
  it("contains all 6 new categories and 14 new permission keys with no duplicates", () => {
    const categoryIds = PERMISSION_CATEGORIES.map((c) => c.id);
    for (const id of NEW_CATEGORIES) {
      expect(categoryIds).toContain(id);
      const cat = PERMISSION_CATEGORIES.find((c) => c.id === id)!;
      expect(cat.name.trim().length).toBeGreaterThan(5);
      expect(cat.description.trim().length).toBeGreaterThan(10);
      expect(cat.permissions.length).toBeGreaterThan(0);
    }

    for (const key of EXPECTED_NEW_KEYS) {
      expect(ALL_PERMISSION_KEYS).toContain(key);
    }

    const uniqueKeys = new Set(ALL_PERMISSION_KEYS);
    expect(uniqueKeys.size).toBe(ALL_PERMISSION_KEYS.length);
  });

  it("marks security.* permissions as system-level and global-role-only", () => {
    expect(SECURITY_PERMISSION_KEYS).toEqual([
      "security.manage_sso",
      "security.view_audit",
      "security.remote_wipe",
    ]);

    for (const key of SECURITY_PERMISSION_KEYS) {
      expect(isSystemLevelPermission(key)).toBe(true);
      expect(GLOBAL_ROLE_ONLY_PERMISSIONS).toContain(key);
    }

    // Non-system permissions remain project/workspace-scoped
    expect(isSystemLevelPermission("portfolio.view")).toBe(false);
    expect(isSystemLevelPermission("automations.manage")).toBe(false);
    expect(isSystemLevelPermission("timesheet.log")).toBe(false);
    expect(isSystemLevelPermission("timesheet.approve")).toBe(false);
    expect(isSystemLevelPermission("docs.edit")).toBe(false);
    expect(isSystemLevelPermission("ai.use")).toBe(false);
  });

  it("grants ADMIN 100% of ALL_PERMISSION_KEYS including all new Wave 1-3 permissions", () => {
    const adminPerms = getPresetPermissions("ADMIN");
    expect(adminPerms.size).toBe(ALL_PERMISSION_KEYS.length);
    for (const key of EXPECTED_NEW_KEYS) {
      expect(adminPerms.has(key)).toBe(true);
    }
  });

  it("grants OWNER and DEPT_LEAD portfolio/automations/timesheet/docs/ai but excludes security.*", () => {
    for (const roleKey of ["OWNER", "DEPT_LEAD"]) {
      const perms = getPresetPermissions(roleKey);
      for (const expected of [
        "portfolio.view",
        "portfolio.manage_okrs",
        "portfolio.export",
        "automations.view",
        "automations.manage",
        "timesheet.log",
        "timesheet.approve",
        "docs.view",
        "docs.edit",
        "docs.publish_kb",
        "ai.use",
      ]) {
        expect(perms.has(expected), `${roleKey} should have ${expected}`).toBe(true);
      }
      for (const secKey of SECURITY_PERMISSION_KEYS) {
        expect(perms.has(secKey), `${roleKey} must NOT have ${secKey}`).toBe(false);
      }
    }
  });

  it("grants TECH_LEAD expected operational & review permissions without security.* or OKR admin", () => {
    const perms = getPresetPermissions("TECH_LEAD");
    for (const expected of [
      "portfolio.view",
      "automations.view",
      "automations.manage",
      "timesheet.log",
      "timesheet.approve",
      "docs.view",
      "docs.edit",
      "ai.use",
    ]) {
      expect(perms.has(expected)).toBe(true);
    }
    for (const denied of [
      "portfolio.manage_okrs",
      "portfolio.export",
      "docs.publish_kb",
      ...SECURITY_PERMISSION_KEYS,
    ]) {
      expect(perms.has(denied)).toBe(false);
    }
  });

  it("grants DEVELOPER, MEMBER, TESTER only timesheet.log, docs.view, docs.edit, ai.use", () => {
    for (const roleKey of ["DEVELOPER", "MEMBER", "TESTER"]) {
      const perms = getPresetPermissions(roleKey);
      for (const expected of ["timesheet.log", "docs.view", "docs.edit", "ai.use"]) {
        expect(perms.has(expected), `${roleKey} should have ${expected}`).toBe(true);
      }
      for (const denied of [
        "portfolio.view",
        "portfolio.manage_okrs",
        "portfolio.export",
        "automations.view",
        "automations.manage",
        "timesheet.approve",
        "docs.publish_kb",
        ...SECURITY_PERMISSION_KEYS,
      ]) {
        expect(perms.has(denied), `${roleKey} must NOT have ${denied}`).toBe(false);
      }
    }
  });

  it("restricts VIEWER to docs.view only among new Wave 1-3 permissions", () => {
    const perms = getPresetPermissions("VIEWER");
    expect(perms.has("docs.view")).toBe(true);
    for (const key of EXPECTED_NEW_KEYS) {
      if (key === "docs.view") continue;
      expect(perms.has(key), `VIEWER must NOT have ${key}`).toBe(false);
    }
  });

  it("keeps sidebar-nav.tsx and security-center-view.tsx strictly under 280 lines", () => {
    const sidebarLines = fs
      .readFileSync(path.resolve(process.cwd(), "src/components/shell/sidebar-nav.tsx"), "utf8")
      .split(/\r?\n/).length;
    const securityLines = fs
      .readFileSync(path.resolve(process.cwd(), "src/components/security/security-center-view.tsx"), "utf8")
      .split(/\r?\n/).length;

    expect(sidebarLines).toBeLessThan(280);
    expect(securityLines).toBeLessThan(280);
  });
});
