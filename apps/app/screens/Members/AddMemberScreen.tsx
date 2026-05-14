import { useAddMember, useDeleteMember, useMemberList, useUpdateMember } from "@/hooks/members"
import { useGetSelectedTrip } from "@/hooks/trips"
import { translate } from "@/i18n"
import { Styles } from "@/theme/styles"
import { Screen, useAppAlert } from "@/components"
import { AppStackScreenProps } from "@/navigators"
import React, { FC, useCallback, useEffect, useMemo, useState } from "react"
import { FlatList, ScrollView, View } from "react-native"
import { Appbar, Button, IconButton, TextInput, useTheme } from "react-native-paper"
import { colors } from "../Settings/CategoryDetailScreen"
import { isIOS, isWeb } from "@/utils/device"
import tinycolor from "tinycolor2"
// import { useNavigation } from "@react-navigation/native"
// import { useStores } from "@/models"

interface AddMemberScreenProps extends AppStackScreenProps<"AddMember"> {}

export const AddMemberScreen: FC<AddMemberScreenProps> = function AddMemberScreen({
  navigation,
  route,
}) {
  const { data: trip } = useGetSelectedTrip()
  const { data: members } = useMemberList(trip?.id, true)
  const member = members?.data?.find((item) => String(item.id) === String(route.params?.memberId))
  const [color, setColor] = useState(member?.color ?? colors[0])
  const [name, setName] = useState(member?.name ?? "")

  useEffect(() => {
    if (!member) return
    setColor(member.color ?? colors[0])
    setName(member.name ?? "")
  }, [member])

  const addMember = useAddMember()
  const updateMember = useUpdateMember()
  const deleteMember = useDeleteMember()
  const theme = useTheme()
  const { alert } = useAppAlert()

  const renderColor = useCallback(
    ({ item }: { item: string }) => {
      const iconColor = tinycolor(item || "").isLight() ? "black" : "white"
      return (
        <IconButton
          icon={item === color ? "check" : ""}
          iconColor={iconColor}
          onPress={() => setColor(item)}
          style={{ backgroundColor: item }}
        />
      )
    },
    [color],
  )

  const onConfirm = async () => {
    if (!trip?.id) return
    try {
      if (!member) {
        await addMember.mutateAsync({
          color,
          name,
          tripId: String(trip?.id),
        })
      } else {
        await updateMember.mutateAsync({
          color,
          name,
          tripId: String(trip?.id),
          id: member.id,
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
    if (!member || !trip?.id) return
    try {
      await deleteMember.mutateAsync({ tripId: trip?.id, id: member?.id })
      navigation.goBack()
    } catch (error) {
      alert(
        error instanceof Error ? error.message : translate("serverMessages.COMMON_UNKNOWN_ERROR"),
      )
    }
  }

  const disabled = useMemo(
    () =>
      updateMember.isPending || deleteMember.isPending || addMember.isPending || !color || !name,
    [color, name, addMember.isPending, updateMember.isPending, deleteMember.isPending],
  )

  return (
    <Screen
      contentContainerStyle={Styles.flexGrow1}
      statusBarStyle={isIOS ? "light" : "auto"}
      header={
        <Appbar.Header elevated statusBarHeight={isIOS ? 0 : undefined}>
          <Appbar.Action icon="close" isLeading onPress={() => navigation.goBack()} />
          <Appbar.Content
            mode="medium"
            title={member ? translate("updateMember") : translate("addNewMember")}
          />
          <Appbar.Action
            icon="check"
            isLeading
            onPress={onConfirm}
            loading={addMember.isPending}
            disabled={disabled}
          />
        </Appbar.Header>
      }
      preset="fixed"
    >
      <View style={[Styles.justifyBetween, Styles.pyLg, Styles.flex1]}>
        <View style={[Styles.flex1, Styles.gapXl]}>
          <View style={[Styles.pxSm]}>
            <TextInput
              value={name}
              autoFocus={!member}
              onChangeText={setName}
              label={translate("memberName")}
              mode="outlined"
            />
          </View>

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
        <View style={[Styles.pxSm, Styles.pbMd, Styles.rowItemsCenter]}>
          <Button
            labelStyle={theme.fonts.titleMedium}
            loading={addMember.isPending}
            style={Styles.flex1}
            mode="contained"
            disabled={disabled}
            onPress={onConfirm}
          >
            {member ? translate("update") : translate("add")}
          </Button>
          {!!member && (
            <IconButton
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
              mode="contained"
              disabled={updateMember.isPending || updateMember.isPending || deleteMember.isPending}
              iconColor={theme.colors.error}
              icon={"delete"}
            />
          )}
        </View>
      </View>
    </Screen>
  )
}
