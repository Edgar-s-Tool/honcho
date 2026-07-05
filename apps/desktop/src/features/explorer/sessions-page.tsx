import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConnection } from "@/features/connection/connection-context";
import { getHonchoClient } from "@/lib/honcho";
import { queryKeys } from "@/lib/query-keys";

export function SessionsPage() {
	const { config } = useConnection();
	const honcho = getHonchoClient();
	const workspaceId = config?.workspaceId ?? honcho.workspaceId;

	const { data, isLoading, error } = useQuery({
		queryKey: queryKeys.sessions(workspaceId),
		queryFn: async () => {
			const page = await honcho.sessions({ size: 50 });
			return page.items;
		},
	});

	return (
		<div className="flex h-full flex-col overflow-hidden">
			<header className="border-b border-border px-6 py-4">
				<h2 className="text-xl font-semibold">Sessions</h2>
				<p className="text-sm text-muted-foreground">
					Conversation threads scoped for Hermes
				</p>
			</header>
			<div className="flex-1 overflow-auto p-6">
				{isLoading && (
					<p className="text-muted-foreground">Loading sessions…</p>
				)}
				{error && <p className="text-destructive">{String(error)}</p>}
				<div className="grid gap-3">
					{data?.map((session) => (
						<Link
							key={session.id}
							to="/sessions/$sessionId"
							params={{ sessionId: session.id }}
						>
							<Card className="transition-colors hover:border-primary/50">
								<CardHeader className="flex-row items-center justify-between">
									<CardTitle className="text-base">{session.id}</CardTitle>
									<span className="text-xs text-muted-foreground">
										{session.isActive ? "active" : "inactive"}
									</span>
								</CardHeader>
								<CardContent>
									<p className="text-xs text-muted-foreground">
										Created {session.createdAt ?? "—"}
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
