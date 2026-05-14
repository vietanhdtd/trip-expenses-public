import { Dimensions, Platform } from "react-native"

const { width: deviceWidth, height: deviceHeight } = Dimensions.get("screen")

const isIOS = Platform.OS === "ios"
const isWeb = Platform.OS === "web"

export { deviceWidth, deviceHeight, isIOS, isWeb }
