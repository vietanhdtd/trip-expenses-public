import React from "react"
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native"
import { Icon, useTheme } from "react-native-paper"
import tinycolor from "tinycolor2"

type PaperIconSource = React.ComponentProps<typeof Icon>["source"]
type Density = "sparse" | "normal" | "dense"

export type BackdropItem = {
  left: number | `${number}%`
  top: number | `${number}%`
  rotate?: `${number}deg`
  scale?: number
  opacity?: number
  size?: number
}

export interface ThemedBackdropProps {
  style?: StyleProp<ViewStyle>
  items?: BackdropItem[]
  icon?: PaperIconSource
  iconSize?: number
  iconColor?: string
  iconOpacity?: number
  backgroundColor?: string
  backgroundOpacity?: number
  density?: Density
}

const BASE_ITEMS: BackdropItem[] = [
  { left: "4%", top: "4%", rotate: "-6deg" },
  { left: "32%", top: "4%", rotate: "0deg" },
  { left: "58%", top: "8%", rotate: "-12deg" },
  { left: "77%", top: "3%", rotate: "8deg" },
  { left: "18%", top: "19%", rotate: "0deg" },
  { left: "36%", top: "15%", rotate: "6deg" },
  { left: "68%", top: "17%", rotate: "-10deg" },
  { left: "90%", top: "18%", rotate: "0deg" },
  { left: "10%", top: "38%", rotate: "9deg" },
  { left: "34%", top: "39%", rotate: "0deg" },
  { left: "71%", top: "43%", rotate: "-14deg" },
  { left: "89%", top: "39%", rotate: "-7deg" },
  { left: "7%", top: "61%", rotate: "2deg" },
  { left: "26%", top: "59%", rotate: "-10deg" },
  { left: "52%", top: "57%", rotate: "8deg" },
  { left: "80%", top: "57%", rotate: "4deg" },
  { left: "5%", top: "77%", rotate: "-8deg" },
  { left: "22%", top: "81%", rotate: "10deg" },
  { left: "61%", top: "78%", rotate: "0deg" },
  { left: "86%", top: "82%", rotate: "-5deg" },
]

const DENSE_ITEMS: BackdropItem[] = [
  { left: "12%", top: "10%", rotate: "6deg", scale: 0.9, opacity: 0.9 },
  { left: "46%", top: "24%", rotate: "-6deg", scale: 0.95, opacity: 0.85 },
  { left: "79%", top: "29%", rotate: "11deg", scale: 0.92, opacity: 0.85 },
  { left: "41%", top: "67%", rotate: "-9deg", scale: 0.88, opacity: 0.85 },
  { left: "73%", top: "72%", rotate: "7deg", scale: 0.9, opacity: 0.85 },
  { left: "15%", top: "89%", rotate: "-4deg", scale: 0.86, opacity: 0.82 },
]

const getItemsForDensity = (density: Density) => {
  switch (density) {
    case "sparse":
      return BASE_ITEMS.filter((_, index) => index % 2 === 0)
    case "dense":
      return [...BASE_ITEMS, ...DENSE_ITEMS]
    case "normal":
    default:
      return BASE_ITEMS
  }
}

export function ThemedBackdrop(props: ThemedBackdropProps) {
  const {
    style,
    items,
    icon = "receipt-text-outline",
    iconSize = 56,
    iconColor,
    iconOpacity,
    backgroundColor,
    backgroundOpacity = 1,
    density = "normal",
  } = props
  const theme = useTheme()

  const resolvedItems = items ?? getItemsForDensity(density)

  const resolvedBackground = tinycolor(backgroundColor ?? theme.colors.background)
    .setAlpha(backgroundOpacity)
    .toRgbString()

  const resolvedIconColor = tinycolor(iconColor ?? theme.colors.primary)
    .setAlpha(iconOpacity ?? (theme.dark ? 0.18 : 0.42))
    .toRgbString()

  return (
    <View pointerEvents="none" style={[styles.container, { backgroundColor: resolvedBackground }, style]}>
      {resolvedItems.map((item, index) => (
        <View
          key={`${String(item.left)}-${String(item.top)}-${index}`}
          style={[
            styles.item,
            {
              left: item.left,
              top: item.top,
              opacity: item.opacity ?? 1,
              transform: [{ rotate: item.rotate ?? "0deg" }, { scale: item.scale ?? 1 }],
            },
          ]}
        >
          <Icon color={resolvedIconColor} size={item.size ?? iconSize} source={icon} />
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
  },
  item: {
    position: "absolute",
  },
})
