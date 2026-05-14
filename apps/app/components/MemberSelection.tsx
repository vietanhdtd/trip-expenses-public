import { Member } from "@/hooks/members"
import { spacing } from "@/theme"
import { Styles } from "@/theme/styles"
import React from "react"
import { StyleProp, View, ViewStyle } from "react-native"
import { Text, useTheme } from "react-native-paper"
import MemberIcon from "./MemberIcon"

interface MemberSelectionDisplayProps {
  label: string
  selectedMembers: Member[] | undefined
  placeholder?: string
  style?: StyleProp<ViewStyle>
  total?: number
}

export function MemberSelectionDisplay({
  label,
  selectedMembers,
  placeholder = "No members selected",
  style,
  total,
}: MemberSelectionDisplayProps) {
  const theme = useTheme()
  const hasMembers = selectedMembers && selectedMembers.length > 0

  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surfaceVariant,
          borderRadius: spacing.xs,
          padding: spacing.sm,
          gap: spacing.xs,
        },
        style,
      ]}
    >
      <View style={[Styles.rowItemsCenter, Styles.gapXs, Styles.flex1, Styles.justifyBetween]}>
        <Text variant="titleMedium">{label}</Text>
        {total !== undefined && (
          <Text variant="bodySmall" style={Styles.textMedium}>
            {selectedMembers?.length || 0}/{total}
          </Text>
        )}
      </View>
      {hasMembers ? (
        <View style={[Styles.wrap, Styles.row, Styles.gapXs]}>
          {selectedMembers.map((member) => (
            <View
              key={member.id}
              style={[
                Styles.rowItemsCenter,
                Styles.gapXs,
                Styles.p2xs,
                Styles.prXs,
                {
                  backgroundColor: theme.colors.surface,
                  borderTopLeftRadius: spacing.md,
                  borderBottomLeftRadius: spacing.md,
                  borderTopRightRadius: spacing.xs,
                  borderBottomRightRadius: spacing.xs,
                },
              ]}
            >
              <MemberIcon
                dense
                color={member.color || theme.colors.primary}
                name={member.name || "?"}
              />
              <Text variant="bodySmall" style={Styles.textMedium}>
                {member.name}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <View
          style={[
            Styles.rowItemsCenter,
            Styles.gapXs,
            Styles.p2xs,
            Styles.prXs,
            Styles.borderRadiusSm,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <Text variant="bodyMedium" style={{ color: theme.colors.outline }}>
            {placeholder}
          </Text>
        </View>
      )}
    </View>
  )
}
