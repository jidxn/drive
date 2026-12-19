import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { canAssignRole, isRoleName, PERMISSION_KEYS, ROLE_PERMISSIONS } from "../src/shared/authz/permissions";
import { safeRedirect } from "../src/shared/lib/safe-redirect";

describe("authz role & permission matrix", () => {
  it("grants Owner every single permission", () => {
    for (const key of PERMISSION_KEYS) {
      assert.ok(ROLE_PERMISSIONS.Owner.includes(key), `Owner missing ${key}`);
    }
  });

  it("withholds billing.manage from Admin and all non-Owner roles", () => {
    assert.ok(!ROLE_PERMISSIONS.Admin.includes("billing.manage"));
    assert.ok(!ROLE_PERMISSIONS.Manager.includes("billing.manage"));
    assert.ok(!ROLE_PERMISSIONS.Cashier.includes("billing.manage"));
    assert.ok(!ROLE_PERMISSIONS.Technician.includes("billing.manage"));
    assert.ok(!ROLE_PERMISSIONS.Viewer.includes("billing.manage"));
  });

  it("only allows Owners to assign the Owner role", () => {
    assert.equal(canAssignRole("Owner", "Owner"), true);
    assert.equal(canAssignRole("Admin", "Owner"), false);
    assert.equal(canAssignRole("Admin", "Manager"), true);
    assert.equal(isRoleName("Cashier"), true);
    assert.equal(isRoleName("SuperAdmin"), false);
  });
});

describe("safeRedirect", () => {
  it("allows same-site relative paths with query and hash", () => {
    assert.equal(safeRedirect("/admin/orders?status=pending#top"), "/admin/orders?status=pending#top");
    assert.equal(safeRedirect("/shop/checkout"), "/shop/checkout");
  });

  it("blocks external URLs, protocol-relative URLs, and backslash tricks", () => {
    assert.equal(safeRedirect("https://evil.example/phish"), "/account");
    assert.equal(safeRedirect("//evil.example/x"), "/account");
    assert.equal(safeRedirect("/\\evil.example/x"), "/account");
    assert.equal(safeRedirect("javascript:alert(1)"), "/account");
    assert.equal(safeRedirect(null, "/shop"), "/shop");
  });
});
