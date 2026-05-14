/**
 * The app navigator (formerly "AppNavigator" and "MainNavigator") is used for the primary
 * navigation flows of your app.
 * Generally speaking, it will contain an auth flow (registration, login, forgot password)
 * and a "main" flow which the user will use once logged in.
 */
import { useAuthState } from "@/hooks/useAuthState"
import { AppAlertProvider } from "@/components"
import { useSettingsState } from "@/hooks/useSettingsState"
import { NavigationContainer, NavigatorScreenParams } from "@react-navigation/native"
import { createNativeStackNavigator, NativeStackScreenProps } from "@react-navigation/native-stack"
import * as Screens from "@/screens"
import { StatusBar } from "expo-status-bar"
import React, { useEffect } from "react"
import { configureFonts, PaperProvider } from "react-native-paper"
import Config from "../config"
import { navigationRef, useBackButtonHandler } from "./navigationUtilities"
import { authService } from "@/services/backend/auth"
import { typography } from "@/theme/typography"
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet"

/**
 * This type allows TypeScript to know what routes are defined in this navigator
 * as well as what properties (if any) they might take when navigating to them.
 *
 * If no params are allowed, pass through `undefined`. Generally speaking, we
 * recommend using your MobX-State-Tree store(s) to keep application state
 * rather than passing state through navigation params.
 *
 * For more information, see this documentation:
 *   https://reactnavigation.org/docs/params/
 *   https://reactnavigation.org/docs/typescript#type-checking-the-navigator
 *   https://reactnavigation.org/docs/typescript/#organizing-types
 */
export type TripsStackParamList = {
  AddTrip: { tripId?: string | number | null } | undefined
  Trips: undefined
}

export type ReportsStackParamList = {
  AddBudget: { tripId?: string | number | null; budgetId?: string | number | null } | undefined
  Reports: { tripId?: string | number | null } | undefined
  Budgets: { tripId?: string | number | null } | undefined
  ReportByMember: { tripId?: string | number | null; memberId?: string | number | null }
}

export type AppStackParamList = {
  Welcome: undefined
  // 🔥 Your screens go here
  Home: undefined
  Setting: undefined
  ChangePassword: undefined
  AddExpense: { tripId?: string | number | null; expenseId?: string | number | null }
  TripsStack: NavigatorScreenParams<TripsStackParamList>
  ReportsStack: NavigatorScreenParams<ReportsStackParamList>
  Expenses: { tripId?: string | number | null }
  CategorySetting: undefined
  CategoryDetail: { categoryId?: string | number | null } | undefined
  SelectAppTheme: undefined
  Members: undefined
  AddMember: { memberId?: string | number | null } | undefined
  Login: { email?: string | null } | undefined
  RegisterAccount: undefined
  ForgotPassword:
    | { email?: string | null; token?: string | null; error?: string | null }
    | undefined
  ResetPassword:
    | { email?: string | null; token?: string | null; error?: string | null }
    | undefined
  VerifyAccount: { email?: string | null; error?: string | null } | undefined
  SentEmail: {
    email: string
    flow: "verify-account" | "reset-password"
  }
  UnverifiedEmail: { email: string }
  NotFound: undefined
  // IGNITE_GENERATOR_ANCHOR_APP_STACK_PARAM_LIST
}

/**
 * This is a list of all the route names that will exit the app if the back button
 * is pressed while in that screen. Only affects Android.
 */
const exitRoutes = Config.exitRoutes

export type AppStackScreenProps<T extends keyof AppStackParamList> = NativeStackScreenProps<
  AppStackParamList,
  T
>

export type TripsStackScreenProps<T extends keyof TripsStackParamList> = NativeStackScreenProps<
  TripsStackParamList,
  T
>

export type ReportsStackScreenProps<T extends keyof ReportsStackParamList> = NativeStackScreenProps<
  ReportsStackParamList,
  T
>

// Documentation: https://reactnavigation.org/docs/stack-navigator/
const Stack = createNativeStackNavigator<AppStackParamList>()
const TripsStack = createNativeStackNavigator<TripsStackParamList>()
const ReportsStack = createNativeStackNavigator<ReportsStackParamList>()

const TripsStackScreens = () => (
  <TripsStack.Navigator initialRouteName="Trips" screenOptions={{ headerShown: false }}>
    <TripsStack.Screen name="Trips" component={Screens.TripsScreen} />
    <TripsStack.Screen name="AddTrip" component={Screens.AddTripScreen} />
  </TripsStack.Navigator>
)

const ReportsStackScreens = () => (
  <ReportsStack.Navigator initialRouteName="Reports" screenOptions={{ headerShown: false }}>
    <ReportsStack.Screen name="Reports" component={Screens.ReportScreen} />
    <ReportsStack.Screen name="AddBudget" component={Screens.AddBudgetScreen} />
    <ReportsStack.Screen name="Budgets" component={Screens.BudgetsScreen} />
    <ReportsStack.Screen
      options={{ presentation: "modal", animation: "slide_from_bottom" }}
      name="ReportByMember"
      component={Screens.ReportByMemberScreen}
    />
  </ReportsStack.Navigator>
)

const AppStack = function AppStack() {
  const { user, setAuthState } = useAuthState()
  const needsEmailVerification = !!user && user.emailVerified === false

  useEffect(() => {
    let mounted = true
    authService.bootstrap().then((nextSession) => {
      if (!mounted) return
      setAuthState(nextSession)
    })

    return () => {
      mounted = false
    }
  }, [setAuthState])

  useEffect(() => {
    const subscription = authService.subscribe((nextSession) => {
      setAuthState(nextSession)
    })

    return () => {
      subscription?.unsubscribe?.()
    }
  }, [setAuthState])

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <>
          <Stack.Screen
            name="Welcome"
            options={{ animationTypeForReplace: "pop" }}
            component={Screens.WelcomeScreen}
          />
          <Stack.Screen
            name="Login"
            options={{
              animation: "fade",
            }}
            component={Screens.LoginScreen}
          />
          <Stack.Screen
            name="RegisterAccount"
            options={{
              animation: "fade",
            }}
            component={Screens.RegisterAccount}
          />
          <Stack.Screen
            name="UnverifiedEmail"
            options={{
              animation: "fade",
            }}
            component={Screens.UnverifiedEmailScreen}
          />
        </>
      ) : needsEmailVerification ? (
        <Stack.Screen
          name="UnverifiedEmail"
          options={{
            animation: "fade",
          }}
          initialParams={{ email: user.email ?? "" }}
          component={Screens.UnverifiedEmailScreen}
        />
      ) : (
        <>
          <Stack.Screen name="Home" component={Screens.HomeScreen} />
          <Stack.Screen
            name="Setting"
            options={{
              presentation: "formSheet",
              headerShown: false,
              sheetAllowedDetents: "fitToContents",
            }}
            component={Screens.SettingScreen}
          />
          <Stack.Screen name="ChangePassword" component={Screens.ChangePasswordScreen} />
          <Stack.Screen name="CategorySetting" component={Screens.CategorySettingScreen} />
          <Stack.Group screenOptions={{ presentation: "modal", animation: "slide_from_bottom" }}>
            <Stack.Screen name="AddExpense" component={Screens.AddExpenseScreen} />
            <Stack.Screen name="TripsStack" component={TripsStackScreens} />
            <Stack.Screen name="ReportsStack" component={ReportsStackScreens} />
            <Stack.Screen name="Expenses" component={Screens.ExpensesScreen} />
            <Stack.Screen name="CategoryDetail" component={Screens.CategoryDetailScreen} />
            <Stack.Screen name="AddMember" component={Screens.AddMemberScreen} />
          </Stack.Group>
          <Stack.Screen name="SelectAppTheme" component={Screens.SelectAppThemeScreen} />
          <Stack.Screen name="Members" component={Screens.MembersScreen} />
        </>
      )}
      <Stack.Screen
        options={{
          animation: "fade",
        }}
        name="ForgotPassword"
        component={Screens.ForgotPassword}
      />
      <Stack.Screen
        options={{
          animation: "fade",
        }}
        name="ResetPassword"
        component={Screens.ResetPasswordScreen}
      />
      <Stack.Screen
        options={{
          animation: "fade",
        }}
        name="VerifyAccount"
        component={Screens.VerifyAccountScreen}
      />
      <Stack.Screen
        options={{
          animation: "fade",
        }}
        name="SentEmail"
        component={Screens.SentEmailScreen}
      />
      <Stack.Screen name="NotFound" component={Screens.NotFoundScreen} />
      {/* IGNITE_GENERATOR_ANCHOR_APP_STACK_SCREENS */}
    </Stack.Navigator>
  )
}

const fontConfig = {
  fontFamily: typography.primary.normal,
}
export interface NavigationProps
  extends Partial<React.ComponentProps<typeof NavigationContainer>> {}

export const AppNavigator = function AppNavigator(props: NavigationProps) {
  const { theme, statusBar } = useSettingsState()

  useBackButtonHandler((routeName) => exitRoutes.includes(routeName))

  return (
    <PaperProvider theme={{ ...theme, fonts: configureFonts({ config: fontConfig }) }}>
      <AppAlertProvider>
        <BottomSheetModalProvider>
          <StatusBar animated style={statusBar as any} />
          <NavigationContainer ref={navigationRef} theme={theme} {...props}>
            <AppStack />
          </NavigationContainer>
        </BottomSheetModalProvider>
      </AppAlertProvider>
    </PaperProvider>
  )
}
