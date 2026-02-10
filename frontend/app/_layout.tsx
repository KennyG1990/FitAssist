import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#121212' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="workout-preview" />
        <Stack.Screen 
          name="active-workout" 
          options={{ 
            gestureEnabled: false,
            animation: 'slide_from_bottom' 
          }} 
        />
        <Stack.Screen 
          name="workout-complete" 
          options={{ 
            gestureEnabled: false,
            animation: 'fade' 
          }} 
        />
        <Stack.Screen name="history" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="progress" />
      </Stack>
    </>
  );
}
