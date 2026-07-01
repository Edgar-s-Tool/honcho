import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConnection } from "@/features/connection/connection-context";
import { getHonchoClient } from "@/lib/honcho";
import { queryKeys } from "@/lib/query-keys";

export function PeersPage() {
	const { config } = useConnection();
	const honcho = getHonchoClient();
	const workspaceId = config?.workspaceId ?? honcho.workspaceId;

	const { data, isLoading, error } = useQuery({
		queryKey: queryKeys.peers(workspaceId),
		queryFn: async () => {
			const page = await honcho.peers({ size: 50 });
			return page.items;
		},
	});

	return (
		<div className="flex h-full flex-col overflow-hidden">
			<header className="border-b border-border px-6 py-4">
				<h2 className="text-xl font-semibold">Peers</h2>
				<p className="text-sm text-muted-foreground">
					Hermes user and AI peer representations
				</p>
			</header>
			<div className="flex-1 overflow-auto p-6">
				{isLoading && <p className="text-muted-foreground">Loading peers…</p>}
				{error && <p className="text-destructive">{String(error)}</p>}
				<div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
					{data?.map((peer) => (
						<Link
							key={peer.id}
							to="/peers/$peerId"
							params={{ peerId: peer.id }}
						>
							<Card className="transition-colors hover:border-primary/50">
								<CardHeader>
									<CardTitle className="text-base">{peer.id}</CardTitle>
								</CardHeader>
								<CardContent>
									<p className="text-xs text-muted-foreground">
										Created {peer.createdAt ?? "—"}
									</p>
								</CardContent>
							</Card>
						</Link>
					))}
				</div>
			</div>
		</div>
	);
}
