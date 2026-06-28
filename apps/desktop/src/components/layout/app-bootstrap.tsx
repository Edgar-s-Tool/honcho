import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useConnection } from "@/features/connection/connection-context";

export function AppBootstrap({ children }: { children: React.ReactNode }) {
  const { config, isLoading } = useConnection();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    const path = router.state.location.pathname;
    const isConnect = path === "/connect";
    if (!config && !isConnect) {
      void router.navigate({ to: "/connect" });
    } else if (config && isConnect) {
      void router.navigate({ to: "/chat" });
    }
  }, [config, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }

  return children;
}
