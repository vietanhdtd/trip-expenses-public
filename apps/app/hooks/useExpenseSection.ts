import { useMemo } from "react"
import { Expense } from "./expense"
import dayjs from "dayjs"
import { translate } from "@/i18n"
import { useSettingsState } from "@/hooks/useSettingsState"

export const useExpenseSection = (expenses: Expense[] | undefined | null) => {
  const { locale } = useSettingsState()

  return useMemo(() => {
    if (!expenses || expenses.length === 0) return []
    const dates = [
      ...new Set(expenses?.map((i) => dayjs(i.date).utcOffset(7, true).startOf("day").format())),
    ].sort((a, b) => (dayjs(a).isAfter(dayjs(b)) ? -1 : 1))

    return dates?.map((i) => {
      let title
      if (dayjs(i).isSame(dayjs(), "day")) title = translate("today")
      else if (dayjs(i).isSame(dayjs().subtract(1, "day"), "day")) title = translate("yesterday")
      else title = dayjs(i).format("ddd DD/MM/YYYY")

      const data = expenses
        ?.filter((e) => dayjs(e.date).utcOffset(7, true).startOf("day").isSame(dayjs(i), "day"))
        .sort((a, b) => (dayjs(a.date).isAfter(dayjs(b.date)) ? -1 : 1))

      const sum = data?.reduce((acc, cur) => acc + cur.amount, 0) || 0
      return {
        title,
        data,
        sum,
      }
    })
  }, [expenses, locale])
}
