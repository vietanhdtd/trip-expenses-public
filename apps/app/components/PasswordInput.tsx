import React, { ComponentProps, FC, useState } from "react"
import { TextInput } from "react-native-paper"

type PasswordInputProps = Omit<ComponentProps<typeof TextInput>, "right" | "secureTextEntry">

export const PasswordInput: FC<PasswordInputProps> = function PasswordInput(props) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)

  return (
    <TextInput
      {...props}
      autoCapitalize="none"
      secureTextEntry={!isPasswordVisible}
      right={
        <TextInput.Icon
          icon={isPasswordVisible ? "eye-off" : "eye"}
          onPress={() => setIsPasswordVisible((visible) => !visible)}
        />
      }
    />
  )
}
