import { spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { Image } from "expo-image"
import React from "react"
import { ImageStyle, Pressable, View, ViewStyle } from "react-native"
import { ActivityIndicator, Button, Text } from "react-native-paper"

const image = require("assets/images/image.png")

type EmptyStateProps = {
  emptyText: string
  action?: () => void
  buttonText?: string
  data?: any[] | null | undefined
  loading?: boolean
}

export const EmptyState = ({
  emptyText,
  action,
  buttonText,
  data,
  loading = false,
}: EmptyStateProps) => {
  if (loading) {
    return (
      <View style={$noTrip}>
        <ActivityIndicator size="large" />
      </View>
    )
  }

  if (!data?.length || data?.length === 0) {
    return (
      <Pressable onPress={action} style={$noTrip}>
        <View style={[Styles.itemsCenter, Styles.pSm]}>
          <Image contentFit="contain" style={$welcomeLogo} source={image} />
          <Text>{emptyText}</Text>
          {!!buttonText && (
            <Button style={Styles.myXs} labelStyle={[Styles.textUppercase]}>
              {buttonText}
            </Button>
          )}
        </View>
      </Pressable>
    )
  } else return null
}

const $welcomeLogo: ImageStyle = {
  height: 70,
  width: 70,
  marginVertical: spacing.lg,
}

const $noTrip: ViewStyle = {
  flexGrow: 1,
  alignItems: "center",
  justifyContent: "center",
}
