import { useConnection } from "@/features/connection/connection-context";
import { getActiveAgent } from "@/lib/connection";
import { cn } from "@/lib/utils";

export function AgentSwitcher({ className }: { className?: string }) {
  const { config, switchAgent } = useConnection();
  if (!config || config.agents.length <= 1) return null;

  const active = getActiveAgent(config);

  return (
    <div className={cn("space-y-1", className)}>
      <p className="text-xs font-medium text-muted-foreground">Active agent</p>
      <select
        className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm"
        value={active.aiPeer}
        onChange={(e) => void switchAgent(e.target.value)}
      >
        {config.agents.map((agent) => (
          <option key={agent.aiPeer} value={agent.aiPeer}>
            {agent.label ?? agent.aiPeer}
          </option>
        ))}
      </select>
      <p className="text-[10px] text-muted-foreground">Scoped key active</p>
    </div>
  );
}
