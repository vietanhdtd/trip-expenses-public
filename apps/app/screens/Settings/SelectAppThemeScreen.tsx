import React, { FC, useCallback } from "react"
import { FlatList, ScrollView, View, ViewStyle } from "react-native"
import { AppStackScreenProps } from "@/navigators"
import { Screen } from "@/components"
import { Appbar, Button, FAB, IconButton, Text, useTheme } from "react-native-paper"
import { Styles } from "@/theme/styles"
import { colors } from "./CategoryDetailScreen"
import { useSettingsState } from "@/hooks/useSettingsState"
import { spacing } from "@/theme"
import { translate } from "@/i18n"
import tinycolor from "tinycolor2"
import { isWeb } from "@/utils/device"

interface SelectAppThemeScreenProps extends AppStackScreenProps<"SelectAppTheme"> {}

export const SelectAppThemeScreen: FC<SelectAppThemeScreenProps> = function SelectAppThemeScreen({
  navigation,
}) {
  const { appColor: color, setAppColor: setColor } = useSettingsState()
  const theme = useTheme()
  const renderColor = useCallback(
    ({ item }: { item: string }) => {
      const iconColor = tinycolor(item || "").isLight() ? "black" : "white"
      return (
        <IconButton
          icon={color === item ? "check" : ""}
          iconColor={iconColor}
          onPress={() => setColor(item)}
          style={{ backgroundColor: item }}
        />
      )
    },
    [color],
  )

  return (
    <Screen
      style={$root}
      preset="scroll"
      header={
        <Appbar.Header elevated>
          <Appbar.Action icon="close" isLeading onPress={navigation.goBack} />
          <Appbar.Content title={translate("appColor")} />
        </Appbar.Header>
      }
    >
      <View style={[Styles.pSm, Styles.gapSm]}>
        <Text>{translate("chooseColor")}</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        directionalLockEnabled={true}
        alwaysBounceVertical={false}
        contentContainerStyle={Styles.pxSm}
      >
        <FlatList
          scrollEnabled={isWeb}
          initialNumToRender={30}
          numColumns={Math.ceil(colors.length / 4)}
          showsHorizontalScrollIndicator={false}
          data={colors}
          keyExtractor={(i) => i}
          renderItem={renderColor}
        />
      </ScrollView>
      <View style={[Styles.pSm, Styles.gapSm]}>
        <Text>Preview</Text>

        <Button mode="contained">Button</Button>
        <Button mode="contained-tonal">Button</Button>
        <Button style={{ backgroundColor: theme.colors.tertiaryContainer }} mode="contained-tonal">
          Button
        </Button>
        <FAB mode="flat" icon="poll" label="Report" />
      </View>
    </Screen>
  )
}

const $root: ViewStyle = {
  flexGrow: 1,
  paddingVertical: spacing.sm,
}
