import React, { PropsWithChildren, createContext, useCallback, useContext, useMemo, useState } from "react"
import type { AlertButton, AlertOptions } from "react-native"
import { Button, Dialog, Portal, Text, useTheme } from "react-native-paper"

type AppAlertContextValue = {
  alert: (
    title: string,
    message?: string | AlertButton[],
    buttons?: AlertButton[],
    options?: AlertOptions,
  ) => void
}

type DialogState = {
  visible: boolean
  title?: string
  message?: string
  buttons: AlertButton[]
  cancelable: boolean
}

const defaultButtons: AlertButton[] = [{ text: "OK" }]

const defaultState: DialogState = {
  visible: false,
  buttons: defaultButtons,
  cancelable: true,
}

const AppAlertContext = createContext<AppAlertContextValue | null>(null)

export function AppAlertProvider({ children }: PropsWithChildren) {
  const theme = useTheme()
  const [dialog, setDialog] = useState<DialogState>(defaultState)

  const hideDialog = useCallback(() => {
    setDialog((current) => ({ ...current, visible: false }))
  }, [])

  const alert = useCallback<AppAlertContextValue["alert"]>((title, message, buttons, options) => {
    const hasMessage = typeof message === "string"
    const resolvedButtons = Array.isArray(message) ? message : buttons

    setDialog({
      visible: true,
      title: hasMessage ? title : undefined,
      message: hasMessage ? message : title,
      buttons: resolvedButtons?.length ? resolvedButtons : defaultButtons,
      cancelable: options?.cancelable ?? true,
    })
  }, [])

  const onDismiss = useCallback(() => {
    if (!dialog.cancelable) return
    hideDialog()
  }, [dialog.cancelable, hideDialog])

  const contextValue = useMemo(
    () => ({
      alert,
    }),
    [alert],
  )

  return (
    <AppAlertContext.Provider value={contextValue}>
      {children}
      <Portal>
        <Dialog dismissable={dialog.cancelable} onDismiss={onDismiss} visible={dialog.visible}>
          {dialog.title ? <Dialog.Title>{dialog.title}</Dialog.Title> : null}
          {dialog.message ? (
            <Dialog.Content>
              <Text variant="bodyMedium">{dialog.message}</Text>
            </Dialog.Content>
          ) : null}
          <Dialog.Actions>
            {dialog.buttons.map((button, index) => (
              <Button
                key={`${button.text ?? "button"}-${index}`}
                onPress={() => {
                  hideDialog()
                  button.onPress?.()
                }}
                textColor={button.style === "destructive" ? theme.colors.error : undefined}
              >
                {button.text ?? "OK"}
              </Button>
            ))}
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </AppAlertContext.Provider>
  )
}

export function useAppAlert() {
  const context = useContext(AppAlertContext)

  if (!context) {
    throw new Error("useAppAlert must be used within an AppAlertProvider")
  }

  return context
}
