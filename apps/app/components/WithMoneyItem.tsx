import { Styles } from "@/theme/styles"
import React, { useMemo } from "react"
import { StyleProp, TouchableOpacity, View, ViewStyle } from "react-native"
import { VariantProp } from "react-native-paper/lib/typescript/components/Typography/types"
import CurrencyNumber from "./CurrencyNumber"

type TWithMoneyItem = {
  amount?: number
  currencyCode?: string | null
  amountColor?: string | null
  heading?: React.ReactNode
  trailing?: React.ReactNode
  amountVariant?: VariantProp<never>
  currencyVariant?: VariantProp<never>
  style?: StyleProp<ViewStyle>
  dense?: boolean
  onPress?: () => void
}

function WithMoneyItem({ heading, dense, trailing, ...props }: TWithMoneyItem) {
  const amount = props.amount ?? 0
  const amountVariant = dense ? "titleMedium" : "titleLarge"
  const defaultStyles = dense ? [] : [Styles.pyXs, Styles.pxXs]

  const Comp = useMemo<React.ElementType>(
    () => (props.onPress ? TouchableOpacity : View),
    [props.onPress],
  )

  return (
    <Comp
      style={[
        Styles.rowItemsCenter,
        Styles.gapXs,
        Styles.justifyBetween,
        ...defaultStyles,
        props.style,
      ]}
      onPress={props.onPress}
    >
      {heading}
      <View style={[Styles.rowItemsCenter, Styles.gap3xs]}>
        <CurrencyNumber
          amountVariant={props.amountVariant ?? amountVariant}
          amount={amount}
          currencyVariant={props.currencyVariant}
          currencyCode={props.currencyCode}
          color={props.amountColor}
        />
        {trailing}
      </View>
    </Comp>
  )
}

export default WithMoneyItem
