import { View, useColorScheme as useRNColorScheme } from "react-native";
import { createContext, useContext, useState, ReactNode, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colorScheme, vars } from "nativewind";

type Theme = "light" | "dark";

const STORAGE_KEY = "droplet-theme";

const LIGHT_VARS = vars({
  "--c-primary": "29 78 216",
  "--c-primary-soft": "239 246 255",
  "--c-primary-border": "191 219 254",
  "--c-aqua-soft": "236 254 255",
  "--c-background": "248 250 252",
  "--c-surface": "241 245 249",
  "--c-foreground": "15 23 42",
  "--c-secondary": "51 65 85",
  "--c-card": "255 255 255",
  "--c-border": "226 232 240",
  "--c-border-strong": "203 213 225",
  "--c-muted": "241 245 249",
  "--c-muted-foreground": "100 116 139",
  "--c-destructive-soft": "254 242 242",
  "--c-destructive-border": "254 202 202",
});

const DARK_VARS = vars({
  "--c-primary": "59 130 246",
  "--c-primary-soft": "23 37 84",
  "--c-primary-border": "30 64 175",
  "--c-aqua-soft": "8 51 68",
  "--c-background": "11 17 32",
  "--c-surface": "17 24 39",
  "--c-foreground": "248 250 252",
  "--c-secondary": "203 213 225",
  "--c-card": "19 28 46",
  "--c-border": "38 51 74",
  "--c-border-strong": "56 72 99",
  "--c-muted": "26 36 58",
  "--c-muted-foreground": "148 163 184",
  "--c-destructive-soft": "69 10 10",
  "--c-destructive-border": "127 29 29",
});

const Ctx = createContext<{ theme: Theme; toggle: () => void; isDark: boolean }>({
  theme: "light",
  toggle: () => {},
  isDark: false,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useRNColorScheme();
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      const resolved: Theme =
        saved === "light" || saved === "dark"
          ? saved
          : systemScheme === "dark"
          ? "dark"
          : "light";
      setTheme(resolved);
      try {
        colorScheme.set(resolved);
      } catch {
        /* ignore on unsupported envs */
      }
    });
  }, [systemScheme]);

  const toggle = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    setTheme(next);
    try {
      colorScheme.set(next);
    } catch {
      /* ignore */
    }
    AsyncStorage.setItem(STORAGE_KEY, next);
  };

  return (
    <Ctx.Provider value={{ theme, toggle, isDark: theme === "dark" }}>
      <View
        style={theme === "dark" ? DARK_VARS : LIGHT_VARS}
        className={`flex-1 bg-background ${theme === "dark" ? "dark" : ""}`}
      >
        {children}
      </View>
    </Ctx.Provider>
  );
}

export const useTheme = () => useContext(Ctx);
