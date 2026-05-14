import { Screen, useAppAlert } from "@/components"
import DatePicker from "@/components/DatePicker"
import { MemberSelectionDisplay } from "@/components/MemberSelection"
import { SelectField } from "@/components/SelectField"
import { useAddBudget, useGetBudgets, useUpdateBudget } from "@/hooks/budgets"
import { Member, useMemberList } from "@/hooks/members"
import { useGetSelectedTrip, useTripsList } from "@/hooks/trips"
import { translate } from "@/i18n"
import { ReportsStackScreenProps } from "@/navigators"
import { spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import {
  formatCurrencyAmount,
  getCurrencyDecimalDigits,
  getCurrencyInputAffix,
  getCurrencyInputAffixPosition,
  getCurrencyPlaceholder,
} from "@/utils/currency"
import { deviceHeight, isIOS } from "@/utils/device"
import dayjs, { Dayjs } from "dayjs"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import { TextStyle, View, ViewStyle } from "react-native"
import CurrencyInput from "react-native-currency-input"
import { Appbar, Button, Chip, HelperText, Text, TextInput, useTheme } from "react-native-paper"

interface AddBudgetScreenProps extends ReportsStackScreenProps<"AddBudget"> {}

const defaultHint = [1000, 10000, 100000]

export function AddBudgetScreen({ navigation, route }: AddBudgetScreenProps) {
  const { data: selectedTrip } = useGetSelectedTrip()
  const { data: trips } = useTripsList()
  const tripId = route.params?.tripId ?? selectedTrip?.id
  const trip = trips?.data?.find((item) => String(item.id) === String(tripId)) ?? selectedTrip
  const currency = trip?.currency
  const currencyPrecision = getCurrencyDecimalDigits(currency)
  const currencyAffix = getCurrencyInputAffix(currency)
  const currencyAffixPosition = getCurrencyInputAffixPosition(currency)
  const { data: budgets } = useGetBudgets(tripId)
  const budget = budgets?.data?.find((item) => String(item.id) === String(route.params?.budgetId))
  const hasIndividualMember = trip?.hasIndividualMember || false

  const [selectedMembers, setSelectedMember] = useState<Member[] | undefined>([])
  const [money, setMoney] = useState<number | null>(budget?.amount ?? null)
  const [note, setNote] = useState<string>(budget?.note ?? "")
  const [startDate, setStartDate] = useState(
    budget?.date ? dayjs(budget?.date) : dayjs().startOf("day"),
  )

  useEffect(() => {
    if (!budget) return
    setMoney(budget.amount ?? null)
    setNote(budget.note ?? "")
    setStartDate(budget.date ? dayjs(budget.date) : dayjs().startOf("day"))
  }, [budget])

  const { data: members } = useMemberList(tripId, hasIndividualMember)

  const addBudget = useAddBudget()
  const updateBudget = useUpdateBudget()
  const { alert } = useAppAlert()

  const membersSelectList = useMemo(
    () => members?.data?.map((i) => ({ label: i.name ?? "", value: i })) || [],
    [members],
  )

  useEffect(() => {
    if (!hasIndividualMember) return
    if (!members?.data || members.data?.length === 0) return
    if (budget) {
      const m = members?.data?.filter((i) => budget.memberIds?.includes(String(i?.id)))
      setSelectedMember(m)
    } else {
      setSelectedMember(members?.data)
    }
  }, [hasIndividualMember, members, budget])

  const theme = useTheme()
  const hint = useMemo(() => {
    if (!money || money < 0 || money > 9999) return []
    else return defaultHint.map((i) => i * money)
  }, [money])

  const onPressHint = (value: number) => {
    setMoney(value)
  }

  const onConfirmStart = useCallback(
    (date: Dayjs) => {
      setStartDate(date)
    },
    [setStartDate],
  )

  const disable = useMemo(() => !money || money <= 0, [money])

  const onConfirmAddBudget = async () => {
    try {
      if (budget) {
        await updateBudget.mutateAsync({
          id: budget.id,
          amount: money ?? 0,
          date: startDate.format(),
          note,
          memberIds: selectedMembers?.map((i) => String(i.id)),
        })
      } else if (tripId) {
        await addBudget.mutateAsync({
          tripId: String(tripId),
          name: "Budget",
          amount: money ?? 0,
          date: startDate.format(),
          note,
          memberIds: selectedMembers?.map((i) => String(i.id)),
        })
      }
      navigation.goBack()
    } catch (error) {
      alert(error instanceof Error ? error.message : translate("serverMessages.COMMON_UNKNOWN_ERROR"))
    }
  }

  const noMemberSelected = useMemo(
    () => hasIndividualMember && (!selectedMembers || selectedMembers?.length === 0),
    [selectedMembers, hasIndividualMember],
  )

  return (
    <>
      <Screen
        contentContainerStyle={$root}
        preset="scroll"
        statusBarStyle={isIOS ? "light" : "auto"}
        header={
          <Appbar.Header statusBarHeight={isIOS ? 0 : undefined} elevated>
            <Appbar.BackAction onPress={navigation.goBack} />
            <Appbar.Content title={budget ? translate("editBudget") : translate("addBudget")} />
            <Appbar.Action icon={"check"} onPress={onConfirmAddBudget} disabled={disable} />
          </Appbar.Header>
        }
      >
        <CurrencyInput
          value={money}
          minValue={0}
          onChangeValue={(val) => setMoney(val)}
          renderTextInput={(textInputProps) => (
            <TextInput
              value={textInputProps.value}
              contentStyle={$input}
              autoFocus
              keyboardType="numeric"
              placeholder={getCurrencyPlaceholder(currency)}
              onChangeText={textInputProps.onChangeText}
              mode="flat"
              left={
                currencyAffixPosition === "prefix" ? (
                  <TextInput.Affix text={currencyAffix} textStyle={Styles.mtMd} />
                ) : undefined
              }
              right={
                currencyAffixPosition === "suffix" ? (
                  <TextInput.Affix text={currencyAffix} textStyle={Styles.mtMd} />
                ) : undefined
              }
            />
          )}
          delimiter=","
          precision={currencyPrecision}
        />
        <View style={[Styles.wrap, Styles.row, Styles.gapXs]}>
          {hint.map((i) => (
            <Chip
              key={i}
              style={[Styles.flex1, Styles.justifyCenter, Styles.itemsCenter]}
              textStyle={[Styles.flex1, Styles.textCenter]}
              onPress={() => onPressHint(i)}
            >
              {formatCurrencyAmount(i, currency)}
            </Chip>
          ))}
        </View>
        <View style={[$date, { backgroundColor: theme.colors.surfaceVariant }]}>
          <Text variant="titleMedium">{translate("date")}</Text>
          <DatePicker date={startDate} onChange={onConfirmStart} />
        </View>
        <TextInput
          style={{ height: deviceHeight / 6 }}
          numberOfLines={3}
          multiline
          label="Note"
          value={note}
          onChangeText={setNote}
          mode="outlined"
        />
        {hasIndividualMember && (
          <View style={[]}>
            <SelectField
              onSelect={(newValue) => setSelectedMember(newValue)}
              label={translate("members")}
              options={membersSelectList}
              multiple
              value={selectedMembers}
              renderField={() => (
                <MemberSelectionDisplay
                  label={translate("members")}
                  selectedMembers={selectedMembers}
                  placeholder={translate("selectMemberError")}
                />
              )}
            />
            <HelperText type="error" visible={noMemberSelected}>
              {translate("selectMemberError")}
            </HelperText>
          </View>
        )}
      </Screen>
      <View style={$bottomButtom}>
        <Button
          loading={updateBudget.isPending || addBudget.isPending}
          labelStyle={theme.fonts.titleMedium}
          mode="contained"
          disabled={disable}
          onPress={onConfirmAddBudget}
        >
          {budget ? translate("update") : translate("add")}
        </Button>
      </View>
    </>
  )
}

const $root: ViewStyle = {
  flex: 1,
  padding: spacing.md,
  gap: spacing.xs,
}

const $input: TextStyle = { fontSize: 30, lineHeight: 35, height: 70 }

const $date: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingVertical: spacing.xs,
  paddingHorizontal: spacing.sm,
  borderRadius: spacing.xs,
}

const $bottomButtom: ViewStyle = {
  justifyContent: "flex-end",
  paddingBottom: spacing.xl,
  paddingHorizontal: spacing.lg,
}
