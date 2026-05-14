import { AutoImage } from "@/components"
import { AppStackScreenProps } from "@/navigators"
import { Styles } from "@/theme/styles"
import React, { FC } from "react"
import { ImageStyle, View, ViewStyle } from "react-native"
import { HelperText, IconButton } from "react-native-paper"
import { spacing } from "../../theme"
import { useSafeAreaInsetsStyle } from "../../utils/useSafeAreaInsetsStyle"

const image = require("assets/icon/logo.png")
interface WelcomeScreenProps extends AppStackScreenProps<"Welcome"> {}

export const WelcomeScreen: FC<WelcomeScreenProps> = function WelcomeScreen({ navigation }) {
  const $bottomContainerInsets = useSafeAreaInsetsStyle(["bottom"])

  return (
    <View style={$container}>
      <View style={$topContainer}>
        <AutoImage resizeMode="contain" style={$welcomeLogo} source={image} />
      </View>

      <View style={$bottomContainer}>
        <IconButton
          mode="contained"
          icon="arrow-right"
          selected
          size={45}
          onPress={() => navigation.push("Login")}
        />
      </View>
      <View style={[$bottomContainerInsets, Styles.itemsCenter]}>
        <HelperText type="info" visible padding="none">
          Nhi Thu Chi - @dangnhi02,@vietanhpr
        </HelperText>
      </View>
    </View>
  )
}

const $container: ViewStyle = {
  flex: 1,
}

const $topContainer: ViewStyle = {
  // flexShrink: 1,
  // flexGrow: 0,
  flexBasis: "50%",
  justifyContent: "flex-end",
  alignItems: "center",
  paddingHorizontal: spacing.lg,
}

const $bottomContainer: ViewStyle = {
  flexShrink: 1,
  flexGrow: 0,
  flexBasis: "50%",
  borderTopLeftRadius: 16,
  borderTopRightRadius: 16,
  paddingHorizontal: spacing.lg,
  justifyContent: "center",
  alignItems: "center",
}
const $welcomeLogo: ImageStyle = {
  height: 170,
  width: 170,
}
