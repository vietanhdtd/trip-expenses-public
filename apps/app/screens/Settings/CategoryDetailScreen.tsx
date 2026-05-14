import { CategoryItem } from "@/components/CategoryItem"
import {
  useAddCategory,
  useDeleteCategory,
  useGetCategories,
  useUpdateCategory,
} from "@/hooks/category"
import { translate } from "@/i18n"
import { queryClient } from "@/services/react-query"
import { Styles } from "@/theme/styles"
import { isIOS, isWeb } from "@/utils/device"
import { Screen, useAppAlert } from "@/components"
import { AppStackScreenProps } from "@/navigators"
import React, { FC, useCallback, useEffect, useState } from "react"
import { FlatList, ScrollView, View } from "react-native"
import { Appbar, Button, IconButton, Snackbar, TextInput } from "react-native-paper"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { spacing } from "@/theme/spacing"
import tinycolor from "tinycolor2"

const icons = [
  "airplane", // Flights
  "car", // Car rentals
  "bus", // Bus travel
  "train", // Train tickets
  "bike", // Bike rentals
  "ferry", // Ferry trips
  "home-city-outline", // Accommodations or home stays
  "silverware-fork-knife", // Dining out
  "coffee-outline", // Cafés
  "glass-cocktail", // Entertainment, drinks
  "ticket-confirmation-outline", // Event tickets
  "wallet-travel", // General travel expenses
  "currency-usd", // Expenses in USD
  "beach", // Beach activities
  "image-filter-hdr", // Mountain activities
  "creation", // Parks and recreation
  "bank", // Museums
  "church", // Places of worship or historic sites
  "map-marker", // Locations
  "camera-outline", // Photography or memories
  "heart", // Favorite spots
  "file-document-outline", // Travel documents
  "passport", // International travel
  "cellphone", // Mobile data or contact
  "laptop", // Work-related expenses
  "bag-personal", // Personal shopping
  "tshirt-crew", // Clothing purchases
  "sale", // Deals
  "tag-heart", // Souvenirs
  "umbrella", // Miscellaneous
  "medal-outline", // Special awards or entries
  "security", // Safety or insurance
  "hospital-box", // Health or medical
  "pill", // Medication
  "seat", // Seat selections in flights
  "human-male-board", // Tours and guides
  "calendar-heart", // Special dates
  "wallet-giftcard", // Gift expenses
  "help-circle", // Help or inquiries
  "bed", // Accommodations
  "train-car", // Train accommodations
  "coffee", // Cafés (icon without outline)
  "binoculars", // Sightseeing
  "cart", // Shopping
  "note-text", // Notes
  "atm", // Cash withdrawals
  "atom", // Science or educational activities
  "assistant", // Assistance services
  "palette", // Art and creativity
  "account", // Personal account or profile
  "pig-variant", // Savings
  "shark", // Adventure activities
  "chef-hat", // Cooking classes or food experiences
  "shoe-sneaker", // Hiking or walking tours
  "cloud", // Weather
  "auto-fix", // Automatic scheduling or planning
  "camera", // Photography (icon without outline)
  "cog", // Settings
  "face-man-shimmer", // Beauty or wellness services
  "bag-suitcase", // Luggage
  "tram", // Tram travel
  "taxi", // Taxi services
  "flash", // Energy or nightlife
  "moon-full", // Nighttime activities
  "snowflake", // Winter sports
  "water", // Water activities
  "waves", // Beach or sea activities
  "adjust", // Adjustments or modifications
  "beer",
]

export const colors = [
  "#F44336", // Red 500
  "#E91E63", // Pink 500
  "#9C27B0", // Purple 500
  "#673AB7", // Deep Purple 500
  "#3F51B5", // Indigo 500
  "#2196F3", // Blue 500
  "#03A9F4", // Light Blue 500
  "#00BCD4", // Cyan 500
  "#009688", // Teal 500
  "#4CAF50", // Green 500
  "#8BC34A", // Light Green 500
  "#CDDC39", // Lime 500
  "#FFEB3B", // Yellow 500
  "#FFC107", // Amber 500
  "#FF9800", // Orange 500
  "#FF5722", // Deep Orange 500
  "#795548", // Brown 500
  "#9E9E9E", // Grey 500
  "#607D8B", // Blue Grey 500
  "#D32F2F", // Red 700
  "#C2185B", // Pink 700
  "#7B1FA2", // Purple 700
  "#512DA8", // Deep Purple 700
  "#303F9F", // Indigo 700
  "#1976D2", // Blue 700
  "#0288D1", // Light Blue 700
  "#0097A7", // Cyan 700
  "#00796B", // Teal 700
  "#388E3C", // Green 700
  "#689F38", // Light Green 700
  "#AFB42B", // Lime 700
  "#FBC02D", // Yellow 700
  "#FFA000", // Amber 700
  "#F57C00", // Orange 700
  "#E64A19", // Deep Orange 700
  "#5D4037", // Brown 700
  "#616161", // Grey 700
  "#455A64", // Blue Grey 700
  "#FF1744", // Red A400
  "#F50057", // Pink A400
  "#D500F9", // Purple A400
  "#651FFF", // Deep Purple A400
  "#3D5AFE", // Indigo A400
  "#2979FF", // Blue A400
  "#00B0FF", // Light Blue A400
  "#00E5FF", // Cyan A400
  "#1DE9B6", // Teal A400
  "#00E676", // Green A400
  "#76FF03", // Light Green A400
  "#C6FF00", // Lime A400
  "#FFFF00", // Yellow A100
  "#FFD740", // Amber A200
  "#FFAB40", // Orange A200
  "#FF6E40", // Deep Orange A200
  "#E0E0E0", // Grey 300
  "#BDBDBD", // Grey 400
  "#9E9E9E", // Grey 500
  "#757575", // Grey 600
  "#616161", // Grey 700
  "#424242", // Grey 800
  "#212121", // Grey 900
  "#ECEFF1", // Blue Grey 50
  "#CFD8DC", // Blue Grey 100
  "#B0BEC5", // Blue Grey 200
  "#90A4AE", // Blue Grey 300
  "#78909C", // Blue Grey 400
  "#607D8B", // Blue Grey 500
  "#546E7A", // Blue Grey 600
  "#455A64", // Blue Grey 700
  "#37474F", // Blue Grey 800
  "#263238", // Blue Grey 900
  "#000000", // Black
  "#FFFFFF", // White
]
interface CategoryDetailScreenProps extends AppStackScreenProps<"CategoryDetail"> {}

export const CategoryDetailScreen: FC<CategoryDetailScreenProps> = function CategoryDetailScreen({
  navigation,
  route,
}) {
  const { alert } = useAppAlert()
  const { data: categories } = useGetCategories()
  const category = categories?.data?.find(
    (item) => String(item.id) === String(route?.params?.categoryId),
  )

  const addCategory = useAddCategory()
  const deleteCategory = useDeleteCategory()
  const updateCategory = useUpdateCategory()
  const [name, setName] = useState(category?.name ?? "name")
  const [color, setColor] = useState(category?.color ?? colors[0])
  const [icon, setIcon] = useState(category?.icon ?? icons[0])

  useEffect(() => {
    if (!category) return
    setName(category.name ?? "name")
    setColor(category.color ?? colors[0])
    setIcon(category.icon ?? icons[0])
  }, [category])
  const inset = useSafeAreaInsets()
  const [visible, setVisible] = React.useState(false)

  const onDismissSnackBar = () => setVisible(false)

  // const theme = useTheme()

  const onAction = async () => {
    try {
      if (category?.id !== null && category?.id !== undefined) {
        await updateCategory.mutateAsync({
          color,
          icon,
          name,
          id: String(category.id),
        })
      } else {
        await addCategory.mutateAsync({
          color,
          icon,
          name,
        })
      }
      navigation.goBack()
    } catch (error) {
      alert(
        error instanceof Error ? error.message : translate("serverMessages.COMMON_UNKNOWN_ERROR"),
      )
    }
  }

  const onDelete = async () => {
    if (category?.id === null || category?.id === undefined) return
    try {
      await deleteCategory.mutateAsync(String(category.id))
      queryClient.invalidateQueries({ queryKey: ["categories"] })
      navigation.goBack()
    } catch (error) {
      alert(
        error instanceof Error ? error.message : translate("serverMessages.COMMON_UNKNOWN_ERROR"),
      )
    }
  }

  const renderIcon = useCallback(
    ({ item }: { item: string }) => (
      <IconButton
        mode={item === icon ? "contained-tonal" : undefined}
        onPress={() => setIcon(item)}
        size={28}
        icon={item}
      />
    ),
    [icon],
  )

  const renderColor = useCallback(
    ({ item }: { item: string }) => (
      <IconButton
        icon={item === color ? "check" : ""}
        onPress={() => setColor(item)}
        style={{ backgroundColor: item }}
        iconColor={tinycolor(color || "").isLight() ? "black" : "white"}
      />
    ),
    [color],
  )

  return (
    <Screen
      safeAreaEdges={["bottom"]}
      contentContainerStyle={Styles.flexGrow1}
      statusBarStyle={isIOS ? "light" : "auto"}
      header={
        <Appbar.Header elevated statusBarHeight={isIOS ? 0 : undefined}>
          <Appbar.Action icon="close" isLeading onPress={() => navigation.goBack()} />
          <Appbar.Content
            title={category ? translate("editCategory") : translate("addNewCategory")}
          />
          {!category?.isDefault && category && (
            <Appbar.Action
              icon="delete"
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
              size={24}
            />
          )}
        </Appbar.Header>
      }
      preset="scroll"
    >
      <View style={[Styles.justifyBetween, Styles.flex1]}>
        <View style={[Styles.gapMd, Styles.pyMd]}>
          <View style={[Styles.rowItemsCenter, Styles.justifyCenter]}>
            <CategoryItem
              item={{
                color,
                icon,
                name,
              }}
            />
          </View>
          <View style={Styles.pxMd}>
            <TextInput
              value={name}
              onChangeText={setName}
              label={translate("categoryName")}
              mode="outlined"
              autoFocus
              selectTextOnFocus
            />
          </View>

          <ScrollView
            horizontal
            contentContainerStyle={Styles.pxSm}
            showsHorizontalScrollIndicator={false}
            directionalLockEnabled={true}
            alwaysBounceVertical={false}
          >
            <FlatList
              scrollEnabled={isWeb}
              numColumns={Math.ceil(icons.length / 4)}
              showsHorizontalScrollIndicator={false}
              data={icons}
              keyExtractor={(i) => i}
              renderItem={renderIcon}
            />
          </ScrollView>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            directionalLockEnabled={true}
            alwaysBounceVertical={false}
            contentContainerStyle={Styles.pxSm}
          >
            <FlatList
              scrollEnabled={isWeb}
              initialNumToRender={30}
              numColumns={Math.ceil(colors.length / 4)}
              showsHorizontalScrollIndicator={false}
              data={colors}
              keyExtractor={(i) => i}
              renderItem={renderColor}
            />
          </ScrollView>
        </View>
        <View style={[Styles.pxMd, !isIOS && { paddingBottom: spacing.xl }]}>
          <Button
            style={[{ marginBottom: inset.bottom }, Styles.mxMd]}
            mode="contained-tonal"
            onPress={onAction}
          >
            {category ? translate("update") : translate("add")}
          </Button>
        </View>
      </View>
      <Snackbar
        visible={visible}
        onDismiss={onDismissSnackBar}
        action={{
          label: "Close",
          onPress: onDismissSnackBar,
        }}
      >
        {translate("canNotDeleteCategory")}
      </Snackbar>
    </Screen>
  )
}
