import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from './screens/HomeScreen';
import VideoPlayerScreen from './screens/VideoPlayerScreen';

export type RootStackParamList = {
  Home: { reentryCount: number };
  VideoPlayer: { reentryCount: number; onReentry: () => void; onQuit: () => void };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [reentryCount, setReentryCount] = useState(0);

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="Home">
          {(props) => (
            <HomeScreen
              {...props}
              reentryCount={reentryCount}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="VideoPlayer">
          {(props) => (
            <VideoPlayerScreen
              {...props}
              reentryCount={reentryCount}
              onReentry={() => setReentryCount((c) => c + 1)}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
