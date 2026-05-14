import { CategoryItem } from "@/components/CategoryItem"
import MemberIcon from "@/components/MemberIcon"
import WithMoneyItem from "@/components/WithMoneyItem"
import { useGetBudgets } from "@/hooks/budgets"
import { useGetCategories } from "@/hooks/category"
import { useExpenseList } from "@/hooks/expense"
import { useMemberList } from "@/hooks/members"
import { useGetSelectedTrip, useTripsList } from "@/hooks/trips"
import { translate } from "@/i18n"
import { spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { deviceHeight, isIOS, isWeb } from "@/utils/device"
import { EmptyState, Screen, TripCalculate } from "@/components"
import { ReportsStackScreenProps } from "@/navigators"
import React, { FC, useCallback, useMemo } from "react"
import { FlatList, StyleSheet, TouchableOpacity, View, ViewStyle } from "react-native"
import { Appbar, Card, Divider, Icon, Text, useTheme } from "react-native-paper"

interface ReportScreenProps extends ReportsStackScreenProps<"Reports"> {}

export const ReportScreen: FC<ReportScreenProps> = function ReportScreen({ navigation, route }) {
  const { data: selectedTrip } = useGetSelectedTrip()
  const { data: trips } = useTripsList()
  const tripId = route.params?.tripId ?? selectedTrip?.id
  const trip = trips?.data?.find((item) => String(item.id) === String(tripId)) ?? selectedTrip
  const currency = trip?.currency

  const hasIndividualMember = trip?.hasIndividualMember || false

  const { data: members } = useMemberList(tripId, hasIndividualMember)

  const memberCount = trip?.hasIndividualMember ? members?.data?.length : Number(trip?.member || 0)

  const { data: expenses } = useExpenseList(tripId)
  const { data: budgets } = useGetBudgets(tripId)
  const { data: categories } = useGetCategories()
  const theme = useTheme()
  const totalSpend = useMemo(
    () => expenses?.data?.reduce((acc, cur) => acc + cur.amount, 0) || 1,
    [expenses],
  )

  const expenseByCategory = useMemo(() => {
    const ids = [...new Set(expenses?.data?.map((i) => String(i.categoryId ?? "")))]
    return ids.map((c) => {
      const data = expenses?.data?.filter((e) => String(e.categoryId ?? "") === c) || []
      const category = categories?.data?.find((i) => String(i.id) === c) || null
      const sum = data.reduce((acc, cur) => acc + cur.amount, 0)
      return {
        category,
        sum,
      }
    })
  }, [expenses, categories])

  const reportForEachMember = useMemo(() => {
    return members?.data?.map((m) => {
      const listExpense =
        expenses?.data?.filter((e) => (e.participantIds as any)?.includes(m.id)) || []
      const listBudget = budgets?.data?.filter((e) => (e.memberIds as any)?.includes(m.id)) || []

      const sumExpense = listExpense.reduce(
        (acc, cur) => acc + cur.amount / (cur?.participantIds?.length ?? 1),
        0,
      )
      const sumBudget = listBudget.reduce(
        (acc, cur) => acc + (cur?.amount ?? 0) / (cur?.memberIds?.length ?? 1),
        0,
      )
      const remaining = sumBudget - sumExpense
      return {
        member: m,
        remaining,
        sumExpense,
        sumBudget,
        expenses: listExpense,
        budgets: listBudget,
      }
    })
  }, [expenses, budgets, members])

  const totalSpending = useMemo(
    () => expenseByCategory.reduce((acc, cur) => acc + cur.sum, 0),
    [expenseByCategory],
  )

  const totalBudget = useMemo(
    () => budgets?.data?.reduce((acc, cur) => acc + (cur?.amount || 0), 0) || 0,
    [budgets],
  )

  const renderMemberReport = useCallback(({ item }: any) => {
    return (
      <TouchableOpacity
        onPress={() =>
          navigation.push("ReportByMember", {
            tripId,
            memberId: item.member?.id,
          })
        }
        style={Styles.pySm}
      >
        <View style={[Styles.rowItemsCenter, Styles.justifyBetween, Styles.gapXs, Styles.pbXs]}>
          <View style={[Styles.rowItemsCenter, Styles.gapXs]}>
            <MemberIcon dense color={item.member.color || ""} name={item.member.name || ""} />
            <Text variant="bodyLarge">{item.member?.name}</Text>
          </View>
          <Icon size={24} source="chevron-right" />
        </View>
        <View style={[Styles.rowItemsCenter, Styles.flex1]}>
          <WithMoneyItem
            style={[Styles.col, Styles.gap0, Styles.flex1, Styles.itemsStart]}
            heading={
              <Text variant="labelMedium" style={{ color: theme.colors.outline }}>
                {translate("totalBudget")}
              </Text>
            }
            amount={item.sumBudget}
            currencyCode={currency}
            dense
          />
          <View style={[verticleLine, { backgroundColor: theme.colors.outlineVariant }]} />
          <WithMoneyItem
            style={[Styles.col, Styles.gap0, Styles.flex1]}
            heading={
              <Text variant="labelMedium" style={{ color: theme.colors.outline }}>
                {translate("spending")}
              </Text>
            }
            amount={item.sumExpense}
            currencyCode={currency}
            dense
          />
          <View style={[verticleLine, { backgroundColor: theme.colors.outlineVariant }]} />

          <WithMoneyItem
            style={[Styles.col, Styles.gap0, Styles.flex1, Styles.itemsEnd]}
            heading={
              <Text variant="labelMedium" style={{ color: theme.colors.outline }}>
                {translate("remaining")}
              </Text>
            }
            amount={item.remaining}
            currencyCode={currency}
            dense
          />
        </View>
      </TouchableOpacity>
    )
  }, [])

  return (
    <Screen
      style={$root}
      contentContainerStyle={[Styles.pMd, Styles.gapSm]}
      statusBarStyle={isIOS ? "light" : "auto"}
      header={
        <Appbar.Header statusBarHeight={isIOS ? 0 : undefined} elevated>
          <Appbar.Action icon={"close"} isLeading onPress={navigation.goBack} />
          <Appbar.Content title={translate("reports")} />
        </Appbar.Header>
      }
      preset="scroll"
    >
      <TripCalculate
        remaining={totalBudget - totalSpending}
        totalBudget={totalBudget}
        totalSpending={totalSpending}
        trip={trip}
      />

      {hasIndividualMember ? (
        <>
          <Text variant="bodyLarge" style={Styles.textBold}>
            {translate("reportByMember")}:
          </Text>
          <Card style={Styles.py0}>
            <Card.Content style={Styles.py0}>
              <FlatList
                scrollEnabled={isWeb}
                data={reportForEachMember}
                keyExtractor={(item) => `${item.member?.id}`}
                ListEmptyComponent={
                  <View style={Styles.myLg}>
                    <EmptyState
                      emptyText={
                        members?.data?.length === 0
                          ? translate("noMemberAdded")
                          : translate("noExpenseCreated")
                      }
                    />
                  </View>
                }
                ItemSeparatorComponent={() => <Divider />}
                renderItem={renderMemberReport}
              />
            </Card.Content>
          </Card>
        </>
      ) : (
        <Card>
          <Card.Content>
            <View style={[Styles.rowItemsCenter, Styles.justifyBetween]}>
              <Text variant="bodyLarge">{translate("members")}</Text>
              <Text variant="labelLarge">
                {translate("numMember", { count: memberCount || 0 })}
              </Text>
            </View>
            <Divider style={Styles.myXs} />
            <WithMoneyItem
              heading={<Text variant="bodyLarge">{translate("averageSpending")}</Text>}
              amount={totalSpending / (memberCount || 1)}
              currencyCode={currency}
              dense
            />
            <WithMoneyItem
              heading={<Text variant="bodyLarge">{translate("averageBudget")}</Text>}
              amount={totalBudget / (memberCount || 1)}
              currencyCode={currency}
              dense
            />
          </Card.Content>
        </Card>
      )}

      <Text variant="bodyLarge" style={Styles.textBold}>
        {translate("catgegories")}:
      </Text>
      <Card>
        <Card.Content style={Styles.gapSm}>
          {expenseByCategory && expenseByCategory?.length > 0 && (
            <View
              style={[
                Styles.relative,
                Styles.rowItemsCenter,
                Styles.borderRadius2xs,
                Styles.overflowHidden,
              ]}
            >
              {expenseByCategory.map((i, index) => (
                <View
                  key={`${i.category?.id}_${index}`}
                  style={{
                    height: spacing.md,
                    backgroundColor: i.category?.color || "",
                    width: `${(i.sum * 100) / totalSpend}%`,
                  }}
                />
              ))}
            </View>
          )}
          <FlatList
            scrollEnabled={isWeb}
            data={expenseByCategory}
            keyExtractor={(item, index) => `${item.category?.id}_${index}`}
            contentContainerStyle={Styles.gapXs}
            ListEmptyComponent={<EmptyState emptyText={translate("noExpenseCreated")} />}
            renderItem={({ item, index }) => (
              <WithMoneyItem
                key={`${item.category?.id}_${index}`}
                heading={<CategoryItem item={item?.category} mode="medium" />}
                amount={item?.sum}
                dense
                currencyCode={currency}
              />
            )}
          />
        </Card.Content>
      </Card>
      <View style={{ height: deviceHeight / 8 }} />
    </Screen>
  )
}

const $root: ViewStyle = {
  flex: 1,
}

const verticleLine: ViewStyle = {
  height: "100%",
  width: StyleSheet.hairlineWidth,
  backgroundColor: "#909090",
}
