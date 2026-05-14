import currencyJson from "@/master-data/iso-421.json"
import { formatNumber } from "react-native-currency-input"

type RawCurrencyMeta = {
  code?: string
  name?: string
  symbol?: string
  symbolNative?: string
  decimalDigits?: number
  rounding?: number
  namePlural?: string
}

export type CurrencyMeta = {
  code: string
  name: string
  symbol: string
  symbolNative: string
  decimalDigits: number
  rounding: number
  namePlural: string
}

export type CurrencySymbolPosition = "prefix" | "suffix"

const currencyMap = currencyJson as Record<string, RawCurrencyMeta>
const suffixCurrencyCodes = new Set(["VND"])

const needsSymbolSpacing = (symbol: string) => symbol.length > 1

const normalizeCurrencyCode = (currencyCode?: string | null) =>
  currencyCode?.trim().toUpperCase() || ""

const sanitizeDecimalDigits = (value?: number) => {
  if (!Number.isInteger(value) || value === undefined || value < 0 || value > 3) return 2
  return value
}

export const getCurrencyMeta = (currencyCode?: string | null): CurrencyMeta | null => {
  const code = normalizeCurrencyCode(currencyCode)
  if (!code) return null

  const meta = currencyMap[code]
  if (!meta) {
    return {
      code,
      name: code,
      symbol: code,
      symbolNative: code,
      decimalDigits: 2,
      rounding: 0,
      namePlural: code,
    }
  }

  return {
    code,
    name: meta.name?.trim() || code,
    symbol: meta.symbol?.trim() || code,
    symbolNative: meta.symbolNative?.trim() || meta.symbol?.trim() || code,
    decimalDigits: sanitizeDecimalDigits(meta.decimalDigits),
    rounding: meta.rounding ?? 0,
    namePlural: meta.namePlural?.trim() || meta.name?.trim() || code,
  }
}

export const getCurrencyDecimalDigits = (currencyCode?: string | null) =>
  getCurrencyMeta(currencyCode)?.decimalDigits ?? 2

export const getCurrencyDisplayCode = (currencyCode?: string | null) =>
  getCurrencyMeta(currencyCode)?.code ?? normalizeCurrencyCode(currencyCode)

export const getCurrencyLabel = (currencyCode?: string | null) => {
  const meta = getCurrencyMeta(currencyCode)
  if (!meta) return ""
  return `${meta.code} — ${meta.name}`
}

export const getCurrencyDisplaySymbol = (currencyCode?: string | null) => {
  const meta = getCurrencyMeta(currencyCode)
  if (!meta) return ""
  return meta.symbolNative !== meta.code ? meta.symbolNative : meta.symbol
}

export const getCurrencyDescription = getCurrencyDisplaySymbol

export const getCurrencySymbolPosition = (currencyCode?: string | null): CurrencySymbolPosition => {
  const code = getCurrencyDisplayCode(currencyCode)
  return suffixCurrencyCodes.has(code) ? "suffix" : "prefix"
}

export const getCurrencyInputAffix = (currencyCode?: string | null) =>
  getCurrencyDisplaySymbol(currencyCode)

export const getCurrencyInputAffixPosition = getCurrencySymbolPosition

export const getCurrencyPlaceholder = (currencyCode?: string | null) => {
  const decimalDigits = getCurrencyDecimalDigits(currencyCode)
  return decimalDigits > 0 ? `0.${"0".repeat(decimalDigits)}` : "0"
}

export const formatCurrencyValue = (amount: number, currencyCode?: string | null) =>
  formatNumber(amount, {
    delimiter: ",",
    precision: getCurrencyDecimalDigits(currencyCode),
  })

export const formatCurrencyAmount = (amount: number, currencyCode?: string | null) => {
  const symbol = getCurrencyDisplaySymbol(currencyCode)
  const value = formatCurrencyValue(amount, currencyCode)

  if (!symbol) return value

  return getCurrencySymbolPosition(currencyCode) === "prefix"
    ? `${symbol}${needsSymbolSpacing(symbol) ? " " : ""}${value}`
    : `${value} ${symbol}`
}

export const currencyOptions = Object.keys(currencyMap)
  // .sort((a, b) => a.localeCompare(b))
  .map((code) => ({
    label: code,
    value: code,
  }))
