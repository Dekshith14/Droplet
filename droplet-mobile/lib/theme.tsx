import { View, useColorScheme as useRNColorScheme } from "react-native";
import { createContext, useContext, useState, ReactNode, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colorScheme, vars } from "nativewind";

type Theme = "light" | "dark";

const STORAGE_KEY = "droplet-theme";

const LIGHT_VARS = vars({
  "--c-primary": "234 88 12",
  "--c-primary-soft": "255 247 237",
  "--c-primary-border": "254 215 170",
  "--c-aqua-soft": "254 249 195",
  "--c-background": "255 253 249",
  "--c-surface": "254 247 237",
  "--c-foreground": "28 25 23",
  "--c-secondary": "87 83 78",
  "--c-card": "255 255 255",
  "--c-border": "243 232 220",
  "--c-border-strong": "231 211 190",
  "--c-muted": "254 245 235",
  "--c-muted-foreground": "120 113 108",
  "--c-destructive-soft": "254 242 242",
  "--c-destructive-border": "254 202 202",
});

const DARK_VARS = vars({
  "--c-primary": "249 115 22",
  "--c-primary-soft": "67 20 7",
  "--c-primary-border": "154 52 18",
  "--c-aqua-soft": "66 32 6",
  "--c-background": "18 16 14",
  "--c-surface": "28 25 23",
  "--c-foreground": "250 250 249",
  "--c-secondary": "214 211 209",
  "--c-card": "28 25 23",
  "--c-border": "46 40 36",
  "--c-border-strong": "68 60 54",
  "--c-muted": "38 33 29",
  "--c-muted-foreground": "168 162 158",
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
  const [theme, setTheme] = useState<Theme>(systemScheme === "dark" ? "dark" : "light");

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
