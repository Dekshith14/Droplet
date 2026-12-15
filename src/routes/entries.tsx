import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/entries")({
  beforeLoad: () => { throw redirect({ to: "/app/timeline" }); },
});
