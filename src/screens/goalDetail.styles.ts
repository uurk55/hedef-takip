// src/screens/goalDetail.styles.ts
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  screen: { flex: 1 },

  topBar: {
    height: 56,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },

  content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 18 },

  headerCenter: { alignItems: "center", marginTop: 8 },

  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
  },

  progressCard: {
    marginTop: 22,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
  },

  ringWrap: {
    height: 240,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  ringInner: { alignItems: "center" },

  miniRow: { flexDirection: "row", gap: 12, marginTop: 14 },

  miniCard: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  stepsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 28,
    marginBottom: 16,
  },

  stepList: { marginTop: 14, gap: 12 },

  stepItem: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  stepLeft: { flexDirection: "row", alignItems: "center", gap: 14, flex: 1 },

  checkCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },

  badge: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginLeft: 10,
  },

  addStep: {
    height: 64,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },

  bottomBar: {
    position: "absolute",
    left: 18,
    right: 18,
    bottom: 18,
  },
    modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  modalBackdropPress: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  modalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  modalInput: {
    marginTop: 12,
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  modalActions: {
    marginTop: 14,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
  },
  modalBtnGhost: {
    height: 44,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  modalBtnPrimary: {
    height: 44,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },

});
