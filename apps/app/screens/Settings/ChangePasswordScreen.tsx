import { AnimatedHeight, PasswordInput, Screen, useAppAlert } from "@/components"
import { translate } from "@/i18n"
import { AppStackScreenProps } from "@/navigators"
import { authService } from "@/services/backend/auth"
import { Styles } from "@/theme/styles"
import React, { FC, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { Appbar, Button, Card, HelperText } from "react-native-paper"

interface ChangePasswordScreenProps extends AppStackScreenProps<"ChangePassword"> {}

type ChangePasswordForm = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export const ChangePasswordScreen: FC<ChangePasswordScreenProps> = function ChangePasswordScreen({ navigation }) {
  const { alert } = useAppAlert()
  const [loading, setLoading] = useState(false)
  const form = useForm<ChangePasswordForm>({
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setLoading(true)
    const { error, success } = await authService.changePassword(values.currentPassword, values.newPassword)
    if (error) alert(error.message)
    else {
      alert(success?.message || translate("passwordChangedSuccess"))
      navigation.goBack()
    }
    setLoading(false)
  })

  return (
    <Screen
      preset="scroll"
      contentContainerStyle={Styles.pMd}
      header={
        <Appbar.Header elevated>
          <Appbar.BackAction onPress={() => navigation.goBack()} />
          <Appbar.Content title={translate("changePassword")} />
        </Appbar.Header>
      }
    >
      <Card>
        <Card.Content>
          <Controller
            name="currentPassword"
            rules={{ required: true }}
            control={form.control}
            render={({ field }) => (
              <PasswordInput
                {...field}
                value={field.value}
                onChangeText={field.onChange}
                label={translate("currentPassword")}
                mode="outlined"
              />
            )}
          />
          <AnimatedHeight hide={!form.formState.errors.currentPassword}>
            <HelperText type="error" visible={!!form.formState.errors.currentPassword}>
              {translate("currentPassword")}
            </HelperText>
          </AnimatedHeight>

          <Controller
            name="newPassword"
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
          <AnimatedHeight hide={!form.formState.errors.newPassword}>
            <HelperText type="error" visible={!!form.formState.errors.newPassword}>
              {translate("validatePassword")}
            </HelperText>
          </AnimatedHeight>

          <Controller
            name="confirmPassword"
            rules={{
              validate: (value) => value === form.watch("newPassword") || translate("passwordNotMatch"),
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
              {form.formState.errors.confirmPassword.message}
            </HelperText>
          ) : null}

          <Button style={Styles.mtMd} mode="contained" loading={loading} disabled={loading} onPress={onSubmit}>
            {translate("updatePassword")}
          </Button>
        </Card.Content>
      </Card>
    </Screen>
  )
}
