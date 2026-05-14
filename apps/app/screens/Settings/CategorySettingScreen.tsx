import { Screen } from "@/components"
import { CategoryItem } from "@/components/CategoryItem"
import { Category, useGetCategories } from "@/hooks/category"
import { translate } from "@/i18n"
import { AppStackScreenProps } from "@/navigators"
import { Styles } from "@/theme/styles"
import React, { useCallback, useMemo } from "react"
import { View, ViewStyle } from "react-native"
import { Appbar, Text, useTheme } from "react-native-paper"

interface CategorySettingScreenProps extends AppStackScreenProps<"CategorySetting"> {}

export function CategorySettingScreen({ navigation }: CategorySettingScreenProps) {
  const { data: options } = useGetCategories()

  const theme = useTheme()

  const categories = useMemo(() => options?.data ?? [], [options])

  const openAddCategory = (item?: Category | null) => {
    navigation.push("CategoryDetail", item ? { categoryId: item.id } : undefined)
  }

  const renderCategory = useCallback(
    (item: Category) => (
      <CategoryItem key={item.id} item={item} updateValue={() => openAddCategory(item)} />
    ),
    [openAddCategory],
  )

  return (
    <Screen
      style={$root}
      preset="fixed"
      header={
        <Appbar.Header elevated>
          <Appbar.BackAction onPress={() => navigation.goBack()} />
          <Appbar.Content title={translate("categories")} />
          <Appbar.Action icon="plus" size={28} onPress={() => openAddCategory()} />
        </Appbar.Header>
      }
    >
      <View
        style={[
          Styles.pxXs,
          Styles.py2xs,
          Styles.rowItemsCenter,
          { backgroundColor: theme.colors.secondaryContainer },
        ]}
      >
        <Text variant="titleMedium">{translate("categories")}</Text>
      </View>
      <View style={[Styles.row, Styles.wrap, Styles.pMd, Styles.gapMd, Styles.itemsCenter]}>
        {categories.map(renderCategory)}
      </View>
    </Screen>
  )
}

const $root: ViewStyle = {
  flex: 1,
}
