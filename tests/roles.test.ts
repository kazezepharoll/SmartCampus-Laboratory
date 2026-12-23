import { test } from "node:test";
import assert from "node:assert/strict";
import { assignableRoles, can, canEditPerson, canEditProject, type Actor } from "../src/lib/roles";

const actor = (id: number, role: Actor["role"], teamId: number | null = null): Actor => ({ id, role, teamId });

test("only the director approves proposals", () => {
  assert.equal(can("director", "proposals.approve"), true);
  assert.equal(can("team_manager", "proposals.approve"), false);
  assert.equal(can("administrator", "proposals.approve"), false);
});

test("nobody can hand out a role above their own reach", () => {
  assert.ok(!assignableRoles("director").includes("administrator"));
  assert.ok(!assignableRoles("director").includes("director"));
  assert.deepEqual(assignableRoles("team_manager"), ["researcher"]);
  assert.deepEqual(assignableRoles("researcher"), []);
});

test("team managers edit researchers in their own team only", () => {
  const manager = actor(1, "team_manager", 5);
  assert.equal(canEditPerson(manager, actor(2, "researcher", 5)), true);
  assert.equal(canEditPerson(manager, actor(3, "researcher", 6)), false);
  assert.equal(canEditPerson(actor(1, "team_manager"), actor(2, "researcher")), false);
  assert.equal(canEditPerson(actor(1, "administrator"), actor(1, "administrator")), false);
});

test("project editing follows team and lead", () => {
  const project = { teamId: 5, leadId: 9 };
  assert.equal(canEditProject(actor(9, "researcher", 6), project), true);
  assert.equal(canEditProject(actor(8, "researcher", 5), project), false);
  assert.equal(canEditProject(actor(7, "team_manager", 6), project), false);
  assert.equal(canEditProject(actor(7, "team_manager"), { teamId: null, leadId: null }), false);
});
