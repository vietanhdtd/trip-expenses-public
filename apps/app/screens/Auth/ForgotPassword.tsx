import { AnimatedHeight, KeyboardDismissView, PasswordInput, ThemedBackdrop, useAppAlert } from "@/components"
import { translate } from "@/i18n"
import { authService } from "@/services/backend/auth"
import { colors, spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { isIOS } from "@/utils/device"
import { AppStackScreenProps } from "@/navigators"
import React, { FC, useMemo, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { KeyboardAvoidingView, StyleSheet, View } from "react-native"
import { Appbar, Button, Card, HelperText, Icon, Text, TextInput, useTheme } from "react-native-paper"

interface ForgotPasswordProps extends AppStackScreenProps<"ForgotPassword"> {}
type ForgotPasswordRequestForm = { email: string }
type ResetPasswordForm = { password: string; confirmPassword: string }

export const ForgotPassword: FC<ForgotPasswordProps> = function ForgotPassword({ navigation, route }) {
  const theme = useTheme()
  const { alert } = useAppAlert()
  const [loading, setLoading] = useState(false)
  const requestForm = useForm<ForgotPasswordRequestForm>({
    defaultValues: { email: route.params?.email ?? "" },
  })
  const resetForm = useForm<ResetPasswordForm>({
    defaultValues: { password: "", confirmPassword: "" },
  })
  const resetToken = useMemo(() => route.params?.token ?? null, [route.params?.token])
  const email = route.params?.email ?? null
  const routeError = route.params?.error ?? null

  const submitResetRequest = requestForm.handleSubmit(async (values) => {
    setLoading(true)
    const { error } = await authService.requestPasswordReset(
      values.email,
      authService.buildResetPasswordRedirectUrl(values.email),
    )

    if (error) alert(error.message)
    else navigation.replace("SentEmail", { email: values.email, flow: "reset-password" })
    setLoading(false)
  })

  const submitResetPassword = resetForm.handleSubmit(async (values) => {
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
            onPress={navigation.goBack}
          />
        </Appbar.Header>
        <ThemedBackdrop density="dense" />
        <KeyboardDismissView>
          <View style={Styles.flex1}>
            <View style={[Styles.itemsCenter, Styles.justifyCenter, Styles.flex02]} />
            <Card style={[Styles.mMd, styles.card]}>
              <Card.Content style={styles.content}>
                <View style={[styles.iconBadge, { backgroundColor: theme.colors.primaryContainer }]}>
                  <Icon source={resetToken ? "lock-reset" : "email-search"} size={44} color={theme.colors.primary} />
                </View>

                <Text variant="headlineSmall" style={styles.title}>
                  {translate(resetToken ? "resetPassword" : "forgotPassword")}
                </Text>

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

                {resetToken ? (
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
                        control={resetForm.control}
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
                      <AnimatedHeight hide={!resetForm.formState.errors.password}>
                        <HelperText type="error" visible={!!resetForm.formState.errors.password}>
                          {translate("validatePassword")}
                        </HelperText>
                      </AnimatedHeight>

                      <Controller
                        name="confirmPassword"
                        rules={{
                          validate: (value) =>
                            value === resetForm.watch("password") || translate("passwordNotMatch"),
                        }}
                        control={resetForm.control}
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
                      {resetForm.formState.errors.confirmPassword?.message ? (
                        <HelperText type="error" visible>
                          {resetForm.formState.errors.confirmPassword?.message}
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
                ) : (
                  <>
                    <Text
                      variant="bodyLarge"
                      style={[styles.description, { color: theme.colors.onSurfaceVariant }]}
                    >
                      {translate("forgotPasswordDesc")}
                    </Text>

                    <View style={styles.formContainer}>
                      <Controller
                        name="email"
                        rules={{ required: true, pattern: /^\S+@\S+$/i }}
                        control={requestForm.control}
                        render={({ field }) => (
                          <TextInput
                            {...field}
                            value={field.value}
                            onChangeText={field.onChange}
                            label="Email"
                            mode="outlined"
                            keyboardType="email-address"
                            placeholder="email@address.com"
                            autoCapitalize="none"
                            error={!!requestForm.formState.errors.email}
                          />
                        )}
                      />
                      <AnimatedHeight hide={!requestForm.formState.errors.email}>
                        <HelperText type="error" visible={!!requestForm.formState.errors.email}>
                          {translate("invalidEmail")}
                        </HelperText>
                      </AnimatedHeight>

                      <Button
                        style={[styles.button, Styles.mtMd]}
                        mode="contained"
                        loading={loading}
                        disabled={loading}
                        onPress={submitResetRequest}
                      >
                        {translate("sendResetLink")}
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
