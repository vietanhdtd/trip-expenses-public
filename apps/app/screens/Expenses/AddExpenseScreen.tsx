import { Screen, useAppAlert } from "@/components"
import DatePicker from "@/components/DatePicker"
import MemberIcon from "@/components/MemberIcon"
import { MemberSelectionDisplay } from "@/components/MemberSelection"
import { SelectCategory } from "@/components/SelectCategory"
import { SelectField } from "@/components/SelectField"
import { Category } from "@/hooks/category"
import { useAddExpense, useDeleteExpense, useExpenseList, useUpdateExpense } from "@/hooks/expense"
import { Member, useMemberList } from "@/hooks/members"
import { useGetSelectedTrip, useTripsList } from "@/hooks/trips"
import { translate } from "@/i18n"
import { AppStackScreenProps } from "@/navigators"
import { spacing, typography } from "@/theme"
import { Styles } from "@/theme/styles"
import {
  formatCurrencyAmount,
  getCurrencyDecimalDigits,
  getCurrencyInputAffix,
  getCurrencyInputAffixPosition,
  getCurrencyPlaceholder,
} from "@/utils/currency"
import { isIOS } from "@/utils/device"
import { load, save } from "@/utils/storage"
import dayjs, { Dayjs } from "dayjs"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import { InputAccessoryView, Keyboard, TextStyle, View, ViewStyle } from "react-native"
import CurrencyInput from "react-native-currency-input"
import { Appbar, Button, Chip, IconButton, Text, TextInput, useTheme } from "react-native-paper"

const defaultHint = [1000, 10000, 100000]

const payments = [
  { label: "cash", value: "cash" },
  { label: "credit card", value: "credit card" },
]
interface AddExpenseScreenProps extends AppStackScreenProps<"AddExpense"> {}
const inputAccessoryViewID = "uniqueID"
const payerStorageKey = (tripId?: string | number) => `expense.lastPaidBy.${String(tripId ?? "")}`

export function AddExpenseScreen({ navigation, route }: AddExpenseScreenProps) {
  const { data: selectedTrip } = useGetSelectedTrip()
  const { data: trips } = useTripsList()
  const routeTripId = route.params?.tripId ?? selectedTrip?.id
  const { data: expenses } = useExpenseList(routeTripId)
  const trip = trips?.data?.find((item) => String(item.id) === String(routeTripId)) ?? selectedTrip
  const tripId = routeTripId
  const currency = trip?.currency
  const currencyPrecision = getCurrencyDecimalDigits(currency)
  const currencyAffix = getCurrencyInputAffix(currency)
  const currencyAffixPosition = getCurrencyInputAffixPosition(currency)
  const isZeroDecimalCurrency = currencyPrecision === 0
  const expense = expenses?.data?.find(
    (item) => String(item.id) === String(route.params?.expenseId),
  )
  const hasIndividualMember = trip?.hasIndividualMember ?? false
  const { alert } = useAppAlert()

  const [money, setMoney] = useState<number | null>(expense?.amount ?? null)
  const [payment] = useState([expense?.paymentMethod ?? payments[0].value])
  const [selectedMembers, setSelectedMember] = useState<Member[] | undefined>([])
  const [selectedPayer, setSelectedPayer] = useState<Member[] | undefined>([])
  const [note, setNote] = useState(expense?.note ?? "")
  const [category, setCategory] = useState<Category[]>(
    expense?.categoryId ? ([{ id: expense?.categoryId } as unknown as Category] as Category[]) : [],
  )
  const [startDate, setStartDate] = useState(expense?.date ? dayjs(expense?.date) : dayjs())

  useEffect(() => {
    if (!expense) return
    setMoney(expense.amount ?? null)
    setNote(expense.note ?? "")
    setCategory(
      expense.categoryId ? ([{ id: expense.categoryId } as unknown as Category] as Category[]) : [],
    )
    setStartDate(expense.date ? dayjs(expense.date) : dayjs())
  }, [expense])

  const { data: members } = useMemberList(tripId, hasIndividualMember)

  const membersSelectList = useMemo(
    () => members?.data?.map((i) => ({ label: i.name ?? "", value: i })) || [],
    [members],
  )

  const noMemberCreated = useMemo(() => !members?.data || members?.data?.length === 0, [members])

  useEffect(() => {
    if (!hasIndividualMember) return
    if (!members?.data || members.data?.length === 0) return

    const payer = members.data.find((member) => String(member.id) === String(expense?.paidById))
    const storedPayerId = load(payerStorageKey(tripId)) as string | null
    const storedPayer = members.data.find((member) => String(member.id) === String(storedPayerId))

    if (expense) {
      const m = members?.data?.filter((i) => expense.participantIds?.includes(String(i?.id)))
      setSelectedMember(m)
      setSelectedPayer(payer ? [payer] : m?.[0] ? [m[0]] : [])
    } else {
      setSelectedMember(members?.data)
      setSelectedPayer(storedPayer ? [storedPayer] : members.data[0] ? [members.data[0]] : [])
    }
  }, [hasIndividualMember, members, expense, tripId])

  useEffect(() => {
    if (!hasIndividualMember) return
    if (!selectedPayer?.[0] && selectedMembers?.[0]) {
      setSelectedPayer([selectedMembers[0]])
    }
  }, [hasIndividualMember, selectedMembers, selectedPayer])

  const addExpense = useAddExpense()
  const updateExpense = useUpdateExpense()
  const deleteExpense = useDeleteExpense()

  const theme = useTheme()

  const onConfirmStart = useCallback(
    (date: Dayjs) => {
      setStartDate(date)
    },
    [setStartDate],
  )

  const hint = useMemo(() => {
    if (!money || money < 0 || money > 9999) return []
    else return defaultHint.map((i) => i * money)
  }, [money])

  const onPressHint = (value: number) => {
    setMoney(value)
    Keyboard.dismiss()
  }

  const onConfirmAddExpense = async () => {
    try {
      if (expense) {
        await updateExpense.mutateAsync({
          amount: money ?? 0,
          categoryId: category[0]?.id ? String(category[0].id) : undefined,
          date: startDate.format(),
          description: note,
          paymentMethod: payment[0],
          id: expense.id,
          paidById: selectedPayer?.[0]?.id ? String(selectedPayer[0].id) : undefined,
          participantIds: selectedMembers?.map((i) => String(i.id)),
        })
      } else {
        await addExpense.mutateAsync({
          name: category[0]?.name || startDate.format("DD/MM/YYYY"),
          amount: money ?? 0,
          categoryId: category[0]?.id ? String(category[0].id) : undefined,
          date: startDate.format(),
          description: note,
          tripId: String(tripId),
          paymentMethod: payment[0],
          paidById: selectedPayer?.[0]?.id ? String(selectedPayer[0].id) : undefined,
          participantIds: selectedMembers?.map((i) => String(i.id)),
        })
      }

      if (tripId && selectedPayer?.[0]?.id) {
        save(payerStorageKey(tripId), String(selectedPayer[0].id))
      }

      navigation.goBack()
    } catch (error) {
      alert(
        error instanceof Error ? error.message : translate("serverMessages.COMMON_UNKNOWN_ERROR"),
      )
    }
  }

  const onDelete = async () => {
    if (!expense?.id || !tripId) return
    try {
      await deleteExpense.mutateAsync({ id: expense.id, tripId })
      navigation.goBack()
    } catch (error) {
      alert(
        error instanceof Error ? error.message : translate("serverMessages.COMMON_UNKNOWN_ERROR"),
      )
    }
  }

  const disabled = useMemo(() => !money || money <= 0, [money])

  const noMemberSelected = useMemo(
    () => hasIndividualMember && (!selectedMembers || selectedMembers?.length === 0),
    [selectedMembers, hasIndividualMember],
  )

  const noPayerSelected = useMemo(
    () => hasIndividualMember && (!selectedPayer || selectedPayer.length === 0),
    [hasIndividualMember, selectedPayer],
  )

  return (
    <>
      <Screen
        contentContainerStyle={$root}
        preset="scroll"
        statusBarStyle={isIOS ? "light" : "auto"}
        safeAreaEdges={["bottom"]}
        header={
          <Appbar.Header statusBarHeight={isIOS ? 0 : undefined} elevated>
            <Appbar.BackAction onPress={navigation.goBack} />
            <Appbar.Content title={expense ? translate("editExpense") : translate("addExpense")} />
            <Appbar.Action
              icon={"check"}
              onPress={onConfirmAddExpense}
              disabled={
                disabled ||
                addExpense.isPending ||
                deleteExpense.isPending ||
                updateExpense.isPending ||
                noMemberSelected ||
                noPayerSelected
              }
            />
          </Appbar.Header>
        }
      >
        <View style={Styles.gapXs}>
          <CurrencyInput
            value={money}
            minValue={0}
            onChangeValue={(val) => setMoney(val)}
            renderTextInput={(textInputProps) => (
              <TextInput
                value={textInputProps.value}
                contentStyle={$input}
                mode="flat"
                autoFocus={!expense}
                keyboardType="numeric"
                placeholder={getCurrencyPlaceholder(currency)}
                inputAccessoryViewID={inputAccessoryViewID}
                onChangeText={textInputProps.onChangeText}
                left={
                  currencyAffixPosition === "prefix" ? (
                    <TextInput.Affix
                      text={currencyAffix}
                      textStyle={[Styles.mtMd, { fontSize: spacing.lg }]}
                    />
                  ) : undefined
                }
                right={
                  currencyAffixPosition === "suffix" ? (
                    <TextInput.Affix
                      text={currencyAffix}
                      textStyle={[Styles.mtMd, { fontSize: spacing.lg }]}
                    />
                  ) : undefined
                }
              />
            )}
            delimiter=","
            precision={currencyPrecision}
          />
          <View style={[Styles.wrap, Styles.row, Styles.gapXs]}>
            {!isIOS &&
              isZeroDecimalCurrency &&
              hint.map((i) => (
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

          <View
            style={[
              Styles.rowItemsCenter,
              Styles.justifyBetween,
              Styles.pXs,
              Styles.borderRadiusSm,
              { backgroundColor: theme.colors.surfaceVariant },
            ]}
          >
            {/* <View
              style={[
                $date,
                { backgroundColor: theme.colors.surfaceVariant },
                !isIOS && Styles.mtXs,
              ]}
            >
              <Text variant="titleMedium">{translate("date")}</Text>
              <DatePicker date={startDate} onChange={onConfirmStart} />
            </View> */}
            <DatePicker date={startDate} onChange={onConfirmStart} />
            <SelectCategory value={category} onSelect={(newValue) => setCategory(newValue)} />
          </View>

          {hasIndividualMember &&
            (noMemberCreated ? (
              <View style={[Styles.rowItemsCenter, Styles.justifyBetween, Styles.mtSm]}>
                <Text>{translate("noMemberAdded")}</Text>
                <Button onPress={() => navigation.push("AddMember")} mode="contained-tonal">
                  {translate("addNewMember")}
                </Button>
              </View>
            ) : (
              <View style={Styles.gapSm}>
                <SelectField
                  onSelect={(newValue) => setSelectedPayer(newValue)}
                  label={translate("paidBy")}
                  options={membersSelectList}
                  renderField={() => (
                    <View
                      style={[
                        $date,
                        { backgroundColor: theme.colors.surfaceVariant, marginBottom: spacing.xs },
                        Styles.mtXs,
                      ]}
                    >
                      <Text variant="titleMedium">{translate("paidBy")}</Text>
                      {selectedPayer?.[0] ? (
                        <View
                          style={[
                            Styles.rowItemsCenter,
                            Styles.gapXs,
                            Styles.p2xs,
                            Styles.prXs,
                            {
                              backgroundColor: theme.colors.surface,
                              borderTopLeftRadius: spacing.md,
                              borderBottomLeftRadius: spacing.md,
                              borderTopRightRadius: spacing.xs,
                              borderBottomRightRadius: spacing.xs,
                            },
                          ]}
                        >
                          <MemberIcon
                            dense
                            color={selectedPayer[0].color || theme.colors.primary}
                            name={selectedPayer[0].name || "?"}
                          />
                          <Text variant="titleMedium">{selectedPayer[0].name}</Text>
                        </View>
                      ) : (
                        <Text variant="titleMedium">-</Text>
                      )}
                    </View>
                  )}
                  value={selectedPayer}
                />
                <SelectField
                  onSelect={(newValue) => setSelectedMember(newValue)}
                  label={translate("members")}
                  options={membersSelectList}
                  multiple
                  value={selectedMembers}
                  renderField={() => (
                    <MemberSelectionDisplay
                      label={translate("members")}
                      total={membersSelectList?.length ?? 0}
                      selectedMembers={selectedMembers}
                      placeholder={translate("selectMemberError")}
                    />
                  )}
                />
              </View>
            ))}
          <TextInput
            label={translate("note")}
            numberOfLines={3}
            multiline
            returnKeyType="done"
            blurOnSubmit
            onSubmitEditing={Keyboard.dismiss}
            value={note}
            onChangeText={setNote}
            mode="outlined"
          />
        </View>
      </Screen>
      <View style={$bottomButtom}>
        <Button
          loading={addExpense.isPending}
          labelStyle={theme.fonts.titleMedium}
          mode="contained"
          style={Styles.flex1}
          disabled={
            disabled ||
            addExpense.isPending ||
            deleteExpense.isPending ||
            updateExpense.isPending ||
            noMemberSelected ||
            noPayerSelected
          }
          onPress={onConfirmAddExpense}
        >
          {expense ? translate("update") : translate("add")}
        </Button>
        {expense && (
          <IconButton
            onPress={() =>
              alert(translate("notice"), translate("deleteConfirm"), [
                {
                  text: translate("cancel"),
                },
                {
                  text: "OK",
                  style: "destructive",
                  onPress: onDelete,
                },
              ])
            }
            mode="contained"
            disabled={addExpense.isPending || deleteExpense.isPending || updateExpense.isPending}
            iconColor={theme.colors.error}
            icon={"delete"}
          />
        )}
      </View>
      {isIOS && isZeroDecimalCurrency && (
        <InputAccessoryView nativeID={inputAccessoryViewID}>
          <View style={[Styles.wrap, Styles.row, Styles.gapXs, Styles.pSm]}>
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
        </InputAccessoryView>
      )}
    </>
  )
}

const $root: ViewStyle = {
  flexGrow: 1,
  padding: spacing.md,
  gap: spacing.xs,
}

const $input: TextStyle = {
  fontSize: 32,
  lineHeight: 35,
  height: 70,
  fontFamily: typography.code?.normal,
}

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
  alignItems: "center",
  flexDirection: "row",
  paddingTop: spacing.sm,
  paddingBottom: isIOS ? spacing.xl : undefined,
  paddingHorizontal: spacing.lg,
}
