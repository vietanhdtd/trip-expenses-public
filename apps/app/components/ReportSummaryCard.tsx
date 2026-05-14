import { translate } from "@/i18n"
import { Styles } from "@/theme/styles"
import React from "react"
import { Card, Divider, Text } from "react-native-paper"
import WithMoneyItem from "./WithMoneyItem"
import { StyleProp, ViewStyle } from "react-native"

type TReportSummaryCard = {
  sumBudget: number
  currencyCode?: string | null
  sumExpense: number
  remaining: number
  style?: StyleProp<ViewStyle>
}
export const ReportSummaryCard = (props: TReportSummaryCard) => {
  return (
    <Card style={props.style}>
      <Card.Content>
        <WithMoneyItem
          heading={<Text variant="bodyLarge">{translate("totalBudgets")}</Text>}
          amount={props.sumBudget || 0}
          currencyCode={props.currencyCode}
          dense
        />
        <WithMoneyItem
          heading={<Text variant="bodyLarge">{translate("totalSpending")}</Text>}
          amount={props.sumExpense}
          currencyCode={props.currencyCode}
          dense
        />
        <Divider style={Styles.myXs} />
        <WithMoneyItem
          heading={<Text variant="bodyLarge">{translate("remaining")}</Text>}
          amount={props.remaining}
          currencyCode={props.currencyCode}
          dense
        />
      </Card.Content>
    </Card>
  )
}
