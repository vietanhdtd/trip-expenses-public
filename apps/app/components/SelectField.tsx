import {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetFlatListMethods,
  BottomSheetFooter,
  BottomSheetModal,
} from "@gorhom/bottom-sheet"
import React, { useCallback, useEffect, useRef } from "react"
import { Keyboard, TextStyle, TouchableOpacity, View, ViewStyle } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { spacing } from "@/theme"
import * as Haptics from "expo-haptics"
import {
  Button,
  Checkbox,
  Divider,
  Icon,
  IconButton,
  List,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper"
import { Styles } from "@/theme/styles"
import { translate } from "@/i18n"
import { FullWindowOverlay } from "react-native-screens"
import { isWeb } from "@/utils/device"

export interface SelectFieldProps<T> {
  value?: T[]
  renderValue?: (value: T[]) => string
  renderItemInList?: (
    item: { label: string; value: T },
    isSelected: boolean,
    updateValue: (val: T) => void,
  ) => React.ReactElement
  onSelect?: (newValue: T[]) => void
  multiple?: boolean
  options: { label: string; value: T }[]
  label?: string
  disabled?: boolean
  renderField?: (valueString: string) => React.ReactNode
}
export interface SelectFieldRef {
  presentOptions: () => void
  dismissOptions: () => void
}

function without<T>(array: T[], value: T) {
  return array.filter((v) => v !== value)
}

export function SelectField<T>(props: SelectFieldProps<T>) {
  const {
    value = [],
    onSelect,
    renderValue,
    options = [],
    multiple = false,
    label,
    disabled,
    renderField,
  } = props
  const sheet = useRef<BottomSheetModal>(null)
  const { bottom } = useSafeAreaInsets()
  const theme = useTheme()
  const [selectAll, setSelectAll] = React.useState(false)
  const flatListRef = useRef<BottomSheetFlatListMethods>(null)

  const valueString =
    renderValue?.(value) ??
    value
      ?.map((v) => {
        const item = options.find((o) => o.value === v)
        return item?.label
      })
      .filter(Boolean)
      .join(", ")

  function presentOptions() {
    Keyboard.dismiss()
    if (disabled) return
    sheet.current?.present()
    scrollToIndex()
  }

  function dismissOptions() {
    sheet.current?.dismiss()
  }

  useEffect(() => {
    if (!multiple) return
    if (value?.length >= options.length) {
      setSelectAll(true)
    } else {
      setSelectAll(false)
    }
  }, [value, options])

  const scrollToIndex = () => {
    if (multiple) return
    if (value.length > 0) {
      const index = options.findIndex((i) => i.value === value[0])
      setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index,
          animated: true,
        })
      }, 0)
      // flatListRef.current?.scrollToIndex({ animated: true, index: 22 })
    }
  }
  // useEffect(() => {
  //   if (!multiple) return
  //   console.log("value: ", value)
  //   if (value.length > 0) {
  //     const index = options.findIndex((i) => i.value === value[0])
  //     flatListRef.current?.scrollToIndex({ animated: false, index })
  //   }
  // }, [value, options])

  const onPressSelectAll = () => {
    if (!selectAll) {
      onSelect?.(options.map((i) => i.value))
    } else {
      onSelect?.([])
    }
    setSelectAll(!selectAll)
  }

  function updateValue(optionValue: T) {
    if (value.includes(optionValue)) {
      onSelect?.(multiple ? without(value, optionValue) : [optionValue])
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    } else {
      onSelect?.(multiple ? [...value, optionValue] : [optionValue])
      if (!multiple) dismissOptions()
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    }
  }

  const renderContainerComponent = useCallback(
    ({ children }: React.PropsWithChildren) =>
      !isWeb ? <FullWindowOverlay>{children}</FullWindowOverlay> : children,
    [],
  )

  function renderItemInList({ item }: { item: { label: string; value: T } }) {
    const isSelected = value.includes(item.value)
    if (props.renderItemInList) return props.renderItemInList(item, isSelected, updateValue)
    else
      return (
        <>
          <List.Item
            title={item.label}
            style={[
              $listItem,
              isSelected && {
                backgroundColor: theme.colors.secondaryContainer,
              },
            ]}
            titleStyle={[$titleStyle, isSelected && { color: theme.colors.primary }]}
            right={() =>
              isSelected ? (
                <Icon source={"check"} size={20} color={theme.colors.primary} />
              ) : undefined
            }
            onPress={() => updateValue(item.value)}
          />
          <Divider />
        </>
      )
  }

  return (
    <>
      <TouchableOpacity onPress={presentOptions}>
        <View pointerEvents="none">
          {renderField ? (
            renderField(valueString)
          ) : (
            <TextInput
              value={valueString}
              label={label}
              right={<Icon size={20} source={"cog"} />}
              mode="outlined"
              multiline
            />
          )}
        </View>
      </TouchableOpacity>

      <BottomSheetModal
        ref={sheet}
        handleComponent={() => (
          <View style={[$header, { backgroundColor: theme.colors.surfaceVariant }]}>
            <Text variant="bodyLarge">{label}</Text>
            <IconButton icon="close" size={20} onPress={dismissOptions} />
          </View>
        )}
        snapPoints={[multiple ? "80%" : "70%"]}
        enableDismissOnClose
        enablePanDownToClose
        enableDynamicSizing={false}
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
        footerComponent={
          !multiple
            ? undefined
            : (props) => (
                <BottomSheetFooter {...props} style={Styles.pxLg} bottomInset={bottom}>
                  <Button mode="contained" onPress={dismissOptions}>
                    {translate("dismiss")}
                  </Button>
                </BottomSheetFooter>
              )
        }
      >
        <BottomSheetFlatList
          style={{ marginBottom: bottom + (multiple ? 56 : 0) }}
          data={options}
          ref={flatListRef}
          stickyHeaderIndices={multiple ? [0] : []}
          ListHeaderComponent={
            multiple ? (
              <TouchableOpacity
                style={[
                  Styles.rowItemsCenter,
                  Styles.justifyBetween,
                  Styles.pxSm,
                  Styles.pyXs,
                  { backgroundColor: theme.colors.tertiaryContainer },
                ]}
                onPress={onPressSelectAll}
              >
                <Text variant="bodyLarge">{translate("selectAll")}</Text>
                <Checkbox.Android
                  status={selectAll ? "checked" : "unchecked"}
                  onPress={onPressSelectAll}
                />
              </TouchableOpacity>
            ) : null
          }
          keyExtractor={(o: { label: string; value: T }, i: number) => `${o.value}_${o.label}_${i}`}
          renderItem={renderItemInList}
        />
      </BottomSheetModal>
    </>
  )
}

const $listItem: ViewStyle = {
  paddingHorizontal: spacing.xs,
}

const $header: ViewStyle = {
  paddingHorizontal: spacing.md,
  paddingVertical: spacing.xs,
  justifyContent: "space-between",
  flexDirection: "row",
  alignItems: "center",
  borderTopLeftRadius: spacing.sm,
  borderTopRightRadius: spacing.sm,
}

const $titleStyle: TextStyle = {
  fontSize: 20,
}
