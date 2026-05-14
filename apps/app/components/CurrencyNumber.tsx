import React from "react"
import {
  formatCurrencyValue,
  getCurrencyDisplaySymbol,
  getCurrencySymbolPosition,
} from "@/utils/currency"
import { StyleProp, ViewStyle } from "react-native"
import { Text, useTheme } from "react-native-paper"
import { VariantProp } from "react-native-paper/lib/typescript/components/Typography/types"

type TCurrencyNumber = {
  amount?: number
  currencyCode?: string | null
  amountVariant?: VariantProp<never>
  currencyVariant?: VariantProp<never>
  style?: StyleProp<ViewStyle>
  color?: string | null
}
function CurrencyNumber(props: TCurrencyNumber) {
  const theme = useTheme()
  const amount = props.amount ?? 0

  const amountVariant = "titleLarge"
  const currencyVariant = props.currencyVariant ?? "titleMedium"
  const currencySymbol = getCurrencyDisplaySymbol(props.currencyCode)
  const currencyPosition = getCurrencySymbolPosition(props.currencyCode)

  const isNegative = amount < 0 ? { color: theme.colors.error } : null

  return (
    <Text
      style={[isNegative, props.color ? { color: props.color } : null]}
      variant={props.amountVariant || amountVariant}
    >
      {!!currencySymbol && currencyPosition === "prefix" && (
        <Text
          style={[isNegative, props.color ? { color: props.color } : null]}
          variant={currencyVariant}
        >
          {currencySymbol.length > 1 ? `${currencySymbol} ` : currencySymbol}
        </Text>
      )}
      {formatCurrencyValue(amount, props.currencyCode)}
      {!!currencySymbol && currencyPosition === "suffix" && (
        <Text
          style={[isNegative, props.color ? { color: props.color } : null]}
          variant={currencyVariant}
        >
          {` ${currencySymbol}`}
        </Text>
      )}
    </Text>
  )
}

export default CurrencyNumber
