import { AnimatedHeight, KeyboardDismissView, PasswordInput, ThemedBackdrop, useAppAlert } from "@/components"
import { translate } from "@/i18n"
import { AppStackScreenProps } from "@/navigators"
import { authService } from "@/services/backend/auth"
import { colors, spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { isIOS } from "@/utils/device"
import React, { FC, useMemo, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { KeyboardAvoidingView, StyleSheet, View } from "react-native"
import { Appbar, Button, Card, HelperText, Icon, Text, useTheme } from "react-native-paper"

interface ResetPasswordScreenProps extends AppStackScreenProps<"ResetPassword"> {}

type ResetPasswordForm = { password: string; confirmPassword: string }

export const ResetPasswordScreen: FC<ResetPasswordScreenProps> = function ResetPasswordScreen({ navigation, route }) {
  const theme = useTheme()
  const { alert } = useAppAlert()
  const [loading, setLoading] = useState(false)
  const form = useForm<ResetPasswordForm>({
    defaultValues: { password: "", confirmPassword: "" },
  })
  const resetToken = useMemo(() => route.params?.token ?? null, [route.params?.token])
  const email = route.params?.email ?? null
  const routeError = route.params?.error ?? null

  const submitResetPassword = form.handleSubmit(async (values) => {
    if (!resetToken) return

    setLoading(true)
    const { error, success } = await authService.resetPassword(resetToken, values.password)
    if (error) {
      alert(error.message)
    } else {
      alert(success?.message || translate("passwordChangedSuccess"))
      navigation.replace("Login", { email })
    }
    setLoading(false)
  })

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
                  <Icon source="lock-reset" size={44} color={theme.colors.primary} />
                </View>

                <Text variant="headlineSmall" style={styles.title}>
                  {translate("resetPassword")}
                </Text>

                {email ? (
                  <View style={[styles.emailPanel, { backgroundColor: theme.colors.surfaceVariant }]}> 
                    <Text variant="labelMedium" style={[styles.emailLabel, { color: theme.colors.onSurfaceVariant }]}> 
                      {translate("resetPasswordEmailLabel")}
                    </Text>
                    <Text variant="bodyLarge" style={styles.email} selectable numberOfLines={2}>
                      {email}
                    </Text>
                  </View>
                ) : null}

                {routeError ? (
                  <View style={[styles.emailPanel, { backgroundColor: theme.colors.errorContainer }]}> 
                    <Text variant="labelMedium" style={[styles.emailLabel, { color: theme.colors.onErrorContainer }]}> 
                      {translate("error")}
                    </Text>
                    <Text variant="bodyLarge" style={[styles.email, { color: theme.colors.onErrorContainer }]} selectable>
                      {routeError}
                    </Text>
                  </View>
                ) : null}

                {!resetToken ? (
                  <>
                    <Text
                      variant="bodyLarge"
                      style={[styles.description, { color: theme.colors.onSurfaceVariant }]}
                    >
                      {translate("verifyAccountError")}
                    </Text>
                    <View style={styles.formContainer}>
                      <Button
                        mode="contained"
                        style={styles.button}
                        onPress={() => navigation.replace("ForgotPassword", { email })}
                      >
                        {translate("sendResetLink")}
                      </Button>
                    </View>
                  </>
                ) : (
                  <>
                    <Text
                      variant="bodyLarge"
                      style={[styles.description, { color: theme.colors.onSurfaceVariant }]}
                    >
                      {translate("resetPasswordDesc")}
                    </Text>

                    <View style={styles.formContainer}>
                      <Controller
                        name="password"
                        rules={{ required: true, minLength: 8 }}
                        control={form.control}
                        render={({ field }) => (
                          <PasswordInput
                            {...field}
                            value={field.value}
                            onChangeText={field.onChange}
                            label={translate("newPassword")}
                            mode="outlined"
                          />
                        )}
                      />
                      <AnimatedHeight hide={!form.formState.errors.password}>
                        <HelperText type="error" visible={!!form.formState.errors.password}>
                          {translate("validatePassword")}
                        </HelperText>
                      </AnimatedHeight>

                      <Controller
                        name="confirmPassword"
                        rules={{
                          validate: (value) => value === form.watch("password") || translate("passwordNotMatch"),
                        }}
                        control={form.control}
                        render={({ field }) => (
                          <PasswordInput
                            {...field}
                            value={field.value}
                            onChangeText={field.onChange}
                            label={translate("confirmPassword")}
                            mode="outlined"
                          />
                        )}
                      />
                      {form.formState.errors.confirmPassword?.message ? (
                        <HelperText type="error" visible>
                          {form.formState.errors.confirmPassword?.message}
                        </HelperText>
                      ) : null}

                      <Button
                        style={[styles.button, Styles.mtMd]}
                        mode="contained"
                        loading={loading}
                        disabled={loading}
                        onPress={submitResetPassword}
                      >
                        {translate("updatePassword")}
                      </Button>
                    </View>
                  </>
                )}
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
