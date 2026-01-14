// src/screens/home.styles.ts
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  content: {
    paddingTop: 22,
    paddingHorizontal: 18,
    paddingBottom: 0,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  fabSmall: { width: 56, height: 56, borderRadius: 28 },

  statsRow: { flexDirection: "row", gap: 12, marginBottom: 18 },

  statCard: {
    flex: 1,
    minHeight: 140,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    justifyContent: "center",
  },

  focusCard: {
    marginTop: 14,
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
  },

  cardTopRow: { flexDirection: "row", alignItems: "flex-start" },

  badgeWrap: { justifyContent: "flex-start", paddingTop: 6 },

  badge: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },

  amountRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },

  baselineRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },

  progressTrack: {
    marginTop: 12,
    height: 12,
    borderRadius: 999,
    overflow: "hidden",
  },

  progressFill: { height: 12, borderRadius: 999 },

  image: { height: 150, width: "100%", borderRadius: 16, overflow: "hidden" },

  imageOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 14,
  },

  otherWrap: { marginTop: 18, marginBottom: 12 },

  otherHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },

  otherList: { gap: 12, paddingBottom: 12 },

  otherItem: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginHorizontal: 18,
  },

  otherProgressTrack: {
    height: 10,
    borderRadius: 999,
    overflow: "hidden",
  },

  otherProgressFill: { height: 10, borderRadius: 999 },

  otherPct: { marginTop: 8, alignSelf: "flex-end" },

  buttonWrap: { width: 150 },
  imageTopMargin: { marginTop: 14 },
  focusTitle: { fontSize: 26, marginTop: 6 },
  otherTitle: { fontSize: 22, marginTop: 18 },
  goalTitle: { fontSize: 20 },
  screenTitle: { fontSize: 34 },

  // Filtre UI Styles
  filterContainer: {
    marginTop: 16,
    gap: 12,
  },

  filterRow: {
    flexDirection: "row",
    gap: 12,
  },

  filterButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },

  filterLabel: {
    marginBottom: 2,
  },

  filterValue: {
    fontSize: 13,
  },

  // Dropdown Modal Styles
  dropdownOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
  },

  dropdownContainer: {
    position: "absolute",
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },

  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },

  dropdownItemIcon: {
    marginRight: 12,
  },

  // Empty State Styles
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },

  emptyIcon: {
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 18,
    marginBottom: 8,
  },

  emptyText: {
    marginBottom: 24,
    textAlign: "center",
  },

  // Focus Card Empty State
  focusEmptyContainer: {
    marginTop: 16,
    paddingVertical: 24,
    alignItems: "center",
    justifyContent: "center",
  },

  focusEmptyIcon: {
    marginBottom: 12,
  },

  focusEmptyText: {
    textAlign: "center",
    marginBottom: 16,
  },
});
