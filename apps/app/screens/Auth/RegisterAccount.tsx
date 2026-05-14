import { AnimatedHeight, KeyboardDismissView, PasswordInput, ThemedBackdrop, useAppAlert } from "@/components"
import { translate } from "@/i18n"
import { authService } from "@/services/backend/auth"
import { colors, spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { isIOS } from "@/utils/device"
import { AppStackScreenProps } from "@/navigators"
import React, { FC, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import {
  KeyboardAvoidingView,
  StyleSheet,
  View,
} from "react-native"
import { Appbar, Button, Card, HelperText, Icon, Text, TextInput, useTheme } from "react-native-paper"

interface RegisterAccountProps extends AppStackScreenProps<"RegisterAccount"> {}
type LoginForm = { email: string; password: string; confirmPassword: string }

export const RegisterAccount: FC<RegisterAccountProps> = function RegisterAccount({ navigation }) {
  const [loading, setLoading] = useState(false)
  const theme = useTheme()
  const { alert } = useAppAlert()
  const form = useForm<LoginForm>({
    defaultValues: { email: "", password: "", confirmPassword: "" },
  })

  const signUpWithEmail = form.handleSubmit(async (values) => {
    setLoading(true)
    const { error } = await authService.register(
      values.email,
      values.password,
      authService.buildVerifyEmailCallbackUrl(values.email),
    )
    if (error) {
      alert(error.message)
    } else {
      navigation.replace("SentEmail", { email: values.email, flow: "verify-account" })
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
            <View style={[Styles.itemsCenter, Styles.justifyCenter, Styles.flex015]} />
            <Card style={[Styles.mMd, styles.card]}>
              <Card.Content style={styles.content}>
                <View style={[styles.iconBadge, { backgroundColor: theme.colors.primaryContainer }]}>
                  <Icon source="account-plus" size={44} color={theme.colors.primary} />
                </View>

                <Text variant="headlineSmall" style={styles.title}>
                  {translate("createAccount")}
                </Text>

                <View style={styles.formContainer}>
                  <Controller
                    name="email"
                    rules={{ required: true, pattern: /^\S+@\S+$/i }}
                    control={form.control}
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
                      />
                    )}
                  />
                  <AnimatedHeight>
                    <Controller
                      name="password"
                      rules={{ required: true, minLength: 6 }}
                      control={form.control}
                      render={({ field }) => (
                        <PasswordInput
                          {...field}
                          value={field.value}
                          onChangeText={field.onChange}
                          label={translate("password")}
                          mode="outlined"
                          placeholder="P@ssW0rd"
                        />
                      )}
                    />
                  </AnimatedHeight>
                  <Controller
                    name="confirmPassword"
                    rules={{
                      validate: (value) =>
                        value === form.watch("password") || translate("passwordNotMatch"),
                    }}
                    control={form.control}
                    render={({ field }) => (
                      <PasswordInput
                        {...field}
                        value={field.value}
                        onChangeText={field.onChange}
                        label={translate("confirmPassword")}
                        mode="outlined"
                        placeholder="P@ssW0rd"
                      />
                    )}
                  />
                  {form.formState.errors.confirmPassword?.message ? (
                    <HelperText type="error">
                      {form.formState.errors.confirmPassword?.message}
                    </HelperText>
                  ) : null}

                  <Button
                    style={[styles.button, Styles.mtMd]}
                    loading={loading}
                    disabled={loading}
                    mode="contained"
                    onPress={signUpWithEmail}
                  >
                    {translate("signUp")}
                  </Button>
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
    marginBottom: spacing.lg,
    textAlign: "center",
  },
})
