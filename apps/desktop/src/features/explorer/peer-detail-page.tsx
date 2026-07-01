import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getHonchoClient } from "@/lib/honcho";
import { queryKeys } from "@/lib/query-keys";

const route = getRouteApi("/_app/peers/$peerId");

export function PeerDetailPage() {
	const { peerId } = route.useParams();
	const honcho = getHonchoClient();

	const messagesQuery = useQuery({
		queryKey: queryKeys.messages(honcho.workspaceId, `peer-${peerId}`),
		queryFn: async () => {
			const peer = await honcho.peer(peerId);
			const sessions = await peer.sessions({ size: 20 });
			if (!sessions.items.length) return [];
			const latestSession = (
				await Promise.all(
					sessions.items.map(async (session) => {
						const page = await session.messages({ size: 1, reverse: true });
						const timestamp = page.items[0]?.createdAt
							? Date.parse(page.items[0].createdAt)
							: -1;
						return {
							session,
							hasMessages: page.items.length > 0,
							timestamp: Number.isFinite(timestamp) ? timestamp : -1,
						};
					}),
				)
			).reduce<{
				session: (typeof sessions.items)[number] | null;
				hasMessages: boolean;
				timestamp: number;
			}>(
				(current, entry) => {
					if (!current.session) {
						return entry;
					}
					if (entry.hasMessages !== current.hasMessages) {
						return entry.hasMessages ? entry : current;
					}
					return entry.timestamp > current.timestamp ? entry : current;
				},
				{ session: null, hasMessages: false, timestamp: -1 },
			).session;
			if (!latestSession) return [];
			const page = await latestSession.messages({ size: 30, reverse: true });
			return page.items;
		},
	});

	const representationQuery = useQuery({
		queryKey: queryKeys.representation(honcho.workspaceId, peerId),
		queryFn: async () => {
			const peer = await honcho.peer(peerId);
			return peer.representation();
		},
	});

	const conclusionsQuery = useQuery({
		queryKey: queryKeys.conclusions(honcho.workspaceId, peerId),
		queryFn: async () => {
			const peer = await honcho.peer(peerId);
			const page = await peer.conclusions.list({ size: 20 });
			return page.items;
		},
	});

	return (
		<div className="flex h-full flex-col overflow-hidden">
			<header className="border-b border-border px-6 py-4">
				<h2 className="text-xl font-semibold">Peer: {peerId}</h2>
			</header>
			<div className="grid flex-1 gap-4 overflow-auto p-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle className="text-base">Representation</CardTitle>
					</CardHeader>
					<CardContent>
						{representationQuery.isLoading ? (
							<p className="text-sm text-muted-foreground">Loading…</p>
						) : (
							<pre className="max-h-64 overflow-auto whitespace-pre-wrap text-xs">
								{representationQuery.data ?? "No representation yet."}
							</pre>
						)}
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle className="text-base">Conclusions</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2">
						{conclusionsQuery.data?.map((c) => (
							<div
								key={c.id}
								className="rounded-md border border-border p-2 text-sm"
							>
								{c.content}
							</div>
						)) ?? (
							<p className="text-sm text-muted-foreground">No conclusions.</p>
						)}
					</CardContent>
				</Card>
				<Card className="lg:col-span-2">
					<CardHeader>
						<CardTitle className="text-base">Recent messages</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2">
						{messagesQuery.data?.map((m) => (
							<div
								key={m.id}
								className="rounded-md border border-border p-2 text-sm"
							>
								<span className="text-xs text-muted-foreground">
									{m.peerId}:{" "}
								</span>
								{m.content}
							</div>
						)) ?? <p className="text-sm text-muted-foreground">No messages.</p>}
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
