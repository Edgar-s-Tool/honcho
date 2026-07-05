import { createRootRoute, createRoute, createRouter, Outlet, redirect } from "@tanstack/react-router";
import { MainShell } from "@/components/layout/main-shell";
import { AppBootstrap } from "@/components/layout/app-bootstrap";
import { DialecticChatPage } from "@/features/chat/dialectic-chat-page";
import { MemoryPage } from "@/features/conclusions/memory-page";
import { ConnectionWizard } from "@/features/connection/connection-wizard";
import { PeerDetailPage } from "@/features/explorer/peer-detail-page";
import { PeersPage } from "@/features/explorer/peers-page";
import { SessionDetailPage } from "@/features/explorer/session-detail-page";
import { SessionsPage } from "@/features/explorer/sessions-page";
import { SettingsPage } from "@/features/settings/settings-page";

const rootRoute = createRootRoute({
  component: () => (
    <AppBootstrap>
      <Outlet />
    </AppBootstrap>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/chat" });
  },
});

const connectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/connect",
  component: ConnectionWizard,
});

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_app",
  component: MainShell,
});

const chatRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/chat",
  component: DialecticChatPage,
});

const peersRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/peers",
  component: PeersPage,
});

const peerDetailRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/peers/$peerId",
  component: PeerDetailPage,
});

const sessionsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/sessions",
  component: SessionsPage,
});

const sessionDetailRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/sessions/$sessionId",
  component: SessionDetailPage,
});

const memoryRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/memory",
  component: MemoryPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings",
  component: SettingsPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  connectRoute,
  appRoute.addChildren([
    chatRoute,
    peersRoute,
    peerDetailRoute,
    sessionsRoute,
    sessionDetailRoute,
    memoryRoute,
    settingsRoute,
  ]),
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
