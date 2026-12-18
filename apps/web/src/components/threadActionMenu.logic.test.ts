import { describe, expect, it } from "vite-plus/test";
import { EnvironmentId, ProjectId } from "@t3tools/contracts";

import {
  buildThreadActionMenuItems,
  threadFolderDestinations,
  type ThreadActionMenuState,
} from "./threadActionMenu.logic";

const baseState: ThreadActionMenuState = {
  canOperate: true,
  branch: null,
  projectFilter: null,
  isPinned: false,
  isSettled: false,
  autoSettleEnabled: true,
  isSnoozed: false,
  canSnoozeNow: true,
  isRegeneratingTitle: false,
  isRunning: false,
  supports: {
    settlement: true,
    autoSettleOptOut: true,
    snooze: true,
    pinning: true,
    titleRegeneration: true,
  },
  snoozePresets: [
    { id: "hour", label: "In 1 hour", whenLabel: "3:00 PM", snoozedUntil: "2026-08-07T15:00:00Z" },
  ],
};

describe("buildThreadActionMenuItems", () => {
  it("offers live folders in the chat's environment including its original project", () => {
    const environmentId = EnvironmentId.make("local");
    const projectId = ProjectId.make("origin");
    const folderProjectId = ProjectId.make("current");
    const projects = [
      { environmentId, id: projectId, title: "Original", workspaceRoot: "/original" },
      { environmentId, id: folderProjectId, title: "Current", workspaceRoot: "/current" },
      {
        environmentId,
        id: ProjectId.make("closed"),
        title: "Archived",
        workspaceRoot: "/closed",
        archivedAt: "2026-08-01T00:00:00Z",
      },
      {
        environmentId: EnvironmentId.make("remote"),
        id: ProjectId.make("target"),
        title: "Remote",
        workspaceRoot: "/remote",
      },
    ];
    const folders = threadFolderDestinations(
      { environmentId, projectId, folderProjectId },
      projects,
    );
    expect(folders.map((folder) => folder.id)).toEqual(["move-folder:origin"]);
    expect(
      buildThreadActionMenuItems({
        ...baseState,
        canOperate: false,
        folderDestinations: folders,
      }).find((item) => item.id === "move-folder"),
    ).toMatchObject({
      disabled: true,
      children: [{ id: "move-folder:origin", disabled: true }],
    });
  });
  it.each([false, true])(
    "disables both lifecycle directions without permission (reversed: %s)",
    (reversed) => {
      const items = buildThreadActionMenuItems({
        ...baseState,
        canOperate: false,
        isPinned: reversed,
        isSettled: reversed,
        isSnoozed: reversed,
      });
      const expected = reversed
        ? [
            "unpin",
            "unsettle",
            "unsnooze",
            "rename",
            "regenerate-title",
            "auto-settle",
            "archive",
            "delete",
          ]
        : [
            "pin",
            "settle",
            "snooze",
            "rename",
            "regenerate-title",
            "auto-settle",
            "archive",
            "delete",
          ];
      const choices = [...items, ...(items.find((item) => item.id === "more")?.children ?? [])];
      expect(
        choices
          .filter((item) => item.disabled)
          .map((item) => item.id)
          .sort(),
      ).toEqual(expected.toSorted());
      expect(
        choices.find((item) => item.id === "snooze")?.children?.every((child) => child.disabled) ??
          true,
      ).toBe(true);
    },
  );

  it("disables archive and turning into a project while the thread is running", () => {
    const items = buildThreadActionMenuItems({
      ...baseState,
      isRunning: true,
      canTurnIntoProject: true,
    });
    expect(items.find((item) => item.id === "archive")?.disabled).toBe(true);
    expect(
      items
        .find((item) => item.id === "more")
        ?.children?.find((item) => item.id === "turn-into-project")?.disabled,
    ).toBe(true);
  });

  it("keeps common actions visible and omits unavailable paths and project settings", () => {
    const items = buildThreadActionMenuItems(baseState);
    expect(items.map((item) => item.id)).toEqual([
      "rename",
      "pin",
      "settle",
      "mark-unread",
      "copy-thread",
      "archive",
      "more",
    ]);
    const more = items.at(-1)?.children?.map((item) => item.id);
    expect(more).toContain("delete");
    expect(more).not.toContain("copy-path");
    expect(more).not.toContain("project-settings");
  });
});
