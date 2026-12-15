import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/dashboard/review")({
  beforeLoad: () => { throw redirect({ to: "/app/behaviours" }); },
});
