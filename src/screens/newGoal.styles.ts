// src/screens/newGoal.styles.ts
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  screen: { flex: 1 },

  topBar: {
    minHeight: 56,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 28,
  },

  input: {
    marginTop: 10,
    minHeight: 56,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
  },

  textarea: {
    marginTop: 10,
    minHeight: 120,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    textAlignVertical: "top",
  },

  segmentRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
  },

  segChip: {
    flex: 1,
    minHeight: 54,
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 8,
  },

  card: {
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },

  row: {
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },

  cta: {
    marginTop: 24,
    minHeight: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 12,
    paddingVertical: 16,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },

  modalCard: {
    borderRadius: 20,
    padding: 20,
  },

  dateOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
  },

  modalBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
});
