import { View, ViewStyle } from "react-native"
import React from "react"
import { Text } from "react-native-paper"
import { Styles } from "@/theme/styles"
import tinycolor from "tinycolor2"

type TMemberIcon = {
  color: string
  name: string
  dense?: boolean
}
const MemberIcon = ({ color, name, dense }: TMemberIcon) => {
  const textColor = tinycolor(color || "").isLight()
    ? tinycolor(color || "")
        .darken(60)
        .toString()
    : tinycolor(color || "")
        .lighten(30)
        .toString()

  return (
    <View
      style={[
        $badge,
        dense && $dense,
        { backgroundColor: color || "white" },
        Styles.borderRadiusLg,
        Styles.justifyCenter,
        Styles.itemsCenter,
      ]}
    >
      <Text
        variant={dense ? "labelLarge" : "headlineSmall"}
        style={[{ color: textColor }, Styles.textBold]}
      >
        {name?.[0]}
      </Text>
    </View>
  )
}

export default MemberIcon

const $badge: ViewStyle = { height: 32, width: 32 }
const $dense: ViewStyle = { height: 24, width: 24 }
