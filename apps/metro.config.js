import { getDefaultConfig } from "expo/metro-config"

const config = getDefaultConfig(__dirname)

config.transformer.assetPlugins = [
  ...(config.transformer.assetPlugins ?? []),
  require.resolve("./metro.asset-plugin"),
]

module.exports = config
