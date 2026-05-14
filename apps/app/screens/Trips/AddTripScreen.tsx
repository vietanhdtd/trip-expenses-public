import { Screen, useAppAlert } from "@/components"
import DateRange from "@/components/DateRange"
import { useAddTrip, useTripsList, useUpdateTrip } from "@/hooks/trips"
import { translate } from "@/i18n"
import { TripsStackScreenProps } from "@/navigators"
import { spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { currencyOptions, getCurrencyDescription, getCurrencyLabel } from "@/utils/currency"
import { isIOS } from "@/utils/device"
import dayjs from "dayjs"
import React, { useEffect, useMemo, useState } from "react"
import { View, ViewStyle } from "react-native"
import {
  Appbar,
  Button,
  Divider,
  Icon,
  List,
  Switch,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper"
import { SelectField } from "../../components/SelectField"
interface AddTripScreenProps extends TripsStackScreenProps<"AddTrip"> {}

export const AddTripScreen = ({ navigation, route }: AddTripScreenProps) => {
  const { data: trips } = useTripsList()
  const trip = trips?.data?.find((item) => String(item.id) === String(route.params?.tripId))
  const theme = useTheme()
  const addTrip = useAddTrip()
  const updateTrip = useUpdateTrip()
  const { alert } = useAppAlert()
  const [name, setName] = useState(trip?.name || "")
  const [member, setMember] = useState<string | null>(trip?.member?.toString() || null)
  const [inputIndividual, setInputIndividual] = useState<boolean>(trip?.hasIndividualMember ?? true)

  const selectedCurrency = useMemo(
    () => currencyOptions.find((i) => i.value === trip?.currency),
    [trip?.currency],
  )

  const [currency, setCurrency] = useState<string[]>([selectedCurrency?.value || currencyOptions[0].value])

  const [range, setRange] = React.useState({
    startDate: trip?.startDate ? dayjs(trip?.startDate) : dayjs().startOf("day"),
    endDate: trip?.endDate ? dayjs(trip?.endDate) : dayjs().startOf("day").add(4, "day"),
  })

  useEffect(() => {
    if (!trip) return
    setName(trip.name || "")
    setMember(trip.member?.toString() || null)
    setInputIndividual(trip.hasIndividualMember ?? true)
    setCurrency([trip.currency || currencyOptions[0].value])
    setRange({
      startDate: trip.startDate ? dayjs(trip.startDate) : dayjs().startOf("day"),
      endDate: trip.endDate ? dayjs(trip.endDate) : dayjs().startOf("day").add(4, "day"),
    })
  }, [trip])

  const onConfirmAddTrip = async () => {
    const payload = {
      name,
      budget: 10,
      startDate: dayjs(range.startDate).format("YYYY/MM/DD"),
      endDate: dayjs(range.endDate).format("YYYY/MM/DD"),
      currency: currency[0],
      member: member || undefined,
      hasIndividualMember: inputIndividual,
    }
    try {
      if (trip) await updateTrip.mutateAsync({ id: trip?.id, ...payload })
      else await addTrip.mutateAsync(payload)
      navigation.goBack()
    } catch (error) {
      alert(error instanceof Error ? error.message : translate("serverMessages.COMMON_UNKNOWN_ERROR"))
    }
  }

  const disabled = useMemo(
    () =>
      !name ||
      !currency[0] ||
      !range.startDate ||
      !range.endDate ||
      (!inputIndividual && (!member || isNaN(parseFloat(member)) || parseInt(member) < 1)),
    [name, currency, range, inputIndividual, member],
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
            <Appbar.Content title={trip ? translate("updateTrip") : translate("addTrip")} />
            <Appbar.Action
              icon={"check"}
              onPress={onConfirmAddTrip}
              disabled={disabled || addTrip.isPending || updateTrip.isPending}
            />
          </Appbar.Header>
        }
      >
        <TextInput
          value={name}
          onChangeText={setName}
          label={translate("tripName")}
          mode="outlined"
        />
        <SelectField
          onSelect={(newValue) => setCurrency(newValue)}
          label={translate("currency")}
          options={currencyOptions}
          value={currency}
          renderValue={(value) => getCurrencyLabel(value[0])}
          renderItemInList={(item, isSelected, updateValue) => (
            <>
              <List.Item
                title={getCurrencyLabel(item.value)}
                description={getCurrencyDescription(item.value)}
                style={
                  isSelected && {
                    backgroundColor: theme.colors.secondaryContainer,
                  }
                }
                titleStyle={[isSelected && { color: theme.colors.primary }]}
                right={() =>
                  isSelected ? (
                    <Icon source={"check"} size={20} color={theme.colors.primary} />
                  ) : undefined
                }
                onPress={() => updateValue(item.value)}
              />
              <Divider />
            </>
          )}
        />
        <View style={[Styles.rowItemsCenter, Styles.justifyBetween, Styles.gapSm, Styles.pyXs]}>
          <View style={[Styles.flex1]}>
            <Text variant="bodyLarge">{translate("inputTotalMember")}</Text>
          </View>
          <Switch
            value={!inputIndividual}
            onValueChange={() => setInputIndividual((prev) => !prev)}
          />
        </View>
        {inputIndividual && (
          <Text variant="bodyMedium" style={{ color: theme.colors.outline }}>
            {translate("canAddListOfMember")}
          </Text>
        )}

        {!inputIndividual && (
          <>
            <TextInput
              inputMode="numeric"
              value={member!}
              onChangeText={setMember}
              label={translate("totalMembers")}
              mode="outlined"
              // defaultValue="1"
            />
            <Text variant="bodyMedium" style={{ color: theme.colors.outline }}>
              {translate("inputTotalMemberHelperText")}
            </Text>
          </>
        )}
        <Text variant="bodyMedium" style={{ color: theme.colors.outline }}>
          {translate("inputTotalMemberHelperText2")}
        </Text>

        <DateRange range={range} onChange={setRange} />
        <View style={Styles.rowItemsCenter}>
          <Icon source={"information-outline"} size={25} />
          <Text variant="bodyLarge" style={Styles.mlXs}>
            {translate("tripLength", {
              count: range.endDate.endOf("d").diff(range.startDate.startOf("d"), "d") + 1,
            })}
          </Text>
        </View>
      </Screen>
      <View style={$bottomButtom}>
        <Button
          loading={addTrip.isPending}
          labelStyle={theme.fonts.titleMedium}
          mode="contained"
          disabled={disabled}
          onPress={onConfirmAddTrip}
        >
          {trip ? translate("update") : translate("add")}
        </Button>
      </View>
    </>
  )
}

const $root: ViewStyle = {
  flexGrow: 1,
  padding: spacing.lg,
  gap: spacing.xs,
}

const $bottomButtom: ViewStyle = {
  justifyContent: "flex-end",
  paddingBottom: spacing.xxl,
  paddingHorizontal: spacing.lg,
}
