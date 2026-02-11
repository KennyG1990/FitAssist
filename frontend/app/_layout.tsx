import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/context/AuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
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
        <Stack.Screen name="subscription" options={{ presentation: 'modal' }} />
        <Stack.Screen name="legal/terms" options={{ presentation: 'modal' }} />
        <Stack.Screen name="progress" />
        <Stack.Screen name="community" />
        <Stack.Screen name="auth/login" options={{ presentation: 'modal' }} />
        <Stack.Screen name="auth/signup" options={{ presentation: 'modal' }} />
      </Stack>
    </AuthProvider>
  );
}
