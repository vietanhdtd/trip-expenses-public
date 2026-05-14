import { useGetCategories } from "@/hooks/category"
import { translate } from "@/i18n"
import { spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { isWeb } from "@/utils/device"
import { BottomSheetBackdrop, BottomSheetModal, BottomSheetView } from "@gorhom/bottom-sheet"
import * as Haptics from "expo-haptics"
import React, { useCallback, useEffect, useMemo, useRef } from "react"
import { Keyboard, TouchableOpacity, View, ViewStyle } from "react-native"
import { IconButton, Text, useTheme } from "react-native-paper"
import { FullWindowOverlay } from "react-native-screens"
import { CategoryItem } from "./CategoryItem"

export interface SelectFieldProps<T> {
  value: T[]
  onSelect?: (newValue: T[]) => void
  disabled?: boolean
}
export interface SelectFieldRef {
  presentOptions: () => void
  dismissOptions: () => void
}

export function SelectCategory<T extends { id: string | number }>(props: SelectFieldProps<T>) {
  const { value = [], onSelect, disabled } = props
  const { data: options } = useGetCategories()
  const sheet = useRef<BottomSheetModal>(null)

  const theme = useTheme()

  useEffect(() => {
    if (!value[0] && options?.data) {
      onSelect?.([options?.data[0] as any])
    }
  }, [options, value])

  const selected = useMemo(
    () => (value[0] ? options?.data?.find((i) => i.id === value[0].id) : {}),
    [value, options?.data],
  )

  function presentOptions() {
    Keyboard.dismiss()
    if (disabled) return
    sheet.current?.present()
  }

  function dismissOptions() {
    sheet.current?.dismiss()
  }

  function updateValue(optionValue: T) {
    if (value.includes(optionValue)) {
      onSelect?.([optionValue])
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    } else {
      onSelect?.([optionValue])
      dismissOptions()
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    }
  }

  const renderContainerComponent = useCallback(
    ({ children }: React.PropsWithChildren) =>
      !isWeb ? <FullWindowOverlay>{children}</FullWindowOverlay> : children,
    [],
  )

  return (
    <>
      <TouchableOpacity onPress={presentOptions}>
        <View
          pointerEvents="none"
          // style={[
          //   $date,
          //   { backgroundColor: theme.colors.surfaceVariant, marginBottom: spacing.xs },
          //   Styles.mtXs,
          // ]}
        >
          {/* <Text variant="titleMedium">{translate("expenseCategory")}</Text> */}
          <CategoryItem item={selected as any} />
        </View>
      </TouchableOpacity>

      <BottomSheetModal
        ref={sheet}
        handleComponent={() => (
          <View style={[$header, { backgroundColor: theme.colors.surfaceVariant }]}>
            <Text variant="headlineSmall">{translate("expenseCategory")}</Text>
            <IconButton icon="close" size={28} onPress={dismissOptions} />
          </View>
        )}
        snapPoints={["70%"]}
        enableDismissOnClose
        enableDynamicSizing={false}
        enablePanDownToClose
        containerComponent={renderContainerComponent}
        backgroundStyle={{
          backgroundColor: theme.colors.background,
        }}
        handleIndicatorStyle={{
          backgroundColor: theme.colors.primary,
        }}
        backdropComponent={(props) => (
          <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} />
        )}
      >
        <BottomSheetView>
          <View
            style={[
              Styles.row,
              Styles.wrap,
              Styles.pxMd,
              Styles.gapXs,
              Styles.itemsCenter,
              Styles.pyMd,
            ]}
          >
            {options?.data?.map((item) => (
              <View
                key={item.id}
                style={
                  value[0]?.id === item.id && {
                    borderWidth: spacing.xxxs,
                    borderColor: theme.colors.primary,
                    borderRadius: spacing.sm,
                    padding: spacing.xxs,
                  }
                }
              >
                <CategoryItem item={item} updateValue={() => updateValue(item as any)} />
              </View>
            ))}
          </View>
        </BottomSheetView>
      </BottomSheetModal>
    </>
  )
}

// const $date: ViewStyle = {
//   flexWrap: "wrap",
//   flexDirection: "row",
//   alignItems: "center",
//   justifyContent: "space-between",
//   paddingVertical: spacing.xs,
//   paddingHorizontal: spacing.sm,
//   borderRadius: spacing.xs,
//   gap: spacing.xs,
// }

const $header: ViewStyle = {
  paddingHorizontal: spacing.md,
  paddingVertical: spacing.xxs,
  justifyContent: "space-between",
  flexDirection: "row",
  alignItems: "center",
  borderTopLeftRadius: spacing.sm,
  borderTopRightRadius: spacing.sm,
}
