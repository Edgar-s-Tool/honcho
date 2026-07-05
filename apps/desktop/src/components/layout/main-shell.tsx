import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Brain,
  MessageSquare,
  Settings,
  Users,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AgentSwitcher } from "@/features/connection/agent-switcher";
import { connectionLabel } from "@/lib/connection";
import { useConnection } from "@/features/connection/connection-context";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/chat", label: "Dialectic Chat", icon: MessageSquare },
  { to: "/peers", label: "Peers", icon: Users },
  { to: "/sessions", label: "Sessions", icon: Workflow },
  { to: "/memory", label: "Memory", icon: Brain },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function MainShell() {
  const { config, disconnect } = useConnection();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="flex w-56 shrink-0 flex-col border-r border-border bg-card">
        <div className="border-b border-border p-4">
          <h1 className="text-lg font-semibold tracking-tight">Hermes</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {config ? connectionLabel(config) : "Not connected"}
          </p>
          {config && <AgentSwitcher className="mt-3" />}
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-2">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent",
                pathname.startsWith(to) && "bg-accent text-accent-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-border p-2">
          <Button variant="ghost" className="w-full justify-start" onClick={() => void disconnect()}>
            Disconnect
          </Button>
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
