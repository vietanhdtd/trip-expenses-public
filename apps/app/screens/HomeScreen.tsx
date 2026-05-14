import { Expense, useExpenseList } from "@/hooks/expense"
import { useGetSelectedTrip } from "@/hooks/trips"
import { useExpenseSection } from "@/hooks/useExpenseSection"
import { useSettingsState } from "@/hooks/useSettingsState"
import { translate } from "@/i18n"
import { Styles } from "@/theme/styles"
import { ExpenseList, Screen } from "@/components"
import { AppStackScreenProps } from "@/navigators"
import i18n from "i18n-js"
import React, { FC, useEffect, useMemo } from "react"
import { TouchableOpacity, View, ViewStyle } from "react-native"
import { Appbar, Button, Card, FAB, Text } from "react-native-paper"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { spacing } from "@/theme"

interface HomeScreenProps extends AppStackScreenProps<"Home"> {}

export const HomeScreen: FC<HomeScreenProps> = function HomeScreen({ navigation }) {
  const { locale } = useSettingsState()

  const { data: trip, isFetched } = useGetSelectedTrip()

  const { data: expenses, isLoading: isLoadingExpenses } = useExpenseList(trip?.id)
  const noTrip = useMemo(() => !trip || !trip?.id, [trip])

  const insets = useSafeAreaInsets()

  const list = useExpenseSection(expenses?.data as any)

  useEffect(() => {
    if (noTrip && isFetched) {
      toTripsScreen()
    }
  }, [noTrip, isFetched])

  useEffect(() => {
    i18n.locale = locale
  }, [locale])

  const toAddExpense = (expense?: Expense | null) =>
    navigation.push("AddExpense", { tripId: trip?.id, expenseId: expense?.id })

  const toReportScreen = () =>
    navigation.push("ReportsStack", {
      screen: "Reports",
      params: { tripId: trip?.id },
    })

  const toAllExpenses = () => navigation.push("Expenses", { tripId: trip?.id })

  const toTripsScreen = () =>
    navigation.navigate("TripsStack", {
      screen: "Trips",
    })

  return (
    <>
      <Screen
        style={[Styles.flex1, Styles.pSm]}
        contentContainerStyle={[Styles.gapSm, Styles.flex1]}
        preset="fixed"
        header={
          <Appbar.Header elevated mode="small">
            {noTrip && <Appbar.Action icon="format-list-bulleted" onPress={toTripsScreen} />}
            <Appbar.Content
              title={
                !noTrip ? (
                  <TouchableOpacity onPress={toTripsScreen} style={Styles.rowItemsCenter}>
                    <Text
                      variant={(trip?.name?.length || 1) >= 18 ? "titleLarge" : "headlineMedium"}
                    >
                      {trip?.name ?? ""}
                    </Text>
                    <Appbar.Action icon={"chevron-down"} style={[Styles.p0, Styles.m0]} size={25} />
                  </TouchableOpacity>
                ) : null
              }
            />

            {trip?.hasIndividualMember && (
              <Appbar.Action
                icon="account-group"
                size={28}
                onPress={() => navigation.navigate("Members")}
                // onPress={toBudgetsScreen}
              />
            )}
            <Appbar.Action icon="cog" onPress={() => navigation.navigate("Setting")} />
          </Appbar.Header>
        }
      >
        {noTrip && (
          <View style={$noTrip}>
            <Text>{translate("noTrip")}</Text>
            <Button
              onPress={() =>
                navigation.navigate("TripsStack", {
                  screen: "AddTrip",
                })
              }
            >
              {translate("createTripNow")}
            </Button>
          </View>
        )}
        {!noTrip && (
          <View style={[Styles.flex1, Styles.gapSm]}>
            <View style={[Styles.rowItemsCenter, Styles.justifyBetween]}>
              <Text> {translate("recentExpense")}</Text>
              <Button
                onPress={toAllExpenses}
                style={{ minHeight: spacing.xxxs }}
                labelStyle={[Styles.my2xs]}
                hitSlop={{ top: 64, bottom: 64 }}
                compact
                mode="contained"
              >
                {translate("viewAll")}
              </Button>
            </View>
            <Card style={Styles.flex1}>
              <Card.Content style={Styles.flex1}>
                <ExpenseList
                  style={Styles.flex1}
                  list={list.slice(0, 2)}
                  toAddExpense={toAddExpense}
                  trip={trip}
                  isLoading={isLoadingExpenses}
                />
              </Card.Content>
            </Card>
          </View>
        )}
        <View style={[noTrip && Styles.displayNone, { marginBottom: insets.bottom }]}>
          <View style={[Styles.rowItemsCenter, Styles.gapXs]}>
            <FAB
              icon="plus"
              label={translate("addExpense")}
              style={Styles.flex1}
              onPress={() => toAddExpense()}
            />
            <FAB
              icon="poll"
              label={translate("reports")}
              style={Styles.flex1}
              onPress={toReportScreen}
            />
          </View>
        </View>
      </Screen>
    </>
  )
}

const $noTrip: ViewStyle = {
  flex: 1,
  alignItems: "center",
  justifyContent: "center",
}
