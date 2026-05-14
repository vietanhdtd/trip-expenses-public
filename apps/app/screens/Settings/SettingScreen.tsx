import { SelectField } from "@/components/SelectField"
import { translate } from "@/i18n"
import { ColorTheme } from "@/models/settings"
import { useAuthState } from "@/hooks/useAuthState"
import { useSettingsState } from "@/hooks/useSettingsState"
import { queryClient } from "@/services/react-query"
import { authService } from "@/services/backend/auth"
import { Styles } from "@/theme/styles"
import { remove } from "@/utils/storage"
import { Screen, useAppAlert } from "@/components"
import { AppStackScreenProps } from "@/navigators"
import dayjs from "dayjs"
import I18n from "i18n-js"
import React from "react"
import { Switch, ViewStyle } from "react-native"
import { Appbar, List, Text, useTheme } from "react-native-paper"
// import { useNavigation } from "@react-navigation/native"
// import { useStores } from "@/models"

const languages = [
  { label: "English", value: "en" },
  { label: "Tiếng Việt", value: "vi" },
]

interface SettingScreenProps extends AppStackScreenProps<"Setting"> {}

export function SettingScreen({ navigation }: SettingScreenProps) {
  const { colorTheme: theme, locale, setColorTheme: setTheme, setLocale } = useSettingsState()
  const { user } = useAuthState()
  const m3theme = useTheme()
  const { alert } = useAppAlert()
  const toCategorySetting = () => navigation.push("CategorySetting")
  const toAppColorSetting = () => navigation.push("SelectAppTheme")
  const toChangePassword = () => navigation.push("ChangePassword")

  const logOutConfirm = () => {
    alert(translate("notice"), translate("logoutConfirm"), [
      {
        text: translate("cancel"),
      },
      {
        text: "OK",
        style: "destructive",
        onPress: onLogout,
      },
    ])
  }

  const onLogout = async () => {
    await authService.logout()
    queryClient.clear()
    remove("selected-trip")
    remove("authState")
  }

  return (
    <Screen
      style={$root}
      preset="scroll"
      header={
        <Appbar.Header elevated>
          <Appbar.BackAction onPress={() => navigation.goBack()} />

          <Appbar.Content title={translate("settings")} />
          {/* <Appbar.Action icon="cog" onPress={() => navigation.navigate("Setting")} /> */}
        </Appbar.Header>
      }
    >
      <List.Item
        title={user?.email}
        titleStyle={[Styles.textBold]}
        // description={translate("categoriesSettingSub")}
        left={(props) => <List.Icon {...props} icon="account" />}
        // right={(props) => <List.Icon {...props} icon="chevron-right" />}
      />
      <List.Item
        title={translate("darkMode")}
        left={(props) => <List.Icon {...props} icon="lightbulb" />}
        right={() => (
          <Switch
            // disabled={theme === ColorTheme.system}
            value={theme === ColorTheme.dark}
            onValueChange={() =>
              setTheme(theme === ColorTheme.dark ? ColorTheme.light : ColorTheme.dark)
            }
          />
        )}
      />

      <List.Item
        title={translate("catgegories")}
        description={translate("categoriesSettingSub")}
        left={(props) => <List.Icon {...props} icon="shape-plus" />}
        right={(props) => <List.Icon {...props} icon="chevron-right" />}
        onPress={toCategorySetting}
      />
      <List.Item
        title={translate("appColor")}
        description={translate("appColorSub")}
        left={(props) => <List.Icon {...props} icon="palette" />}
        right={(props) => <List.Icon {...props} icon="chevron-right" />}
        onPress={toAppColorSetting}
      />
      <List.Item
        title={translate("changePassword")}
        description={translate("changePasswordDesc")}
        left={(props) => <List.Icon {...props} icon="lock-reset" />}
        right={(props) => <List.Icon {...props} icon="chevron-right" />}
        onPress={toChangePassword}
      />
      <SelectField
        onSelect={(newValue) => {
          setLocale(newValue[0])
          I18n.locale = newValue[0]
          dayjs.locale(newValue[0])
        }}
        renderField={(value: string) => (
          <List.Item
            title={translate("language")}
            description={value}
            left={(props) => <List.Icon {...props} icon="translate" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            // onPress={toAppColorSetting}
          />
        )}
        label={translate("language")}
        options={languages}
        value={[locale]}
      />
      <List.Item
        title={<Text style={{ color: m3theme.colors.error }}>{translate("logout")}</Text>}
        left={(props) => <List.Icon {...props} color={m3theme.colors.error} icon="logout" />}
        onPress={logOutConfirm}
      />
    </Screen>
  )
}

const $root: ViewStyle = {
  flex: 1,
}
