import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LogOut, Moon, Sun } from "lucide-react";
import { format, parseISO } from "date-fns";

export default function ProfileView() {
  const { user, signOut } = useAuth();
  const { theme, toggle } = useTheme();
  const initial = user?.email?.[0]?.toUpperCase() ?? "?";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold sm:text-3xl">Profile</h1>
      <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <Avatar className="h-14 w-14 bg-gradient-brand text-primary-foreground">
          <AvatarFallback className="bg-gradient-brand text-primary-foreground">{initial}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-semibold">{user?.email}</p>
          <p className="text-xs text-muted-foreground">Member since {user?.created_at ? format(parseISO(user.created_at), "MMM d, yyyy") : "—"}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-semibold">Preferences</h2>
        <div className="mt-3 flex items-center justify-between">
          <p className="text-sm">Appearance</p>
          <Button variant="outline" size="sm" onClick={toggle} className="rounded-full">
            {theme === "dark" ? <><Sun className="mr-1 h-4 w-4" /> Light</> : <><Moon className="mr-1 h-4 w-4" /> Dark</>}
          </Button>
        </div>
      </div>

      <Button onClick={signOut} variant="outline" className="w-full rounded-full">
        <LogOut className="mr-2 h-4 w-4" /> Sign out
      </Button>
    </div>
  );
}
