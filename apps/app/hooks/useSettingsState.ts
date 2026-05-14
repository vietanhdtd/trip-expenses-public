import { ColorTheme } from "@/models/settings"
import { getAppTheme, useSettingsStore } from "@/stores/settings"

export const useSettingsState = () => {
  const colorTheme = useSettingsStore((state) => state.colorTheme)
  const locale = useSettingsStore((state) => state.locale)
  const appColor = useSettingsStore((state) => state.appColor)
  const setColorTheme = useSettingsStore((state) => state.setColorTheme)
  const setLocale = useSettingsStore((state) => state.setLocale)
  const setAppColor = useSettingsStore((state) => state.setAppColor)

  return {
    colorTheme,
    locale,
    appColor,
    setColorTheme,
    setLocale,
    setAppColor,
    isSystemTheme: colorTheme === ColorTheme.system,
    ...getAppTheme(colorTheme, appColor),
  }
}
