import { ThemedBackdrop, useAppAlert } from "@/components"
import { AppStackScreenProps } from "@/navigators"
import { authService } from "@/services/backend/auth"
import { colors, spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { translate } from "@/i18n"
import React, { FC, useState } from "react"
import { StyleSheet, View } from "react-native"
import { Appbar, Button, Card, Icon, Text, useTheme } from "react-native-paper"

interface SentEmailScreenProps extends AppStackScreenProps<"SentEmail"> {}

export const SentEmailScreen: FC<SentEmailScreenProps> = function SentEmailScreen({ navigation, route }) {
  const theme = useTheme()
  const { alert } = useAppAlert()
  const [loading, setLoading] = useState(false)
  const email = route.params?.email ?? null
  const flow = route.params?.flow ?? "verify-account"
  const isVerifyFlow = flow === "verify-account"
  const descriptionKey = email
    ? isVerifyFlow
      ? "sentVerificationEmailDesc"
      : "sentResetEmailDesc"
    : "sentEmailFallbackDesc"

  const onResend = async () => {
    if (!email) return

    setLoading(true)
    const result = isVerifyFlow
      ? await authService.sendVerificationEmail(
          email,
          authService.buildVerifyEmailCallbackUrl(email),
        )
      : await authService.requestPasswordReset(
          email,
          authService.buildResetPasswordRedirectUrl(email),
        )

    if (result.error) alert(result.error.message)
    else alert(translate("sentEmailSuccess"))
    setLoading(false)
  }

  return (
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
      <View style={Styles.flex1}>
        <View style={[Styles.itemsCenter, Styles.justifyCenter, Styles.flex02]} />
        <Card style={[Styles.mMd, styles.card]}>
          <Card.Content style={styles.content}>
            <View style={[styles.iconBadge, { backgroundColor: theme.colors.primaryContainer }]}>
              <Icon source="email-check" size={44} color={theme.colors.primary} />
            </View>

            <Text variant="headlineSmall" style={styles.title}>
              {translate("sentEmail")}
            </Text>

            <Text variant="bodyLarge" style={[styles.description, { color: theme.colors.onSurfaceVariant }]}>
              {translate(descriptionKey, { email: email ?? "" })}
            </Text>

            {email ? (
              <View style={[styles.emailPanel, { backgroundColor: theme.colors.surfaceVariant }]}>
                <Text variant="labelMedium" style={[styles.emailLabel, { color: theme.colors.onSurfaceVariant }]}>
                  {translate("sentEmailAddressLabel")}
                </Text>
                <Text variant="bodyLarge" style={styles.email} selectable numberOfLines={2}>
                  {email}
                </Text>
              </View>
            ) : null}

            <View style={styles.formContainer}>
              {email ? (
                <Button mode="contained" style={styles.button} loading={loading} disabled={loading} onPress={onResend}>
                  {translate("resendEmail")}
                </Button>
              ) : null}
              <Button
                mode={email ? "text" : "contained"}
                style={[styles.button, email ? Styles.mtSm : null]}
                onPress={() => navigation.replace("Login", { email })}
              >
                {translate("backToLogin")}
              </Button>
            </View>
          </Card.Content>
        </Card>
      </View>
    </View>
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
