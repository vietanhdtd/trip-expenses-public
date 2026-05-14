import MemberIcon from "@/components/MemberIcon"
import WithMoneyItem from "@/components/WithMoneyItem"
import { Budget, useGetBudgets } from "@/hooks/budgets"
import { Expense, useExpenseList } from "@/hooks/expense"
import { useMemberList } from "@/hooks/members"
import { Trip, useGetSelectedTrip, useTripsList } from "@/hooks/trips"
import { useExpenseSection } from "@/hooks/useExpenseSection"
import { translate } from "@/i18n"
import { goBack, ReportsStackScreenProps } from "@/navigators"
import { Styles } from "@/theme/styles"
import { isIOS } from "@/utils/device"
import { generateHtmlContent } from "@/utils/reportGenerator"
import { ExpenseList, Screen, TripCalculate } from "@/components"
import dayjs from "dayjs"
import * as Print from "expo-print"
import * as Sharing from "expo-sharing"
import React, { FC, useMemo } from "react"
import { FlatList, useWindowDimensions, View, ViewStyle } from "react-native"
import { Appbar, Divider, Text, useTheme } from "react-native-paper"
import { SceneRendererProps, TabBar, TabView } from "react-native-tab-view"

type TBudgets = {
  trip?: Trip | null
  remaining: number
  sumBudget: number
  sumExpense: number
  budgetByMember: Budget[]
}
type TExpenses = {
  trip?: Trip | null
  remaining: number
  sumBudget: number
  sumExpense: number
  expensesByMemberSection: {
    title: string
    data: Expense[]
    sum: number
  }[]
}
const Budgets = ({ budgetByMember, trip, remaining, sumBudget, sumExpense }: TBudgets) => {
  const theme = useTheme()

  return (
    <FlatList
      data={budgetByMember}
      contentContainerStyle={[Styles.flexGrow1]}
      showsVerticalScrollIndicator={false}
      ItemSeparatorComponent={() => <Divider />}
      keyExtractor={(i) => `${i.id}`}
      ListHeaderComponent={
        <TripCalculate
          remaining={remaining}
          totalBudget={sumBudget}
          totalSpending={sumExpense}
          trip={trip}
          style={Styles.mMd}
        />
      }
      ListFooterComponent={<View style={Styles.pb3xl} />}
      renderItem={({ item }) => (
        <WithMoneyItem
          key={item.id}
          heading={
            <View style={[Styles.justifyCenter, Styles.flex1]}>
              <Text variant="titleMedium" style={{ color: theme.colors.outline }}>
                {dayjs(item.date).format("ddd - DD/MM/YYYY")}
              </Text>
              {!!item.note && <Text variant="labelLarge">{item.note}</Text>}
            </View>
          }
          amountVariant="titleMedium"
          style={[Styles.pxSm, Styles.pyMd]}
          amount={item.amount || 0}
          currencyCode={trip?.currency}
        />
      )}
    />
  )
}

const Expenses = ({
  expensesByMemberSection,
  remaining,
  sumBudget,
  sumExpense,
  trip,
}: TExpenses) => {
  return (
    <ExpenseList
      ListHeaderComponent={
        <TripCalculate
          remaining={remaining}
          totalBudget={sumBudget}
          totalSpending={sumExpense}
          trip={trip}
          style={Styles.mMd}
        />
      }
      list={expensesByMemberSection}
      trip={trip}
    />
  )
}

interface ReportByMemberScreenProps extends ReportsStackScreenProps<"ReportByMember"> {}

export const ReportByMemberScreen: FC<ReportByMemberScreenProps> = function ReportByMemberScreen({
  route,
}) {
  const layout = useWindowDimensions()
  const theme = useTheme()
  const { data: selectedTrip } = useGetSelectedTrip()
  const { data: trips } = useTripsList()
  const tripId = route.params?.tripId ?? selectedTrip?.id
  const trip = trips?.data?.find((item) => String(item.id) === String(tripId)) ?? selectedTrip
  const { data: members } = useMemberList(tripId, !!trip?.hasIndividualMember)
  const { data: allExpenses } = useExpenseList(tripId)
  const { data: allBudgets } = useGetBudgets(tripId)

  const member = members?.data?.find((item) => String(item.id) === String(route.params?.memberId)) ?? null

  const expenses = useMemo(
    () => allExpenses?.data?.filter((expense) => expense.participantIds?.includes(String(route.params?.memberId))) ?? [],
    [allExpenses, route.params?.memberId],
  )
  const budgets = useMemo(
    () => allBudgets?.data?.filter((budget) => budget.memberIds?.includes(String(route.params?.memberId))) ?? [],
    [allBudgets, route.params?.memberId],
  )
  const sumExpense = useMemo(
    () => expenses.reduce((acc, cur) => acc + cur.amount / (cur.participantIds?.length ?? 1), 0),
    [expenses],
  )
  const sumBudget = useMemo(
    () => budgets.reduce((acc, cur) => acc + (cur.amount ?? 0) / (cur.memberIds?.length ?? 1), 0),
    [budgets],
  )
  const remaining = sumBudget - sumExpense
  const [index, setIndex] = React.useState(0)
  const [routes] = React.useState([
    { key: "first", title: translate("budgets") },
    { key: "second", title: translate("totalSpending") },
  ])

  const expensesByMember = useMemo(() => {
    return expenses.map((i) => ({ ...i, amount: i.amount / (i.participantIds?.length || 1) }))
  }, [expenses])

  const budgetByMember = useMemo(() => {
    return budgets.map((i) => ({
      ...i,
      amount: (i.amount || 0) / ((i.memberIds || i.member_ids)?.length || 1),
    }))
  }, [budgets])

  const expensesByMemberSection = useExpenseSection(expensesByMember)

  const createPDF = async () => {
    const html = generateHtmlContent({
      budgets: budgetByMember,
      currencyCode: trip?.currency,
      expenses,
      memberName: member?.name || "",
      remaining,
      totalBudget: sumBudget,
      totalExpense: sumExpense,
      tripName: trip?.name || "",
    })
    console.log("html: ", html)
    try { 
      const { uri } = await Print.printToFileAsync({
        html,
        margins: { bottom: 20, left: 20, right: 20, top: 60 },
      })
      await Sharing.shareAsync(uri, { UTI: ".pdf", mimeType: "application/pdf" })
    } catch (err) {
      console.error(err)
    }
  }

  const renderScene = ({
    route,
  }: SceneRendererProps & { route: { key: string; title: string } }) => {
    switch (route.key) {
      case "first":
        return (
          <Budgets
            trip={trip}
            sumBudget={sumBudget}
            sumExpense={sumExpense}
            remaining={remaining}
            budgetByMember={budgetByMember}
          />
        )
      case "second":
        return (
          <Expenses
            sumBudget={sumBudget}
            sumExpense={sumExpense}
            remaining={remaining}
            trip={trip}
            expensesByMemberSection={expensesByMemberSection}
          />
        )
      default:
        return null
    }
  }

  return (
    <Screen
      style={$root}
      contentContainerStyle={Styles.flex1}
      preset="fixed"
      statusBarStyle={isIOS ? "light" : "auto"}
      header={
        <Appbar.Header elevated statusBarHeight={isIOS ? 0 : undefined}>
          <Appbar.Action icon="close" isLeading onPress={goBack} />
          <Appbar.Content
            title={
              <View style={[Styles.rowItemsCenter, Styles.gapXs, Styles.mrLg]}>
                <MemberIcon color={member?.color || ""} name={member?.name || ""} />
                <Text variant="titleLarge">{member?.name}</Text>
              </View>
            }
          />
          <Appbar.Action icon="export-variant" onPress={createPDF} />
        </Appbar.Header>
      }
    >
      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        lazy
        commonOptions={{
          label: ({ route }) => <Text>{route.title}</Text>,
        }}
        renderTabBar={(props) => (
          <TabBar
            {...props}
            indicatorStyle={{ backgroundColor: theme.colors.secondary }}
            style={{ backgroundColor: theme.colors.background }}
          />
        )}
        initialLayout={{ width: layout.width }}
      />
    </Screen>
  )
}

const $root: ViewStyle = {
  flex: 1,
}
