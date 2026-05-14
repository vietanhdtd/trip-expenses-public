import {
  AnimatedHeight,
  KeyboardDismissView,
  PasswordInput,
  ThemedBackdrop,
  useAppAlert,
} from "@/components"
import { translate } from "@/i18n"
import { authService } from "@/services/backend/auth"
import { spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import { AppStackScreenProps } from "@/navigators"
import { isIOS } from "@/utils/device"
import React, { FC, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { KeyboardAvoidingView, StyleSheet, View } from "react-native"
import { Button, Card, HelperText, Icon, Text, TextInput, useTheme } from "react-native-paper"

interface LoginScreenProps extends AppStackScreenProps<"Login"> {}

type LoginForm = { email: string; password: string }

export const LoginScreen: FC<LoginScreenProps> = function LoginScreen({ navigation, route }) {
  const theme = useTheme()
  const [loading, setLoading] = useState(false)
  const form = useForm<LoginForm>({
    defaultValues: { email: route.params?.email ?? "", password: "" },
  })
  const { alert } = useAppAlert()

  const signInWithEmail = form.handleSubmit(async (values) => {
    setLoading(true)
    const { error } = await authService.login(values.email, values.password)
    if (error?.messageCode === "AUTH_EMAIL_NOT_VERIFIED") {
      navigation.replace("UnverifiedEmail", { email: values.email })
    } else if (error?.message) {
      alert(error.message)
    }
    setLoading(false)
  })

  const onForgotPassword = () => {
    navigation.navigate("ForgotPassword", { email: form.getValues("email") })
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={isIOS ? "padding" : "height"}>
      <View style={styles.container}>
        <ThemedBackdrop density="dense" />
        <KeyboardDismissView>
          <View style={Styles.flex1}>
            <View style={[Styles.itemsCenter, Styles.justifyCenter, Styles.flex04]} />
            <Card style={[Styles.mMd, styles.card]}>
              <Card.Content style={styles.content}>
                <View
                  style={[styles.iconBadge, { backgroundColor: theme.colors.primaryContainer }]}
                >
                  <Icon source="login" size={44} color={theme.colors.primary} />
                </View>

                <Text variant="headlineSmall" style={styles.title}>
                  {translate("signIn")}
                </Text>

                <View style={styles.formContainer}>
                  <Controller
                    name="email"
                    rules={{ required: true, pattern: /^\S+@\S+$/i }}
                    control={form.control}
                    render={({ field }) => (
                      <>
                        <TextInput
                          {...field}
                          value={field.value}
                          onChangeText={field.onChange}
                          label="Email"
                          error={!!form.formState.errors.email}
                          mode="outlined"
                          keyboardType="email-address"
                          placeholder="email@address.com"
                          autoCapitalize="none"
                        />
                        <AnimatedHeight initialHeight={30} hide={!form.formState.errors.email}>
                          <HelperText
                            style={[Styles.m0, Styles.p0]}
                            type="error"
                            padding="none"
                            visible={!!form.formState.errors.email}
                          >
                            {translate("invalidEmail")}
                          </HelperText>
                        </AnimatedHeight>
                      </>
                    )}
                  />
                  <Controller
                    name="password"
                    rules={{ required: true, minLength: 6 }}
                    control={form.control}
                    render={({ field }) => (
                      <>
                        <PasswordInput
                          {...field}
                          value={field.value}
                          onChangeText={field.onChange}
                          label={translate("password")}
                          mode="outlined"
                          error={!!form.formState.errors.password}
                          placeholder="P@ssW0rd"
                        />
                        <AnimatedHeight hide={!form.formState.errors.password}>
                          <HelperText
                            style={[Styles.m0, Styles.p0]}
                            type="error"
                            padding="none"
                            visible={!!form.formState.errors.password}
                          >
                            {translate("validatePassword")}
                          </HelperText>
                        </AnimatedHeight>
                      </>
                    )}
                  />

                  <Button
                    style={[styles.button, Styles.mtMd]}
                    loading={loading}
                    disabled={loading}
                    mode="contained"
                    onPress={signInWithEmail}
                  >
                    {translate("login")}
                  </Button>
                </View>

                <View
                  style={[
                    Styles.justifyBetween,
                    Styles.rowItemsCenter,
                    Styles.mtMd,
                    styles.formContainer,
                  ]}
                >
                  <Button disabled={loading} onPress={() => navigation.push("RegisterAccount")}>
                    {translate("createAccount")}
                  </Button>
                  <Button disabled={loading} onPress={onForgotPassword}>
                    {translate("forgotPassword")}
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
