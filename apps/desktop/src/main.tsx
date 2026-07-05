import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { listen } from "@tauri-apps/api/event";
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { ConnectionProvider } from "@/features/connection/connection-context";
import { router } from "@/router";
import "./index.css";

const queryClient = new QueryClient({
	defaultOptions: {
		queries: { staleTime: 30_000, retry: 1 },
	},
});

function AppGate() {
	useEffect(() => {
		let unlisten: (() => void) | undefined;
		let disposed = false;

		void listen<string>("navigate", (event) => {
			void router.navigate({ to: event.payload });
		})
			.then((cleanup) => {
				if (disposed) {
					cleanup();
					return;
				}
				unlisten = cleanup;
			})
			.catch(() => {
				// Ignore event bridge setup outside Tauri.
			});

		return () => {
			disposed = true;
			unlisten?.();
		};
	}, []);

	return (
		<ConnectionProvider>
			<RouterProvider router={router} />
		</ConnectionProvider>
	);
}

const rootElement = document.getElementById("root");

if (!rootElement) {
	throw new Error("Root element not found");
}

createRoot(rootElement).render(
	<StrictMode>
		<QueryClientProvider client={queryClient}>
			<AppGate />
		</QueryClientProvider>
	</StrictMode>,
);
