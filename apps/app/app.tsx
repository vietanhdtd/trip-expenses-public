/* eslint-disable import/first */
/**
 * Welcome to the main entry point of the app. In this file, we'll
 * be kicking off our app.
 *
 * Most of this file is boilerplate and you shouldn't need to modify
 * it very often. But take some time to look through and understand
 * what is going on here.
 *
 * The app navigation resides in ./app/navigators, so head over there
 * if you're interested in adding screens and navigators.
 */
if (__DEV__) {
  // Load Reactotron configuration in development. We don't want to
  // include this in our production bundle, so we are using `if (__DEV__)`
  // to only execute this in development.
  require("./devtools/ReactotronConfig.ts")
}
import { QueryClientProvider } from "@tanstack/react-query"
// import { useFonts } from "expo-font"
import * as Linking from "expo-linking"
import React, { useEffect, useState } from "react"
import { View, ViewStyle } from "react-native"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { en, registerTranslation } from "react-native-paper-dates"
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context"
import Config from "./config"
import "./i18n"
import { useSettingsState } from "./hooks/useSettingsState"
import { AppNavigator, useNavigationPersistence } from "./navigators"
import { ErrorBoundary } from "./screens/ErrorScreen/ErrorBoundary"
import { queryClient } from "./services/react-query"
import { customFontsToLoad } from "./theme"
import "./utils/ignoreWarnings"
import dayjs from "dayjs"
import relativeTime from "dayjs/plugin/relativeTime"
import utc from "dayjs/plugin/utc"
import { viDate } from "./components/DatePicker"
import { LinkingOptions } from "@react-navigation/native"
import * as storage from "./utils/storage"
import { KeyboardProvider } from "react-native-keyboard-controller"
import { useFonts } from "@expo-google-fonts/space-grotesk"
require("dayjs/locale/en")
require("dayjs/locale/vi")

dayjs.extend(relativeTime)
dayjs.extend(utc)

registerTranslation("en", en)
registerTranslation("vi", viDate)

export const NAVIGATION_PERSISTENCE_KEY = "NAVIGATION_STATE"

// Web linking configuration
const prefix = Linking.createURL("/")
const config = {
  screens: {
    Login: {
      path: "",
    },
    Welcome: "welcome",
    Home: "home",
    Setting: "settings",
    ChangePassword: "settings/change-password",
    CategorySetting: "settings/categories",
    CategoryDetail: "settings/categories/:categoryId?",
    SelectAppTheme: "settings/theme",
    Members: "members",
    AddMember: "members/:memberId?",
    AddExpense: "trips/:tripId/expenses/:expenseId?",
    Expenses: "trips/:tripId/expenses",
    TripsStack: {
      path: "trips",
      screens: {
        Trips: "",
        AddTrip: ":tripId?",
      },
    },
    ReportsStack: {
      path: "trips/:tripId/reports",
      screens: {
        Reports: "",
        AddBudget: "budgets/:budgetId?",
        Budgets: "budgets",
        ReportByMember: "members/:memberId",
      },
    },
    RegisterAccount: "register",
    ForgotPassword: "forgot-password",
    ResetPassword: "reset-password",
    VerifyAccount: "verify-account",
    SentEmail: "sent-email",
    UnverifiedEmail: "unverified-email",
    NotFound: "*",
  },
}

const parseUrl = (url: string) => {
  if (!url.includes("#")) return url

  try {
    const parsed = new URL(url)
    const hash = parsed.hash.replace(/^#/, "")

    if (hash.startsWith("/")) {
      return `${parsed.origin}${hash}`
    }

    parsed.hash = ""
    parsed.search = parsed.search
      ? `${parsed.search}&${hash.replace(/^\?/, "")}`
      : `?${hash.replace(/^\?/, "")}`
    return parsed.toString()
  } catch {
    return url.replace("#", "?")
  }
}

/**
 * This is the root component of our app.
 * @param {AppProps} props - The props for the `App` component.
 * @returns {JSX.Element} The rendered `App` component.
 */
function App() {
  const { locale } = useSettingsState()
  const [initialUrl, setInitialUrl] = useState<string | null>(null)
  const [isInitialUrlReady, setIsInitialUrlReady] = useState(false)
  const {
    initialNavigationState,
    onNavigationStateChange,
    isRestored: isNavigationStateRestored,
  } = useNavigationPersistence(storage, NAVIGATION_PERSISTENCE_KEY)

  useEffect(() => {
    dayjs.locale(locale)
  }, [locale])

  useEffect(() => {
    let mounted = true

    Linking.getInitialURL().then((url) => {
      if (!mounted) return
      setInitialUrl(url ? parseUrl(url) : null)
      setIsInitialUrlReady(true)
    })

    return () => {
      mounted = false
    }
  }, [])
  const [areFontsLoaded] = useFonts(customFontsToLoad)
  // Before we show the app, we have to wait for our state to be ready.
  // In the meantime, don't render anything. This will be the background
  // color set in native by rootView's background color.
  // In iOS: application:didFinishLaunchingWithOptions:
  // In Android: https://stackoverflow.com/a/45838109/204044
  // You can replace with your own loading component if you wish.

  if (!isNavigationStateRestored || !areFontsLoaded || !isInitialUrlReady) return null

  const linking: LinkingOptions<any> = {
    prefixes: [prefix],
    config,
    subscribe: (listener) => {
      const onReceiveURL = ({ url }: Linking.EventType) => {
        listener(parseUrl(url))
      }
      const subscription = Linking.addEventListener("url", onReceiveURL)

      return () => {
        subscription.remove()
      }
    },
    getInitialURL: async () => initialUrl,
  }

  // otherwise, we're ready to render the app
  return (
    <GestureHandlerRootView style={$container}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <ErrorBoundary catchErrors={Config.catchErrors}>
          <React.Suspense fallback={<View />}>
            <QueryClientProvider client={queryClient}>
              <KeyboardProvider>
                <AppNavigator
                  linking={linking}
                  initialState={initialUrl ? undefined : initialNavigationState}
                  onStateChange={onNavigationStateChange}
                />
              </KeyboardProvider>
            </QueryClientProvider>
          </React.Suspense>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

export default App

const $container: ViewStyle = {
  flex: 1,
}
