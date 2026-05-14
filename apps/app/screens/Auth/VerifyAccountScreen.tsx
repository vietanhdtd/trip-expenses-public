import { KeyboardDismissView, ThemedBackdrop } from "@/components"
import { AppStackScreenProps } from "@/navigators"
import { colors, spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { isIOS } from "@/utils/device"
import { translate } from "@/i18n"
import React, { FC } from "react"
import { KeyboardAvoidingView, StyleSheet, View } from "react-native"
import { Appbar, Button, Card, Icon, Text, useTheme } from "react-native-paper"

interface VerifyAccountScreenProps extends AppStackScreenProps<"VerifyAccount"> {}

export const VerifyAccountScreen: FC<VerifyAccountScreenProps> = function VerifyAccountScreen({
  navigation,
  route,
}) {
  const theme = useTheme()
  const hasError = !!route.params?.error
  const email = route.params?.email ?? null
  const iconName = hasError ? "alert-circle" : "check-circle"
  const iconColor = hasError ? theme.colors.error : theme.colors.primary

  return (
    <KeyboardAvoidingView style={styles.container} behavior={isIOS ? "padding" : "height"}>
      <View style={styles.container}>
        <Appbar.Header mode="small" elevated style={{ backgroundColor: colors.transparent }}>
          <Appbar.BackAction
            color={colors.background}
            size={24}
            containerColor={theme.colors.primary}
            isLeading
            onPress={() => navigation.replace("Login", { email })}
          />
        </Appbar.Header>
        <ThemedBackdrop density="dense" />
        <KeyboardDismissView>
          <View style={Styles.flex1}>
            <View style={[Styles.itemsCenter, Styles.justifyCenter, Styles.flex02]} />
            <Card style={[Styles.mMd, styles.card]}>
              <Card.Content style={styles.content}>
                <View
                  style={[styles.iconBadge, { backgroundColor: theme.colors.primaryContainer }]}
                >
                  <Icon source={iconName} size={44} color={iconColor} />
                </View>

                <Text variant="headlineSmall" style={styles.title}>
                  {translate("verifyAccount")}
                </Text>

                <Text
                  variant="bodyLarge"
                  style={[styles.description, { color: theme.colors.onSurfaceVariant }]}
                >
                  {translate(hasError ? "verifyAccountError" : "verifyAccountSuccess")}
                </Text>

                {email ? (
                  <View
                    style={[styles.emailPanel, { backgroundColor: theme.colors.surfaceVariant }]}
                  >
                    <Text
                      variant="labelMedium"
                      style={[styles.emailLabel, { color: theme.colors.onSurfaceVariant }]}
                    >
                      {translate("verifyAccountEmailLabel")}
                    </Text>
                    <Text variant="bodyLarge" style={styles.email} numberOfLines={2}>
                      {email}
                    </Text>
                  </View>
                ) : null}

                <Button
                  mode="contained"
                  style={styles.loginButton}
                  onPress={() => navigation.replace("Login", { email })}
                >
                  {translate("backToLogin")}
                </Button>
              </Card.Content>
            </Card>
          </View>
        </KeyboardDismissView>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: spacing.lg,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.lg,
  },
  container: { flex: 1 },
  content: {
    alignItems: "center",
  },
  description: {
    marginBottom: spacing.lg,
    textAlign: "center",
  },
  email: {
    fontWeight: "600",
    textAlign: "center",
  },
  emailLabel: {
    marginBottom: spacing.xxs,
    textAlign: "center",
    textTransform: "uppercase",
  },
  emailPanel: {
    alignSelf: "stretch",
    borderRadius: spacing.md,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  iconBadge: {
    alignItems: "center",
    borderRadius: 999,
    height: 88,
    justifyContent: "center",
    marginBottom: spacing.md,
    width: 88,
  },
  loginButton: {
    alignSelf: "stretch",
  },
  title: {
    marginBottom: spacing.sm,
    textAlign: "center",
  },
})
