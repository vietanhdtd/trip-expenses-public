import { Trip, useRemoveTrip, useTripsList } from "@/hooks/trips"
import { translate } from "@/i18n"
import { queryClient } from "@/services/react-query"
import { spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { isIOS } from "@/utils/device"
import { remove, save } from "@/utils/storage"
import { EmptyState, Screen, ThemedBackdrop, useAppAlert } from "@/components"
import { TripsStackScreenProps } from "@/navigators"
import dayjs from "dayjs"
import React, { FC, useState } from "react"
import { ScrollView, TextStyle, View, ViewStyle } from "react-native"
import { Appbar, Divider, IconButton, List, Menu } from "react-native-paper"

interface TripsScreenProps extends TripsStackScreenProps<"Trips"> {}

export const TripsScreen: FC<TripsScreenProps> = function TripsScreen({ navigation }) {
  const { data: trips, isLoading } = useTripsList()
  const deleteTrip = useRemoveTrip()
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
  const { alert } = useAppAlert()

  const onSelect = async (trip: Trip) => {
    save("selected-trip", trip)
    queryClient.invalidateQueries({ queryKey: ["selected-trip"] })
    navigation.goBack()
  }

  const toAddTrip = (trip: Trip) => {
    setSelectedTrip(null)
    navigation.navigate("AddTrip", { tripId: trip.id })
  }

  const confirmDeleteTrip = async (trip: Trip) => {
    try {
      await deleteTrip.mutateAsync(trip.id)
    } catch (error) {
      alert(error instanceof Error ? error.message : translate("serverMessages.COMMON_UNKNOWN_ERROR"))
    }
  }

  const clearSelectedTrip = () => {
    remove("selected-trip")
    queryClient.invalidateQueries({ queryKey: ["selected-trip"] })
  }

  const renderItem = (trip: Trip) => {
    return (
      <View key={trip.id}>
        <List.Item
          title={trip.name}
          titleStyle={fontSize}
          description={`${dayjs(trip.startDate).format("DD/MM/YYYY")} - ${dayjs(trip.endDate).format("DD/MM/YYYY")}`}
          left={(props) => <List.Icon {...props} icon="airplane" />}
          onPress={() => onSelect(trip)}
          right={() => (
            <Menu
              visible={selectedTrip?.id === trip.id}
              onDismiss={() => setSelectedTrip(null)}
              anchor={<IconButton icon="dots-vertical" onPress={() => setSelectedTrip(trip)} />}
            >
              <Menu.Item leadingIcon="pencil" title={translate("edit")} onPress={() => toAddTrip(trip)} />
              <Menu.Item
                leadingIcon="delete"
                title={translate("delete")}
                onPress={() => {
                  setSelectedTrip(null)
                  alert(translate("notice"), translate("deleteConfirm"), [
                    { text: translate("cancel") },
                    { text: "OK", style: "destructive", onPress: () => confirmDeleteTrip(trip) },
                  ])
                }}
              />
            </Menu>
          )}
        />
        <Divider />
      </View>
    )
  }

  return (
    <Screen
      style={$root}
      preset="fixed"
      contentContainerStyle={[Styles.flexGrow1]}
      statusBarStyle={isIOS ? "light" : "auto"}
      header={
        <Appbar.Header statusBarHeight={isIOS ? 0 : undefined} elevated>
          <Appbar.Action icon="close" onPress={navigation.goBack} isLeading />
          <Appbar.Content title={translate("trips")} />
          <Appbar.Action icon="plus" onPress={() => navigation.navigate("AddTrip")} />
        </Appbar.Header>
      }
    >
      <ThemedBackdrop density="sparse" backgroundOpacity={0} iconOpacity={opacity} />
      <ScrollView contentContainerStyle={[Styles.flexGrow1, { paddingBottom: spacing.xxxl * 2 }]}>
        {trips?.data?.map(renderItem)}
        <EmptyState
          loading={isLoading}
          action={() => navigation.navigate("AddTrip")}
          buttonText={translate("createTripNow")}
          emptyText={translate("noTrip")}
          data={trips?.data}
        />
        {__DEV__ && <IconButton icon={"delete"} onPress={clearSelectedTrip} />}
      </ScrollView>
    </Screen>
  )
}

const $root: ViewStyle = {
  flex: 1,
}

const opacity = 0.3

const fontSize: TextStyle = { fontSize: 20 }
