import { ColorTheme } from "@/models/settings"
import { load, save } from "@/utils/storage"
import { createMaterial3Theme } from "@pchmn/expo-material3-theme"
import { DarkTheme as NavigationDarkTheme, DefaultTheme as NavigationDefaultTheme } from "@react-navigation/native"
import merge from "deepmerge"
import { Appearance } from "react-native"
import { adaptNavigationTheme, MD3DarkTheme, MD3LightTheme } from "react-native-paper"
import { create } from "zustand"

const { LightTheme, DarkTheme } = adaptNavigationTheme({
  reactNavigationLight: NavigationDefaultTheme,
  reactNavigationDark: NavigationDarkTheme,
})

export const CombinedDefaultTheme = merge(MD3LightTheme, LightTheme)
export const CombinedDarkTheme = merge(MD3DarkTheme, DarkTheme)

export type SettingsStore = {
  colorTheme: ColorTheme
  locale: string
  appColor: string
  setColorTheme: (theme: ColorTheme) => void
  setLocale: (locale: string) => void
  setAppColor: (color: string) => void
}

const SETTINGS_KEYS = {
  colorTheme: "colorThemeState",
  locale: "localeState",
  appColor: "appColorState",
} as const

const initialLocale = () => (load(SETTINGS_KEYS.locale) as string | null) ?? "en"

export const useSettingsStore = create<SettingsStore>()((set: (partial: Partial<SettingsStore>) => void) => ({
  colorTheme: (load(SETTINGS_KEYS.colorTheme) as ColorTheme | null) ?? ColorTheme.light,
  locale: initialLocale(),
  appColor: (load(SETTINGS_KEYS.appColor) as string | null) ?? "#00796b",
  setColorTheme: (theme) => {
    save(SETTINGS_KEYS.colorTheme, theme)
    set({ colorTheme: theme })
  },
  setLocale: (locale) => {
    save(SETTINGS_KEYS.locale, locale)
    set({ locale })
  },
  setAppColor: (color) => {
    save(SETTINGS_KEYS.appColor, color)
    set({ appColor: color })
  },
}))

export const getAppTheme = (colorTheme: ColorTheme, appColor: string) => {
  const theme = createMaterial3Theme(appColor)
  const light = merge(CombinedDefaultTheme, { colors: theme.light })
  const dark = merge(CombinedDarkTheme, { colors: theme.dark })

  switch (colorTheme) {
    case ColorTheme.dark:
      return { theme: dark, statusBar: "light" as const }
    case ColorTheme.system:
      return {
        theme: Appearance.getColorScheme() === "dark" ? dark : light,
        statusBar: Appearance.getColorScheme() === "dark" ? ("light" as const) : ("dark" as const),
      }
    case ColorTheme.light:
    default:
      return { theme: light, statusBar: "dark" as const }
  }
}
