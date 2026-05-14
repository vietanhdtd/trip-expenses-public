import { EmptyState, Screen, useAppAlert } from "@/components"
import MemberIcon from "@/components/MemberIcon"
import { Member, useDeleteMember, useMemberList } from "@/hooks/members"
import { useGetSelectedTrip } from "@/hooks/trips"
import { translate } from "@/i18n"
import { AppStackScreenProps } from "@/navigators"
import { Styles } from "@/theme/styles"
import React, { useState } from "react"
import { FlatList, Pressable, View, ViewStyle } from "react-native"
import {
  Appbar,
  Divider,
  FAB,
  IconButton,
  Menu,
  Text,
  useTheme,
} from "react-native-paper"

interface MembersScreenProps extends AppStackScreenProps<"Members"> {}

export function MembersScreen({ navigation }: MembersScreenProps) {
  const { data: trip } = useGetSelectedTrip()
  const { data: members } = useMemberList(trip?.id, true)
  const deleteMember = useDeleteMember()
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)
  const theme = useTheme()
  const { alert } = useAppAlert()

  const confirmDeleteMember = async (member: Member) => {
    if (!trip?.id) return
    try {
      await deleteMember.mutateAsync({ tripId: trip.id, id: member.id })
    } catch (error) {
      alert(error instanceof Error ? error.message : translate("serverMessages.COMMON_UNKNOWN_ERROR"))
    }
  }

  const renderItem = ({ item }: { item: Member }) => {
    return (
      <Pressable
        style={[
          Styles.rowItemsCenter,
          Styles.justifyBetween,
          Styles.pxXs,
          Styles.pySm,
          Styles.mlSm,
        ]}
        onPress={() => navigation.push("AddMember", { memberId: item.id })}
      >
        <View style={[Styles.rowItemsCenter, Styles.gapSm, Styles.flex1]}>
          <MemberIcon color={item.color || ""} name={item.name || ""} />
          <Text variant="titleMedium">{item.name}</Text>
        </View>
        <Menu
          visible={selectedMember?.id === item.id}
          onDismiss={() => setSelectedMember(null)}
          anchor={<IconButton icon="dots-vertical" onPress={() => setSelectedMember(item)} />}
        >
          <Menu.Item
            leadingIcon="pencil"
            title={translate("edit")}
            onPress={() => {
              setSelectedMember(null)
              navigation.push("AddMember", { memberId: item.id })
            }}
          />
          <Menu.Item
            leadingIcon="delete"
            title={translate("delete")}
            onPress={() => {
              setSelectedMember(null)
              alert(translate("notice"), translate("deleteConfirm"), [
                { text: translate("cancel") },
                { text: "OK", style: "destructive", onPress: () => confirmDeleteMember(item) },
              ])
            }}
          />
        </Menu>
      </Pressable>
    )
  }

  return (
    <Screen
      style={$root}
      contentContainerStyle={$root}
      preset="fixed"
      header={
        <Appbar.Header elevated>
          <Appbar.BackAction isLeading onPress={navigation.goBack} />
          <Appbar.Content title={translate("members")} />
          <Appbar.Action icon={"plus"} size={28} onPress={() => navigation.push("AddMember")} />
        </Appbar.Header>
      }
    >
      <FlatList
        data={members?.data || []}
        style={Styles.flexGrow1}
        ItemSeparatorComponent={() => <Divider />}
        keyExtractor={(i) => `${i.id}`}
        stickyHeaderIndices={[0]}
        ListHeaderComponent={() => (
          <View
            style={[
              { backgroundColor: theme.colors.primaryContainer },
              Styles.rowItemsCenter,
              Styles.justifyBetween,
              Styles.pSm,
              Styles.pyXs,
            ]}
          >
            <Text variant="titleMedium">{translate("totalMembers")}</Text>
            <Text variant="titleLarge" style={Styles.textBold}>
              {members?.data?.length}
            </Text>
          </View>
        )}
        contentContainerStyle={[Styles.flexGrow1]}
        renderItem={renderItem}
        ListEmptyComponent={
          <EmptyState
            action={() => navigation.navigate("AddMember")}
            emptyText={translate("noMemberAdded")}
            buttonText={translate("addNewMember")}
          />
        }
      />
      <View
        style={[Styles.rowItemsCenter, Styles.justifyEnd, Styles.gapXs, Styles.pbXl, Styles.pxSm]}
      >
        <FAB
          icon="plus"
          label={translate("addNewMember")}
          onPress={() => navigation.navigate("AddMember")}
        />
      </View>
    </Screen>
  )
}

const $root: ViewStyle = {
  flex: 1,
}
