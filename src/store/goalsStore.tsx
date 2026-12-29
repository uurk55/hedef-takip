import { telemetryAvailable, telemetryConsentEpoch, trackTelemetry } from "../utils/telemetry";
import { compareCommittedGoals } from "../utils/telemetryCore";
// src/store/goalsStore.tsx
import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  useEffect,
  useCallback,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { updateWidgetData, formatWidgetData } from "../utils/widgetData";
import { sendLevelUpNotification } from "../utils/notifications";

/* ================= TYPES ================= */

export const GOAL_CATEGORIES = ["Sağlık", "Kariyer", "Kişisel", "Finans"] as const;
export type GoalCategory = (typeof GOAL_CATEGORIES)[number];

export type Step = {
  id: string;
  title: string;
  done: boolean;
};

export type Goal = {
  id: string;
  title: string;
  description?: string;
  category: GoalCategory;
  progressPct: number;
  status: "active" | "paused" | "done";
  steps: Step[];
  dueDate?: string; // ISO 8601 format: "2024-12-31"
  createdAt: string; // ISO 8601 format
  lastUpdatedAt: string; // ISO 8601 format
  completedAt?: string; // ISO 8601 format - tamamlandığı tarih
  streak: number; // Günlük seri sayısı
};

// XP ve Seviye Sistemi
export type UserProgress = {
  totalXP: number;
  level: number;
  lastLoginDate: string;
  dailyLoginClaimed: boolean;
};

export type XPEvent = {
  type: "goal_complete" | "step_complete" | "daily_login";
  amount: number;
  timestamp: number;
};

// Seviye unvanları
export const LEVEL_TITLES: { minLevel: number; title: string; icon: string }[] = [
  { minLevel: 0, title: "Çaylak", icon: "leaf" },
  { minLevel: 5, title: "Disiplin Ustası", icon: "medal" },
  { minLevel: 10, title: "Hedef Canavarı", icon: "flame" },
  { minLevel: 20, title: "Efsane", icon: "trophy" },
];

type GoalsState = {
  goals: Goal[];

  addGoal: (g: Omit<Goal, "id">) => string;

  getGoalById: (id: string) => Goal | undefined;
  toggleStep: (goalId: string, stepId: string) => void;
  addStep: (goalId: string, title: string) => void;
  removeStep: (goalId: string, stepId: string) => void;

  reorderSteps: (goalId: string, fromIndex: number, toIndex: number) => void;

  stats: {
    completed: number;
    active: number;
    paused: number;
  };

  focusGoalId: string | null;
  setFocusGoalId: (id: string | null) => void;
  focusGoal: Goal | null;

  toggleFocusGoal: (id: string) => void;
  deleteGoal: (id: string) => void;
  updateGoalTitle: (id: string, title: string) => void;
  updateGoalDescription: (id: string, description: string) => void;
  clearAllGoals: () => void;

  // Seri Kurtarma (Reklam ödülü)
  rescueStreak: (goalId: string) => void;
  hasIncompleteGoalToday: () => boolean;

  // XP ve Seviye
  userProgress: UserProgress;
  addXP: (amount: number, type: XPEvent["type"]) => void;
  lastXPEvent: XPEvent | null;
  clearLastXPEvent: () => void;
  getLevelTitle: () => string;
  getLevelIcon: () => string;
  getXPForNextLevel: () => number;
  getCurrentLevelXP: () => number;
};

/* ================= CONTEXT ================= */

const GoalsContext = createContext<GoalsState | null>(null);

const STORAGE_GOALS_KEY = "@goals_v1";
const STORAGE_FOCUS_KEY = "@focus_goal_id_v1";
const STORAGE_PROGRESS_KEY = "@user_progress_v1";

/* ================= HELPERS ================= */

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

// Seviye hesaplama: Her seviye için gereken XP = Seviye * 500
function calculateLevel(totalXP: number): number {
  let level = 0;
  let xpNeeded = 500;
  let remainingXP = totalXP;
  
  while (remainingXP >= xpNeeded) {
    remainingXP -= xpNeeded;
    level++;
    xpNeeded = (level + 1) * 500;
  }
  
  return level;
}

// Bir sonraki seviye için gereken toplam XP
function getXPForLevel(level: number): number {
  let total = 0;
  for (let i = 1; i <= level; i++) {
    total += i * 500;
  }
  return total;
}

function calcProgressPct(steps: Step[]) {
  if (!steps.length) return 0;
  const done = steps.filter((s) => s.done).length;
  return Math.round((done / steps.length) * 100);
}

function deriveStatus(pct: number): Goal["status"] {
  if (pct === 100) return "done";
  if (pct === 0) return "paused";
  return "active";
}

async function saveGoals(goals: Goal[]) {
  await AsyncStorage.setItem(STORAGE_GOALS_KEY, JSON.stringify(goals));
}

async function loadGoals(): Promise<Goal[] | null> {
  const raw = await AsyncStorage.getItem(STORAGE_GOALS_KEY);
  return raw ? (JSON.parse(raw) as Goal[]) : null;
}

async function saveFocusGoalId(id: string | null) {
  if (!id) {
    await AsyncStorage.removeItem(STORAGE_FOCUS_KEY);
    return;
  }
  await AsyncStorage.setItem(STORAGE_FOCUS_KEY, id);
}

async function loadFocusGoalId(): Promise<string | null> {
  const raw = await AsyncStorage.getItem(STORAGE_FOCUS_KEY);
  return raw ?? null;
}

/* ================= PROVIDER ================= */

const defaultUserProgress: UserProgress = {
  totalXP: 0,
  level: 0,
  lastLoginDate: "",
  dailyLoginClaimed: false,
};

export function GoalsProvider({ children }: { children: React.ReactNode }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const savedSnapshot = React.useRef<Goal[]|null>(null);
  const saveQueue = React.useRef(Promise.resolve());

  const [focusGoalId, _setFocusGoalId] = useState<string | null>(null);
  const [focusHydrated, setFocusHydrated] = useState(false);

  // XP ve Seviye State
  const [userProgress, setUserProgress] = useState<UserProgress>(defaultUserProgress);
  const [lastXPEvent, setLastXPEvent] = useState<XPEvent | null>(null);
  const [progressHydrated, setProgressHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const storedGoals = await loadGoals();
        if (storedGoals && Array.isArray(storedGoals)) setGoals(storedGoals);

        const storedFocus = await loadFocusGoalId();
        if (storedFocus) _setFocusGoalId(storedFocus);

        // User Progress yükle
        const storedProgress = await AsyncStorage.getItem(STORAGE_PROGRESS_KEY);
        if (storedProgress) {
          const parsed = JSON.parse(storedProgress);
          setUserProgress(parsed);
          
          // Günlük giriş kontrolü
          const today = new Date().toISOString().split("T")[0];
          if (parsed.lastLoginDate !== today) {
            // Yeni gün, günlük giriş XP'si ver
            const previousLevel = parsed.level;
            const newTotalXP = parsed.totalXP + 20;
            const newLevel = calculateLevel(newTotalXP);
            const newProgress = {
              ...parsed,
              totalXP: newTotalXP,
              level: newLevel,
              lastLoginDate: today,
              dailyLoginClaimed: true,
            };
            setUserProgress(newProgress);
            await AsyncStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(newProgress));
            setLastXPEvent({ type: "daily_login", amount: 20, timestamp: Date.now() });
            if (newLevel > previousLevel) {
              let title = LEVEL_TITLES[0].title;
              for (let i = LEVEL_TITLES.length - 1; i >= 0; i--) {
                if (newLevel >= LEVEL_TITLES[i].minLevel) {
                  title = LEVEL_TITLES[i].title;
                  break;
                }
              }
              sendLevelUpNotification(newLevel, title);
            }
          }
        } else {
          // İlk kez açılıyor, günlük giriş XP'si ver
          const today = new Date().toISOString().split("T")[0];
          const newProgress = {
            totalXP: 20,
            level: 0,
            lastLoginDate: today,
            dailyLoginClaimed: true,
          };
          setUserProgress(newProgress);
          await AsyncStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(newProgress));
          setLastXPEvent({ type: "daily_login", amount: 20, timestamp: Date.now() });
        }
      } catch {
      } finally {
        setHydrated(true);
        setFocusHydrated(true);
        setProgressHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!telemetryAvailable) { void saveGoals(goals); return; }
    const permit = telemetryConsentEpoch();
    // The existing local data is preserved. Only successful new saves count.
    const persist = async () => {
      await saveGoals(goals);
      const previous = savedSnapshot.current;
      savedSnapshot.current = goals;
      if (!previous || permit===null || permit!==telemetryConsentEpoch()) return;
      const signals = compareCommittedGoals(previous, goals);
      if (signals.added) void trackTelemetry('goal_saved');
      if (signals.steps) void trackTelemetry('step_completed');
      if (signals.completed) void trackTelemetry('goal_completed');
    };
    saveQueue.current = saveQueue.current.then(persist,persist).catch(()=>{});
  }, [goals, hydrated]);

  useEffect(() => {
    if (!focusHydrated) return;
    saveFocusGoalId(focusGoalId);
  }, [focusGoalId, focusHydrated]);

  // User Progress kaydet
  useEffect(() => {
    if (!progressHydrated) return;
    AsyncStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(userProgress));
  }, [userProgress, progressHydrated]);

  const setFocusGoalId = useCallback((id: string | null) => {
    _setFocusGoalId(id);
  }, []);

  const toggleFocusGoal = useCallback((id: string) => {
    _setFocusGoalId((prev) => (prev === id ? null : id));
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    if (focusGoalId === id) _setFocusGoalId(null);
  }, [focusGoalId]);

  const updateGoalTitle = useCallback((id: string, title: string) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, title } : g))
    );
  }, []);

  const updateGoalDescription = useCallback((id: string, description: string) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, description } : g))
    );
  }, []);

  const clearAllGoals = useCallback(() => {
    setGoals([]);
    _setFocusGoalId(null);
  }, []);

  // Seri kurtarma - bugün tamamlanmamış hedefin serisini koru
  const rescueStreak = useCallback((goalId: string) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const today = new Date().toISOString().split('T')[0];
        return {
          ...g,
          lastUpdatedAt: today,
          streak: (g.streak || 0) + 1,
        };
      })
    );
  }, []);

  // Bugün tamamlanmamış hedef var mı kontrol et
  const hasIncompleteGoalToday = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    return goals.some((g) => {
      // Aktif hedef ve bugün güncellenmemiş
      return g.status === "active" && g.lastUpdatedAt !== today;
    });
  }, [goals]);

  // ✅ DÜZELTME: yeni hedef eklenince focus değişmesin
  const addGoal = useCallback((g: Omit<Goal, "id">) => {
    const id = uid();

    const pct = g.progressPct ?? 0;
    const status = g.status ?? deriveStatus(pct);
    const createdAt = g.createdAt || new Date().toISOString().split('T')[0];

    setGoals((prev) => [{ ...g, id, progressPct: pct, status, createdAt }, ...prev]);

    // ❌ kaldırıldı: _setFocusGoalId(id);

    return id;
  }, []);

  const getGoalById = useCallback(
    (id: string) => goals.find((g) => g.id === id),
    [goals]
  );

  // XP ekleme fonksiyonu
  const addXP = useCallback(
    (amount: number, type: XPEvent["type"]) => {
      let previousLevel = userProgress.level;
      let newLevelValue = userProgress.level;
      setUserProgress((prev) => {
        const newTotalXP = prev.totalXP + amount;
        const newLevel = calculateLevel(newTotalXP);
        previousLevel = prev.level;
        newLevelValue = newLevel;
        return {
          ...prev,
          totalXP: newTotalXP,
          level: newLevel,
        };
      });
      setLastXPEvent({ type, amount, timestamp: Date.now() });
      if (newLevelValue > previousLevel) {
        let title = LEVEL_TITLES[0].title;
        for (let i = LEVEL_TITLES.length - 1; i >= 0; i--) {
          if (newLevelValue >= LEVEL_TITLES[i].minLevel) {
            title = LEVEL_TITLES[i].title;
            break;
          }
        }
        sendLevelUpNotification(newLevelValue, title);
      }
    },
    [userProgress.level]
  );

  const clearLastXPEvent = useCallback(() => {
    setLastXPEvent(null);
  }, []);

  const getLevelTitle = useCallback(() => {
    const level = userProgress.level;
    for (let i = LEVEL_TITLES.length - 1; i >= 0; i--) {
      if (level >= LEVEL_TITLES[i].minLevel) {
        return LEVEL_TITLES[i].title;
      }
    }
    return LEVEL_TITLES[0].title;
  }, [userProgress.level]);

  const getLevelIcon = useCallback(() => {
    const level = userProgress.level;
    for (let i = LEVEL_TITLES.length - 1; i >= 0; i--) {
      if (level >= LEVEL_TITLES[i].minLevel) {
        return LEVEL_TITLES[i].icon;
      }
    }
    return LEVEL_TITLES[0].icon;
  }, [userProgress.level]);

  const getXPForNextLevel = useCallback(() => {
    return (userProgress.level + 1) * 500;
  }, [userProgress.level]);

  const getCurrentLevelXP = useCallback(() => {
    const xpForCurrentLevel = getXPForLevel(userProgress.level);
    return userProgress.totalXP - xpForCurrentLevel;
  }, [userProgress.totalXP, userProgress.level]);

  const toggleStep = useCallback((goalId: string, stepId: string) => {
    let stepWasCompleted = false;
    let goalWasCompleted = false;

    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;

        const oldStep = g.steps.find(s => s.id === stepId);
        const wasStepDone = oldStep?.done || false;

        const steps = g.steps.map((s) =>
          s.id === stepId ? { ...s, done: !s.done } : s
        );

        // Adım tamamlandıysa XP ver
        if (!wasStepDone && steps.find(s => s.id === stepId)?.done) {
          stepWasCompleted = true;
        }

        const pct = calcProgressPct(steps);
        const today = new Date().toISOString().split('T')[0];
        const lastUpdate = g.lastUpdatedAt?.split('T')[0];
        
        // Seri mantığı: eğer bugün ilk kez güncellendiyse +1, değilse 0
        let newStreak = g.streak || 0;
        if (today !== lastUpdate) {
          newStreak = steps.some(s => s.done) ? (newStreak || 0) + 1 : 0;
        }

        const newStatus = deriveStatus(pct);
        const completedAt = newStatus === "done" && g.status !== "done" ? today : g.completedAt;

        // Hedef tamamlandıysa XP ver
        if (newStatus === "done" && g.status !== "done") {
          goalWasCompleted = true;
        }

        return { 
          ...g, 
          steps, 
          progressPct: pct, 
          status: newStatus,
          lastUpdatedAt: today,
          completedAt,
          streak: newStreak,
        };
      })
    );

    // XP ekle (state güncellemesinden sonra)
    setTimeout(() => {
      if (goalWasCompleted) {
        addXP(100, "goal_complete");
      } else if (stepWasCompleted) {
        addXP(10, "step_complete");
      }
    }, 100);
  }, [addXP]);

  const addStep = useCallback((goalId: string, title: string) => {
    const t = title.trim();
    if (!t) return;

    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;

        const steps = [{ id: uid(), title: t, done: false }, ...g.steps];
        const pct = calcProgressPct(steps);
        return { ...g, steps, progressPct: pct, status: deriveStatus(pct) };
      })
    );
  }, []);

  const removeStep = useCallback((goalId: string, stepId: string) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;

        const steps = g.steps.filter((s) => s.id !== stepId);
        const pct = calcProgressPct(steps);
        return { ...g, steps, progressPct: pct, status: deriveStatus(pct) };
      })
    );
  }, []);

  const reorderSteps = useCallback((goalId: string, fromIndex: number, toIndex: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const steps = [...g.steps];
        const [removed] = steps.splice(fromIndex, 1);
        steps.splice(toIndex, 0, removed);
        return { ...g, steps };
      })
    );
  }, []);

  const stats = useMemo(() => {
    return {
      completed: goals.filter((g) => g.status === "done").length,
      active: goals.filter((g) => g.status === "active").length,
      paused: goals.filter((g) => g.status === "paused").length,
    };
  }, [goals]);

  const focusGoal = useMemo(() => {
    if (!goals.length) return null;
    if (!focusGoalId) return null;
    return goals.find((g) => g.id === focusGoalId) ?? null;
  }, [goals, focusGoalId]);

  // Widget verisini güncelle (focusGoal değiştiğinde)
  useEffect(() => {
    if (focusGoal) {
      updateWidgetData(formatWidgetData(focusGoal));
    } else {
      updateWidgetData(null);
    }
  }, [focusGoal]);

  const value = useMemo(
    () => ({
      goals,
      addGoal,
      getGoalById,
      toggleStep,
      addStep,
      removeStep,
      reorderSteps,
      stats,

      focusGoalId,
      setFocusGoalId,
      focusGoal,
      toggleFocusGoal,
      deleteGoal,
      updateGoalTitle,
      updateGoalDescription,
      clearAllGoals,

      // Seri Kurtarma
      rescueStreak,
      hasIncompleteGoalToday,

      // XP ve Seviye
      userProgress,
      addXP,
      lastXPEvent,
      clearLastXPEvent,
      getLevelTitle,
      getLevelIcon,
      getXPForNextLevel,
      getCurrentLevelXP,
    }),
    [
      goals,
      addGoal,
      getGoalById,
      toggleStep,
      addStep,
      removeStep,
      reorderSteps,
      stats,
      focusGoalId,
      setFocusGoalId,
      focusGoal,
      toggleFocusGoal,
      deleteGoal,
      updateGoalTitle,
      updateGoalDescription,
      clearAllGoals,
      rescueStreak,
      hasIncompleteGoalToday,
      userProgress,
      addXP,
      lastXPEvent,
      clearLastXPEvent,
      getLevelTitle,
      getLevelIcon,
      getXPForNextLevel,
      getCurrentLevelXP,
    ]
  );

  return <GoalsContext.Provider value={value}>{children}</GoalsContext.Provider>;
}

/* ================= HOOKS ================= */

export function useGoals() {
  const ctx = useContext(GoalsContext);
  if (!ctx) throw new Error("useGoals must be used within GoalsProvider");
  return ctx;
}

export function useGoalById(id: string) {
  const { goals } = useGoals();
  return useMemo(() => goals.find((g) => g.id === id), [goals, id]);
}

