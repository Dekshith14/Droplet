import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { clearPersistedQueryCache } from "@/lib/offlineCache";
import { setChosenWorkspace } from "@/lib/workspace";

const OFFLINE_SESSION_KEY = "droplet-offline-session-v1";

interface AuthCtx {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isOfflineSession: boolean;
  signOut: () => Promise<void>;
  refreshOnlineSession: () => Promise<boolean>;
}

const Ctx = createContext<AuthCtx>({
  session: null,
  user: null,
  loading: true,
  isOfflineSession: false,
  signOut: async () => {},
  refreshOnlineSession: async () => false,
});

async function readCachedSession(): Promise<Session | null> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    return parsed?.user?.id ? parsed : null;
  } catch {
    return null;
  }
}

async function writeCachedSession(session: Session | null): Promise<void> {
  try {
    if (!session?.user?.id) return;
    await AsyncStorage.setItem(OFFLINE_SESSION_KEY, JSON.stringify(session));
  } catch {}
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOfflineSession, setIsOfflineSession] = useState(false);
  const explicitSignOutRef = useRef(false);

  const refreshOnlineSession = useCallback(async (): Promise<boolean> => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (data?.session) {
        await writeCachedSession(data.session);
        setSession((prev) =>
          prev?.access_token === data.session?.access_token &&
          prev?.user?.id === data.session?.user?.id
            ? prev
            : data.session
        );
        setIsOfflineSession(false);
        return true;
      }
      // If token expired while offline, try refreshing if cached refresh_token exists
      const cached = await readCachedSession();
      if (cached?.refresh_token) {
        const refreshed = await supabase.auth.refreshSession({
          refresh_token: cached.refresh_token,
        });
        if (refreshed.data?.session) {
          await writeCachedSession(refreshed.data.session);
          setSession(refreshed.data.session);
          setIsOfflineSession(false);
          return true;
        }
      }
      if (!error && cached && !explicitSignOutRef.current) {
        setSession((prev) => prev ?? cached);
        setIsOfflineSession(true);
      }
    } catch {}
    return false;
  }, []);

  const signOut = useCallback(async () => {
    explicitSignOutRef.current = true;
    try {
      await AsyncStorage.removeItem(OFFLINE_SESSION_KEY);
      await clearPersistedQueryCache();
    } catch {}
    try {
      await supabase.auth.signOut();
    } catch {}
    setSession(null);
    setIsOfflineSession(false);
    setChosenWorkspace(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      // Load cached snapshot immediately so offline / flaky-network launches never block
      const cached = await readCachedSession();
      if (cached && mounted && !explicitSignOutRef.current) {
        setSession((prev) => prev ?? cached);
        setLoading(false);
      }
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!mounted) return;
        if (data?.session) {
          await writeCachedSession(data.session);
          setSession((prev) =>
            prev?.access_token === data.session?.access_token &&
            prev?.user?.id === data.session?.user?.id
              ? prev
              : data.session
          );
          setIsOfflineSession(false);
        } else if (cached && !explicitSignOutRef.current) {
          setSession((prev) => prev ?? cached);
          setIsOfflineSession(true);
        } else {
          if (error) {
            setSession(cached);
            setIsOfflineSession(!!cached);
          } else {
            setSession(null);
          }
        }
      } catch {
        if (!mounted) return;
        if (cached && !explicitSignOutRef.current) {
          setSession((prev) => prev ?? cached);
          setIsOfflineSession(true);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (s?.user) {
        explicitSignOutRef.current = false;
        writeCachedSession(s);
        setSession((prev) =>
          prev?.access_token === s.access_token && prev?.user?.id === s.user.id ? prev : s
        );
        setIsOfflineSession(false);
        setLoading(false);
        return;
      }
      if (event === "SIGNED_OUT" && explicitSignOutRef.current) {
        setSession(null);
        setIsOfflineSession(false);
        setLoading(false);
        return;
      }
      // Offline failed token refresh or background check: keep cached session active
      readCachedSession().then((cached) => {
        if (cached && !explicitSignOutRef.current) {
          setSession((prev) => prev ?? cached);
          setIsOfflineSession(true);
        } else if (event === "SIGNED_OUT") {
          setSession(null);
          setIsOfflineSession(false);
        }
        setLoading(false);
      });
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const ctxValue = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      isOfflineSession,
      refreshOnlineSession,
      signOut,
    }),
    [session, loading, isOfflineSession, refreshOnlineSession, signOut]
  );

  return <Ctx.Provider value={ctxValue}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
