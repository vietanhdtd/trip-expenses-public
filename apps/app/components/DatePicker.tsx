import { useSettingsState } from "@/hooks/useSettingsState"
import { spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import dayjs, { Dayjs } from "dayjs"
import React, { useMemo } from "react"
import { Button, useTheme } from "react-native-paper"
import { DatePickerModal, TranslationsType } from "react-native-paper-dates"
import { CalendarDate } from "react-native-paper-dates/lib/typescript/Date/Calendar"

export const viDate: TranslationsType = {
  save: "Lưu",
  selectSingle: "Chọn ngày",
  selectMultiple: "Chọn ngày",
  selectRange: "Chọn thời gian",
  notAccordingToDateFormat: (inputFormat) => `Date format must be ${inputFormat}`,
  mustBeHigherThan: (date) => `Must be later then ${date}`,
  mustBeLowerThan: (date) => `Must be earlier then ${date}`,
  mustBeBetween: (startDate, endDate) => `Must be between ${startDate} - ${endDate}`,
  dateIsDisabled: "Không thể lựa ngày",
  previous: "Trước",
  next: "Tiếp",
  typeInDate: "Type in date",
  pickDateFromCalendar: "Chọn ngày trong lịch",
  close: "Đóng",
  hour: "Giờ",
  minute: "Phút",
}

type TDatePicker = {
  onChange: (d: Dayjs) => void
  date: Dayjs
  start?: Dayjs
  end?: Dayjs
}
export default function DatePicker(props: TDatePicker) {
  const [open, setOpen] = React.useState(false)
  const { locale } = useSettingsState()

  const theme = useTheme()
  const onDismissSingle = React.useCallback(() => {
    setOpen(false)
  }, [setOpen])

  const onConfirmSingle = React.useCallback(
    (params: { date: CalendarDate }) => {
      setOpen(false)
      props.onChange(dayjs(params.date))
    },
    [setOpen, props.onChange],
  )

  const date = useMemo(() => props.date ?? dayjs(), [props.date])

  return (
    <>
      <Button
        onPress={() => setOpen(true)}
        uppercase={false}
        style={{ borderRadius: spacing.xs }}
        mode="contained"
        labelStyle={[theme.fonts.titleMedium, Styles.textMedium]}
      >
        {date.format("DD/MM/YYYY")}
      </Button>
      <DatePickerModal
        locale={locale}
        mode="single"
        visible={open}
        presentationStyle="pageSheet"
        validRange={{
          startDate: props.start?.toDate(),
          endDate: props.end?.toDate(),
        }}
        editIcon={undefined}
        onDismiss={onDismissSingle}
        date={date.toDate()}
        onConfirm={onConfirmSingle}
        onChange={onConfirmSingle}
      />
    </>
  )
}

// const $labelStyle : TextStyle = {
//   fontSize:
// }
