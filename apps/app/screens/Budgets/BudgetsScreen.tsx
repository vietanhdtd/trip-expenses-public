import React, { FC, useMemo, useState } from "react"
import { FlatList, View, ViewStyle } from "react-native"
import { ReportsStackScreenProps } from "@/navigators"
import { EmptyState, Screen, useAppAlert } from "@/components"
import { Budget, useGetBudgets, useRemoveBudget } from "@/hooks/budgets"
import WithMoneyItem from "@/components/WithMoneyItem"
import dayjs from "dayjs"
import { Appbar, Divider, IconButton, Menu, Text, useTheme } from "react-native-paper"
import { Styles } from "@/theme/styles"
import { useMemberList } from "@/hooks/members"
import { useGetSelectedTrip, useTripsList } from "@/hooks/trips"
import { translate } from "@/i18n"
import { isIOS } from "@/utils/device"

interface BudgetsScreenProps extends ReportsStackScreenProps<"Budgets"> {}

export const BudgetsScreen: FC<BudgetsScreenProps> = function BudgetsScreen({ navigation, route }) {
  const { data: selectedTrip } = useGetSelectedTrip()
  const { data: trips } = useTripsList()
  const tripId = route.params?.tripId ?? selectedTrip?.id
  const trip = trips?.data?.find((item) => String(item.id) === String(tripId)) ?? selectedTrip
  const currency = trip?.currency
  const hasIndividualMember = trip?.hasIndividualMember || false

  const { data: members } = useMemberList(tripId, hasIndividualMember)
  const { data: budgets } = useGetBudgets(tripId)
  const deleteBudget = useRemoveBudget()
  const theme = useTheme()
  const [selectedBudget, setSelectedBudget] = useState<Budget | null>(null)
  const { alert } = useAppAlert()

  const totalBudget = useMemo(
    () => budgets?.data?.reduce((acc, cur) => acc + (cur?.amount || 0), 0) || 0,
    [budgets],
  )

  const toAddBudget = (budget?: Budget | null) => {
    navigation.push("AddBudget", { tripId, budgetId: budget?.id })
    setSelectedBudget(null)
  }

  const confirmDeleteBudget = async (budget: Budget) => {
    if (!budget.id || !tripId) return
    try {
      await deleteBudget.mutateAsync({ id: budget.id, tripId })
    } catch (error) {
      alert(error instanceof Error ? error.message : translate("serverMessages.COMMON_UNKNOWN_ERROR"))
    }
  }

  const renderItem = ({ item }: { item: Budget }) => {
    return (
      <WithMoneyItem
        key={item.id}
        heading={
          <View style={[Styles.justifyCenter, Styles.flex1]}>
            <Text variant="titleMedium" style={{ color: theme.colors.outline }}>
              {dayjs(item.date).format("ddd - DD/MM/YYYY")}
            </Text>
            {!!item.note && <Text variant="labelLarge">{item.note}</Text>}
            {hasIndividualMember && item?.memberIds && (
              <Text style={{ color: theme.colors.outline }}>
                {item?.memberIds?.length >= (members?.data || [])?.length
                  ? translate("allMember")
                  : translate("numMember", { count: item?.memberIds?.length })}
              </Text>
            )}
          </View>
        }
        amountVariant="titleMedium"
        style={[Styles.pxSm, Styles.pyMd]}
        amount={item.amount || 0}
        currencyCode={currency}
        onPress={() => toAddBudget(item)}
        trailing={
          <Menu
            visible={selectedBudget?.id === item.id}
            onDismiss={() => setSelectedBudget(null)}
            anchor={<IconButton icon="dots-vertical" onPress={() => setSelectedBudget(item)} />}
          >
            <Menu.Item leadingIcon="pencil" title={translate("edit")} onPress={() => toAddBudget(item)} />
            <Menu.Item
              leadingIcon="delete"
              title={translate("delete")}
              onPress={() => {
                setSelectedBudget(null)
                alert(translate("notice"), translate("deleteConfirm"), [
                  { text: translate("cancel") },
                  { text: "OK", style: "destructive", onPress: () => confirmDeleteBudget(item) },
                ])
              }}
            />
          </Menu>
        }
      />
    )
  }
  return (
    <Screen
      style={$root}
      preset="fixed"
      statusBarStyle={isIOS ? "light" : "auto"}
      contentContainerStyle={[Styles.flex1]}
      header={
        <Appbar.Header statusBarHeight={isIOS ? 0 : undefined} elevated>
          <Appbar.Action icon={"close"} isLeading onPress={navigation.goBack} />
          <Appbar.Content title={translate("budgets")} />
          <Appbar.Action icon={"plus"} size={28} onPress={() => toAddBudget()} />
        </Appbar.Header>
      }
    >
      <FlatList
        data={budgets?.data}
        contentContainerStyle={[Styles.flexGrow1]}
        ItemSeparatorComponent={() => <Divider />}
        stickyHeaderIndices={[0]}
        keyExtractor={(i) => `${i.id}`}
        ListFooterComponent={<View style={Styles.pb3xl} />}
        ListHeaderComponent={() => (
          <WithMoneyItem
            style={{ backgroundColor: theme.colors.primaryContainer }}
            amount={totalBudget}
            currencyCode={currency}
            heading={<Text variant="titleMedium">{translate("total")}</Text>}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            action={() => toAddBudget()}
            emptyText={translate("noBudgetCreated")}
            buttonText={translate("addBudgetNow")}
          />
        }
        renderItem={renderItem}
      />
    </Screen>
  )
}

const $root: ViewStyle = {
  flex: 1,
}
