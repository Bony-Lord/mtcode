import type { EnvironmentId, ProjectId } from "@t3tools/contracts";
import { AGENT_WORK_PROFILES, resolveAgentWorkModes } from "@t3tools/shared/agentWorkProfiles";
import {
  BrainIcon,
  GlobeIcon,
  MicroscopeIcon,
  MoonIcon,
  PiggyBankIcon,
  ZapIcon,
  NetworkIcon,
} from "lucide-react";
import { useState } from "react";
import { useEnvironmentSettings, useUpdateEnvironmentSettings } from "../../hooks/useSettings";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import { Button } from "../ui/button";
import { useUiLocale } from "../../i18n/uiText";

const icons = {
  conductor: NetworkIcon,
  fast: ZapIcon,
  economy: PiggyBankIcon,
  research: MicroscopeIcon,
  thinking: BrainIcon,
  web: GlobeIcon,
};

const english = {
  conductor: ["Conductor", "Assign independent work to helpers and verify their results."],
  fast: ["Fast", "Run independent tasks in parallel."],
  economy: ["Economy", "Use the lowest-cost capable model."],
  research: ["Research", "Check primary sources and conflicting evidence."],
  thinking: ["Deep thinking", "Check assumptions and edge cases."],
  web: ["Web search", "Find current sources and cite them."],
} as const;

export function AgentWorkProfilePicker({
  environmentId,
  projectId,
  disabled,
}: {
  readonly environmentId: EnvironmentId;
  readonly projectId?: ProjectId | null;
  readonly disabled: boolean;
}) {
  const settings = useEnvironmentSettings(environmentId);
  const russian = useUiLocale().startsWith("ru");
  const modes = resolveAgentWorkModes(settings, projectId);
  const updateSettings = useUpdateEnvironmentSettings(environmentId);
  const [pending, setPending] = useState<ReturnType<typeof resolveAgentWorkModes> | null>(null);
  const [pendingKeepAwake, setPendingKeepAwake] = useState<boolean | null>(null);
  const selected = pending ?? modes;
  const keepAwake = pendingKeepAwake ?? settings.keepAwakeWhileAgentsWork;
  const saving = pending !== null || pendingKeepAwake !== null;
  return (
    <div
      role="group"
      aria-label={russian ? "Режимы работы агента" : "Agent work modes"}
      className="flex shrink-0 items-center"
    >
      {AGENT_WORK_PROFILES.map(({ id, label, description }) => {
        const Icon = icons[id];
        const [title, detail] = russian ? [label, description] : english[id];
        return (
          <Tooltip key={id}>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  size="icon-sm"
                  className="rounded-full"
                  variant={selected.includes(id) ? "secondary" : "ghost"}
                  aria-label={title}
                  aria-pressed={selected.includes(id)}
                  disabled={disabled || saving}
                  onClick={() => {
                    const next = selected.includes(id)
                      ? selected.filter((mode) => mode !== id)
                      : [...selected, id];
                    setPending(next);
                    updateSettings(
                      projectId
                        ? { projectSettingsOverrides: { [projectId]: { agentWorkModes: next } } }
                        : { agentWorkModes: next },
                      {
                        onSaved: () => setPending(null),
                        onFailed: () => setPending(null),
                      },
                    );
                  }}
                >
                  <Icon />
                </Button>
              }
            />
            <TooltipPopup side="top">
              {title}. {detail}
            </TooltipPopup>
          </Tooltip>
        );
      })}
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              size="icon-sm"
              className="rounded-full"
              variant={keepAwake ? "secondary" : "ghost"}
              aria-label={russian ? "Не спать" : "Keep awake"}
              aria-pressed={keepAwake}
              disabled={disabled || saving}
              onClick={() => {
                const next = !keepAwake;
                setPendingKeepAwake(next);
                updateSettings(
                  { keepAwakeWhileAgentsWork: next },
                  {
                    onSaved: () => setPendingKeepAwake(null),
                    onFailed: () => setPendingKeepAwake(null),
                  },
                );
              }}
            >
              <MoonIcon />
            </Button>
          }
        />
        <TooltipPopup side="top">
          {russian
            ? "Не давать компьютеру переходить в спящий режим, пока работают агенты."
            : "Keep the computer awake while agents are working."}
        </TooltipPopup>
      </Tooltip>
    </div>
  );
}
