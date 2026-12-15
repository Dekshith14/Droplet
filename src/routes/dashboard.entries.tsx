import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/dashboard/entries")({
  beforeLoad: () => { throw redirect({ to: "/app/timeline" }); },
});
