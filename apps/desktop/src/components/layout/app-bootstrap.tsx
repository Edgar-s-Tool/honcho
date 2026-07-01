import { useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useConnection } from "@/features/connection/connection-context";

export function AppBootstrap({ children }: { children: React.ReactNode }) {
	const { config, isLoading } = useConnection();
	const router = useRouter();
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const isConnect = pathname === "/connect";
	const shouldRedirectToConnect = !isLoading && !config && !isConnect;
	const shouldRedirectToChat = !isLoading && !!config && isConnect;

	useEffect(() => {
		if (shouldRedirectToConnect) {
			void router.navigate({ to: "/connect" });
		} else if (shouldRedirectToChat) {
			void router.navigate({ to: "/chat" });
		}
	}, [router, shouldRedirectToChat, shouldRedirectToConnect]);

	if (isLoading || shouldRedirectToConnect || shouldRedirectToChat) {
		return (
			<div className="flex min-h-screen items-center justify-center text-muted-foreground">
				Loading…
			</div>
		);
	}

	return children;
}
