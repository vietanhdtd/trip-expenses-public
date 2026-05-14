import { KeyboardDismissView, ThemedBackdrop, useAppAlert } from "@/components"
import { translate } from "@/i18n"
import { AppStackScreenProps } from "@/navigators"
import { authService } from "@/services/backend/auth"
import { colors, spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { isIOS } from "@/utils/device"
import React, { FC, useState } from "react"
import { KeyboardAvoidingView, StyleSheet, View } from "react-native"
import { Appbar, Button, Card, Icon, Text, useTheme } from "react-native-paper"

interface UnverifiedEmailScreenProps extends AppStackScreenProps<"UnverifiedEmail"> {}

type VerificationStatus = "pending" | "verified" | "unknown"

export const UnverifiedEmailScreen: FC<UnverifiedEmailScreenProps> = function UnverifiedEmailScreen({
  navigation,
  route,
}) {
  const theme = useTheme()
  const { alert } = useAppAlert()
  const [resending, setResending] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [status, setStatus] = useState<VerificationStatus>("pending")
  const email = route.params?.email ?? null

  const onResend = async () => {
    if (!email) return

    setResending(true)
    const { error, success } = await authService.sendVerificationEmail(
      email,
      authService.buildVerifyEmailCallbackUrl(email),
    )

    if (error) alert(error.message)
    else if (success) alert(success.message)
    setResending(false)
  }

  const onRefresh = async () => {
    if (!email) return

    setRefreshing(true)
    const { error } = await authService.checkEmailVerification(email)

    if (error) {
      setStatus("unknown")
      alert(error.message)
    } else {
      setStatus("pending")
    }
    setRefreshing(false)
  }

  const statusText =
    status === "verified"
      ? translate("emailVerificationVerified")
      : status === "unknown"
        ? translate("emailVerificationUnknown")
        : translate("emailVerificationPending")

  const iconName = status === "verified" ? "check-circle" : "email-alert"
  const iconColor = status === "verified" ? theme.colors.primary : theme.colors.error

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
                <View style={[styles.iconBadge, { backgroundColor: theme.colors.primaryContainer }]}>
                  <Icon source={iconName} size={44} color={iconColor} />
                </View>

                <Text variant="headlineSmall" style={styles.title}>
                  {translate("emailVerificationStatusTitle")}
                </Text>

                <Text
                  variant="bodyLarge"
                  style={[styles.description, { color: theme.colors.onSurfaceVariant }]}
                >
                  {email ? translate("unverifiedEmailDesc", { email }) : translate("sentEmailFallbackDesc")}
                </Text>

                <View style={[styles.emailPanel, { backgroundColor: theme.colors.surfaceVariant }]}>
                  <Text
                    variant="labelMedium"
                    style={[styles.emailLabel, { color: theme.colors.onSurfaceVariant }]}
                  >
                    {translate("emailVerificationStatusLabel")}
                  </Text>
                  <Text variant="bodyLarge" style={styles.email} selectable>
                    {statusText}
                  </Text>
                </View>

                <View style={styles.formContainer}>
                  {email ? (
                    <>
                      <Button
                        mode="contained"
                        style={styles.button}
                        loading={resending}
                        disabled={resending || refreshing}
                        onPress={onResend}
                      >
                        {translate("resendEmail")}
                      </Button>
                      <Button
                        style={[styles.button, Styles.mtSm]}
                        loading={refreshing}
                        disabled={resending || refreshing}
                        onPress={onRefresh}
                      >
                        {translate("refreshStatus")}
                      </Button>
                    </>
                  ) : null}
                  {status === "verified" ? (
                    <Button
                      style={[styles.button, Styles.mtSm]}
                      onPress={() => navigation.replace("Login", { email })}
                    >
                      {translate("backToLogin")}
                    </Button>
                  ) : !email ? (
                    <Button mode="contained" style={styles.button} onPress={() => navigation.replace("Login", { email })}>
                      {translate("backToLogin")}
                    </Button>
                  ) : null}
                </View>
              </Card.Content>
            </Card>
          </View>
        </KeyboardDismissView>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  button: {
    alignSelf: "stretch",
  },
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
  formContainer: {
    alignSelf: "stretch",
    width: "100%",
  },
  iconBadge: {
    alignItems: "center",
    borderRadius: 999,
    height: 88,
    justifyContent: "center",
    marginBottom: spacing.md,
    width: 88,
  },
  title: {
    marginBottom: spacing.sm,
    textAlign: "center",
  },
})
