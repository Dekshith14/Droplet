import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/dashboard/log")({
  beforeLoad: () => { throw redirect({ to: "/app" }); },
});
