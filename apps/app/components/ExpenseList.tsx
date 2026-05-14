import { Expense } from "@/hooks/expense"
import { useMemberList } from "@/hooks/members"
import { Trip } from "@/hooks/trips"
import { translate } from "@/i18n"
import { Styles } from "@/theme/styles"
import React from "react"
import { SectionList, StyleProp, View, ViewStyle } from "react-native"
import { Divider, Text, useTheme } from "react-native-paper"
import { CategoryItem } from "./CategoryItem"
import { EmptyState } from "./EmptyState"
import WithMoneyItem from "./WithMoneyItem"

type TExpenseList = {
  list: {
    title: string
    data: Expense[]
    sum: number
  }[]
  trip: Trip | null | undefined
  toAddExpense?: (item: Expense) => void
  style?: StyleProp<ViewStyle>
  ListHeaderComponent?: React.ReactElement
  isLoading?: boolean
}
export const ExpenseList = ({
  list,
  toAddExpense,
  trip,
  style,
  ListHeaderComponent,
  isLoading,
}: TExpenseList) => {
  const hasIndividualMember = trip?.hasIndividualMember || false
  const { data: members } = useMemberList(trip?.id, hasIndividualMember)
  const theme = useTheme()

  return (
    <SectionList
      style={style}
      sections={list || []}
      keyExtractor={(i) => `${i.id}`}
      showsVerticalScrollIndicator={false}
      ListFooterComponent={<View style={Styles.pb3xl} />}
      ListEmptyComponent={
        <EmptyState
          loading={isLoading}
          // action={() => navigation.navigate("AddMember")}
          emptyText={translate("noExpenseCreated")}
          // buttonText={translate("addNewMember")}
        />
      }
      ListHeaderComponent={ListHeaderComponent}
      contentContainerStyle={[Styles.flexGrow1]}
      ItemSeparatorComponent={() => <Divider />}
      renderSectionHeader={({ section: { title, sum } }) => (
        <WithMoneyItem
          heading={<Text variant="titleMedium">{title}</Text>}
          amount={sum}
          dense
          style={[Styles.py2xs, Styles.pxXs, { backgroundColor: theme.colors.secondaryContainer }]}
          currencyCode={trip?.currency}
          amountColor={theme.colors.outline}
        />
      )}
      renderItem={({ item }) => (
        <WithMoneyItem
          onPress={() => toAddExpense?.(item)}
          heading={
            <View pointerEvents="none" style={[Styles.rowItemsCenter, Styles.gapXs, Styles.flex1]}>
              <CategoryItem iconOnly item={item?.categories} mode="medium" />
              <View style={[Styles.col, Styles.itemsStart, Styles.flex1]}>
                <Text>{item?.note ? item?.note : item?.categories?.name}</Text>
                {hasIndividualMember && item?.participantIds && (
                  <Text style={{ color: theme.colors.outline }}>
                    {item?.participantIds?.length >= (members?.data || [])?.length
                      ? translate("allMember")
                      : translate("numMember", { count: item?.participantIds?.length })}
                  </Text>
                )}
              </View>
            </View>
          }
          amount={item?.amount}
          dense
          style={[Styles.myXs, Styles.py2xs, Styles.pxXs]}
          currencyCode={trip?.currency}
        />
      )}
    />
  )
}
