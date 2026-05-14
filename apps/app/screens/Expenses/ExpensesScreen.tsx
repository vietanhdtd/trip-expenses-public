import WithMoneyItem from "@/components/WithMoneyItem"
import { Expense, useExpenseList } from "@/hooks/expense"
import { useExpenseSection } from "@/hooks/useExpenseSection"
import { useGetSelectedTrip, useTripsList } from "@/hooks/trips"
import { translate } from "@/i18n"
import { Styles } from "@/theme/styles"
import { isIOS } from "@/utils/device"
import { ExpenseList, Screen } from "@/components"
import { AppStackScreenProps } from "@/navigators"
import React, { FC, useMemo } from "react"
import { ViewStyle } from "react-native"
import { Appbar, Text, useTheme } from "react-native-paper"

interface ExpensesScreenProps extends AppStackScreenProps<"Expenses"> {}

export const ExpensesScreen: FC<ExpensesScreenProps> = function ExpensesScreen({
  navigation,
  route,
}) {
  const { data: selectedTrip } = useGetSelectedTrip()
  const { data: trips } = useTripsList()
  const tripId = route.params?.tripId ?? selectedTrip?.id
  const trip = trips?.data?.find((item) => String(item.id) === String(tripId)) ?? selectedTrip
  const { data: expenses } = useExpenseList(tripId)

  const theme = useTheme()

  const list = useExpenseSection(
    expenses?.data?.map((expense) => ({ ...expense, categories: expense.categories ?? null })),
  )

  const totalToDate = useMemo(() => list.reduce((acc, cur) => acc + cur.sum, 0), [list])

  const toAddExpense = (expense?: Expense | null) =>
    navigation.push("AddExpense", { tripId: trip?.id, expenseId: expense?.id })

  return (
    <>
      <Screen
        style={$root}
        contentContainerStyle={Styles.flex1}
        preset="fixed"
        statusBarStyle={isIOS ? "light" : "auto"}
        header={
          <Appbar.Header elevated statusBarHeight={isIOS ? 0 : undefined}>
            <Appbar.Action icon="close" isLeading onPress={navigation.goBack} />

            <Appbar.Content title={translate("allExpense")} />
            <Appbar.Action icon="plus" size={28} onPress={() => toAddExpense()} />
          </Appbar.Header>
        }
      >
        <WithMoneyItem
          style={{ backgroundColor: theme.colors.tertiaryContainer }}
          amount={totalToDate}
          currencyCode={trip?.currency}
          heading={<Text variant="titleMedium">{translate("total")}</Text>}
        />
        <ExpenseList list={list} toAddExpense={toAddExpense} trip={trip} />
      </Screen>
    </>
  )
}

const $root: ViewStyle = {
  flex: 1,
}
