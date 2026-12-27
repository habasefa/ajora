import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import React, { forwardRef } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import type { UserMessage } from "../../../ag-ui";
import { AjoraIcon } from "../../lib/icons";
import {
  AjoraChatDefaultLabels,
  useAjoraChatConfiguration,
} from "../../providers/AjoraChatConfigurationProvider";
import { useAjoraTheme } from "../../providers/AjoraThemeProvider";

interface UserMessageActionSheetProps {
  message?: UserMessage;
  /** Each action closes the sheet. Those without a handler are not shown. */
  onRegenerate?: (message: UserMessage) => void;
  onCopy?: (message: UserMessage) => void;
  onEdit?: (message: UserMessage) => void;
  onClose: () => void;
}

const SNAP_POINTS = ["35%"];

const renderBackdrop = (props: BottomSheetBackdropProps) => (
  <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />
);

/** What can be done with a message of the user, after a long press. */
const UserMessageActionSheet = forwardRef<
  BottomSheetModal,
  UserMessageActionSheetProps
>(function UserMessageActionSheet(
  { message, onRegenerate, onCopy, onEdit, onClose },
  ref,
) {
  const { colors } = useAjoraTheme();
  const labels = useAjoraChatConfiguration()?.labels ?? AjoraChatDefaultLabels;

  const option = (
    icon: React.ComponentProps<typeof AjoraIcon>["name"],
    label: string,
    action: ((message: UserMessage) => void) | undefined,
  ) =>
    action ? (
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.option,
          pressed && { backgroundColor: colors.itemSelected },
        ]}
        onPress={() => {
          onClose();
          if (message) action(message);
        }}
      >
        <AjoraIcon name={icon} size={20} color={colors.text} />
        <Text style={[styles.optionText, { color: colors.text }]}>{label}</Text>
      </Pressable>
    ) : null;

  return (
    <BottomSheetModal
      // Otherwise screen readers see one element instead of the content.
      accessible={false}
      ref={ref}
      index={0}
      snapPoints={SNAP_POINTS}
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      backgroundStyle={{ backgroundColor: colors.surface }}
    >
      <BottomSheetView style={styles.content}>
        {option(
          "copy-outline",
          labels.userMessageToolbarCopyMessageLabel,
          onCopy,
        )}
        {option(
          "pencil-outline",
          labels.userMessageToolbarEditMessageLabel,
          onEdit,
        )}
        {option("refresh", labels.userMessageRegenerateLabel, onRegenerate)}
        {option("close", labels.cancelLabel, () => {})}
      </BottomSheetView>
    </BottomSheetModal>
  );
});

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 12,
  },
  optionText: {
    fontSize: 16,
    fontWeight: "500",
  },
});

export default UserMessageActionSheet;
