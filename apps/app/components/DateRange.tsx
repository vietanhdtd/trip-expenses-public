import { spacing } from "@/theme"
import dayjs, { Dayjs } from "dayjs"
import React from "react"
import { View, ViewStyle } from "react-native"
import { Text, useTheme } from "react-native-paper"
import DatePicker from "./DatePicker"

type TDateRange = {
  range: { startDate: Dayjs; endDate: Dayjs }
  onChange: (range: { startDate: Dayjs; endDate: Dayjs }) => void
}
export default function DateRange(props: TDateRange) {
  const [startDate, setStartDate] = React.useState(props.range.startDate ?? dayjs().startOf("day"))
  const [endDate, setEndDate] = React.useState(props.range.endDate ?? dayjs().startOf("day"))
  const theme = useTheme()

  const onConfirmStart = React.useCallback(
    (date: Dayjs) => {
      setStartDate(date)
      if (date.isAfter(endDate)) {
        setEndDate(date)
        props.onChange({ startDate: date, endDate: date })
        return
      }
      props.onChange({ startDate: date, endDate })
    },
    [setStartDate, setEndDate, props.onChange, endDate],
  )

  const onConfirmEnd = React.useCallback(
    (date: Dayjs) => {
      setEndDate(date)
      props.onChange({ startDate, endDate: date })
    },
    [setEndDate, props.onChange, startDate],
  )

  return (
    <View style={$root}>
      <View
        style={[$date, { backgroundColor: theme.colors.surfaceVariant, marginBottom: spacing.xs }]}
      >
        <Text variant="titleMedium">Start Date</Text>
        <DatePicker date={startDate} onChange={onConfirmStart} />
      </View>
      <View style={[$date, { backgroundColor: theme.colors.surfaceVariant }]}>
        <Text variant="titleMedium">End Date</Text>
        <DatePicker date={endDate} start={startDate} onChange={onConfirmEnd} />
      </View>
    </View>
  )
}

const $root: ViewStyle = {
  marginTop: spacing.sm,
}
const $date: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingVertical: spacing.xs,
  paddingHorizontal: spacing.sm,
  borderRadius: spacing.xs,
}
