import { spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import React from "react"
import { Pressable, StyleProp, ViewStyle } from "react-native"
import { Icon, Text } from "react-native-paper"
import { VariantProp } from "react-native-paper/lib/typescript/components/Typography/types"
import tinycolor from "tinycolor2"

type TCategoryItem = {
  item: {
    color: string | null
    id?: string | number | null
    name: string | null
    icon: string | null
  } | null
  updateValue?: (
    item: {
      color: string | null
      id?: string | number | null
      name: string | null
      icon: string | null
    } | null,
  ) => void
  iconOnly?: boolean
  mode?: "dense" | "default" | "medium"
}

const modeMapping: Record<
  string,
  { iconSize: number; style: StyleProp<ViewStyle>; textVariant: VariantProp<never> }
> = {
  dense: {
    iconSize: 14,
    style: [Styles.p0],
    textVariant: "labelSmall",
  },
  default: {
    iconSize: 26,
    style: [Styles.pXs],
    textVariant: "titleMedium",
  },
  medium: {
    iconSize: 20,
    style: [Styles.p2xs],
    textVariant: "titleMedium",
  },
}
export function CategoryItem({ item, updateValue, iconOnly, mode = "default" }: TCategoryItem) {
  const buttonColor = tinycolor(item?.color || "").isLight()
    ? tinycolor(item?.color || "")
        .desaturate(20)
        .toString()
    : tinycolor(item?.color || "")
        .brighten(20)
        .toString()
  const textColor = tinycolor(item?.color || "").isLight()
    ? tinycolor(item?.color || "")
        .darken(30)
        .toString()
    : tinycolor(item?.color || "")
        .darken(10)
        .toString()

  const { iconSize, style, textVariant } = modeMapping[mode]

  return (
    <Pressable
      key={item?.id}
      style={[
        $titleStyle,
        style,
        iconOnly && [$iconOnly, { width: iconSize * 1.8, height: iconSize * 1.8 }],
        { backgroundColor: buttonColor },
      ]}
      onPress={() => updateValue?.(item)}
    >
      <Icon size={iconSize} color={textColor} source={item?.icon || ""} />
      {!iconOnly && (
        <Text variant={textVariant} style={{ color: textColor }}>
          {item?.name}
        </Text>
      )}
    </Pressable>
  )
}

const $titleStyle: ViewStyle = {
  flexDirection: "row",
  borderRadius: 8,
  gap: 3,
  justifyContent: "center",
  alignItems: "center",
  paddingHorizontal: spacing.xxs,
}

const $iconOnly: ViewStyle = {
  borderRadius: spacing.lg,
  padding: spacing.xs,
}
