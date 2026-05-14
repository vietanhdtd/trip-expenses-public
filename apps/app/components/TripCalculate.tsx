import React from "react"
import { Card, Icon, Text, useTheme } from "react-native-paper"
import { Styles } from "@/theme/styles"
import WithMoneyItem from "./WithMoneyItem"
import { Trip } from "@/hooks/trips"
import { translate } from "@/i18n"
import { StyleProp, ViewStyle } from "react-native"

type TTripCalculate = {
  trip: Trip | null | undefined
  totalBudget: number
  totalSpending: number
  remaining: number
  toBudgetsScreen?: () => void
  toAllExpense?: () => void
  style?: StyleProp<ViewStyle>
}
export const TripCalculate = ({
  trip,
  totalBudget,
  totalSpending,
  remaining,
  toBudgetsScreen,
  toAllExpense,
  style,
}: TTripCalculate) => {
  const theme = useTheme()

  return (
    <Card style={style}>
      <Card.Content style={[Styles.gap2xs]}>
        <WithMoneyItem
          onPress={toBudgetsScreen}
          heading={
            <Text variant="titleMedium" style={Styles.textMedium}>
              {translate("totalBudget")}
            </Text>
          }
          style={[
            { backgroundColor: theme.colors.primaryContainer },
            Styles.borderRadiusXs,
            Styles.py2xs,
          ]}
          amount={totalBudget}
          amountVariant="titleMedium"
          currencyCode={trip?.currency}
          trailing={toBudgetsScreen && <Icon size={22} source={"dots-vertical"} />}
        />

        <WithMoneyItem
          onPress={toAllExpense}
          heading={
            <Text variant="titleMedium" style={Styles.textMedium}>
              {translate("spending")}
            </Text>
          }
          style={[
            { backgroundColor: theme.colors.tertiaryContainer },
            Styles.borderRadiusXs,
            Styles.py2xs,
          ]}
          amount={totalSpending}
          amountVariant="titleMedium"
          currencyCode={trip?.currency}
          trailing={toBudgetsScreen && <Icon size={22} source={"dots-vertical"} />}
        />

        <WithMoneyItem
          heading={
            <Text variant="titleMedium" style={Styles.textMedium}>
              {translate("remaining")}
            </Text>
          }
          style={[Styles.borderRadiusXs, Styles.py2xs]}
          amount={remaining}
          amountVariant="titleMedium"
          currencyCode={trip?.currency}
        />
      </Card.Content>
    </Card>
  )
}
