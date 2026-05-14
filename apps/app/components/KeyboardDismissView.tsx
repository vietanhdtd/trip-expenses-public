import React from "react"
import { Keyboard, TouchableWithoutFeedback } from "react-native"

import { isWeb } from "@/utils/device"

interface KeyboardDismissViewProps {
  children: React.ReactElement
}

export function KeyboardDismissView({ children }: KeyboardDismissViewProps) {
  if (isWeb) return children

  return <TouchableWithoutFeedback onPress={Keyboard.dismiss}>{children}</TouchableWithoutFeedback>
}
