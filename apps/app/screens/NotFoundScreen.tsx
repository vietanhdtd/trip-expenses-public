import React, { FC } from "react"
import { TextStyle, ViewStyle } from "react-native"
import { Button, Text } from "react-native-paper"
import { Screen } from "@/components"
import { useAuthState } from "@/hooks/useAuthState"
import { AppStackScreenProps } from "@/navigators"
import { spacing } from "@/theme"

interface NotFoundScreenProps extends AppStackScreenProps<"NotFound"> {}

export const NotFoundScreen: FC<NotFoundScreenProps> = function NotFoundScreen({ navigation }) {
  const { user } = useAuthState()

  return (
    <Screen preset="scroll" contentContainerStyle={$container} safeAreaEdges={["top", "bottom"]}>
      <Text variant="displayLarge" style={$title}>
        404
      </Text>
      <Text variant="titleMedium" style={$subtitle}>
        Oops! The page you're looking for doesn't exist.
      </Text>
      <Button
        mode="contained"
        onPress={() => navigation.navigate(user ? "Home" : "Welcome")}
        style={$button}
      >
        {user ? "Go Home" : "Go to Welcome"}
      </Button>
    </Screen>
  )
}

const $container: ViewStyle = {
  flex: 1,
  alignItems: "center",
  justifyContent: "center",
  paddingHorizontal: spacing.lg,
  paddingBottom: spacing.xxxl,
  paddingTop: spacing.xxxl,
}

const $title: TextStyle = {
  marginBottom: spacing.md,
  fontWeight: "bold",
}

const $subtitle: TextStyle = {
  marginBottom: spacing.xxl,
  textAlign: "center",
  opacity: 0.7,
}

const $button: ViewStyle = {
  minWidth: 200,
}
