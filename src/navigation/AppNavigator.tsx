// src/navigation/AppNavigator.tsx
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { BottomTabs } from "./BottomTabs";
import { NewGoalScreen } from "../screens/NewGoalScreen";
import { GoalDetailScreen } from "../screens/GoalDetailScreen";

export type RootStackParamList = {
  Tabs: undefined;
  NewGoal: { templateId?: string; showTemplates?: boolean } | undefined;
  GoalDetail: { id: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={BottomTabs} />
        <Stack.Screen name="NewGoal" component={NewGoalScreen} />
        <Stack.Screen name="GoalDetail" component={GoalDetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
