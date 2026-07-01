import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import type { ConnectionConfig } from "@/lib/connection";
import {
	checkHealth,
	clearConnection,
	loadConnection,
	saveConnection,
} from "@/lib/credentials";
import { initHonchoClient, resetHonchoClient } from "@/lib/honcho";

interface ConnectionContextValue {
	config: ConnectionConfig | null;
	isLoading: boolean;
	connect: (config: ConnectionConfig) => Promise<void>;
	disconnect: () => Promise<void>;
	testConnection: (config: ConnectionConfig) => Promise<boolean>;
}

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

export function ConnectionProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const [config, setConfig] = useState<ConnectionConfig | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		let cancelled = false;

		void (async () => {
			try {
				const saved = await loadConnection();
				if (!saved || cancelled) return;

				const ok = await checkHealth(saved.baseUrl, saved.apiKey);
				if (!ok || cancelled) {
					resetHonchoClient();
					return;
				}

				initHonchoClient(saved);
				setConfig(saved);
			} finally {
				if (!cancelled) {
					setIsLoading(false);
				}
			}
		})();

		return () => {
			cancelled = true;
		};
	}, []);

	const connect = useCallback(async (next: ConnectionConfig) => {
		const ok = await checkHealth(next.baseUrl, next.apiKey);
		if (!ok) {
			throw new Error("Could not reach Honcho API. Check URL and API key.");
		}
		initHonchoClient(next);
		await saveConnection(next);
		setConfig(next);
	}, []);

	const disconnect = useCallback(async () => {
		resetHonchoClient();
		await clearConnection();
		setConfig(null);
	}, []);

	const testConnection = useCallback(async (candidate: ConnectionConfig) => {
		return checkHealth(candidate.baseUrl, candidate.apiKey);
	}, []);

	const value = useMemo(
		() => ({ config, isLoading, connect, disconnect, testConnection }),
		[config, isLoading, connect, disconnect, testConnection],
	);

	return (
		<ConnectionContext.Provider value={value}>
			{children}
		</ConnectionContext.Provider>
	);
}

export function useConnection() {
	const ctx = useContext(ConnectionContext);
	if (!ctx)
		throw new Error("useConnection must be used within ConnectionProvider");
	return ctx;
}
