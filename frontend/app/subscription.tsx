import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, SafeAreaView, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const FEATURES = [
  {
    icon: 'shuffle' as const,
    title: 'Unlimited Blind Workouts',
    desc: 'Generate surprise workouts with infinite variability.',
  },
  {
    icon: 'analytics' as const,
    title: 'Advanced Analytics',
    desc: 'Deep dive into your progress trends and stats.',
  },
  {
    icon: 'medal' as const,
    title: 'Exclusive Badges',
    desc: 'Unlock special achievements and show them off.',
  },
  {
    icon: 'people' as const,
    title: 'Pro Badge on Profile',
    desc: 'Stand out in the community with a gold badge.',
  },
];

export default function SubscriptionScreen() {
  const { user, fetchUser } = useAuth();
  const [loading, setLoading] = useState(false);

  // Mock purchase handler
  const handleSubscribe = async () => {
    setLoading(true);
    try {
      // Get token from storage (using our manual method since we don't have authenticated fetch wrapper yet)
      const token = localStorage.getItem('auth_token'); // Or secure store
      
      // Universal token retrieval (Web & Native)
      let token = null;
      if (Platform.OS === 'web') {
      // Native compatibility for SecureStore
      if (Platform.OS !== 'web') {
        const secureToken = await SecureStore.getItemAsync('auth_token');
        if (!secureToken) {
          Alert.alert('Error', 'Please login first');
          router.push('/auth/login' as any);
          return;
        }
        // Use secureToken for native fetch
        const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/auth/upgrade`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${secureToken}`
          }
        });
        if (response.ok) {
          Alert.alert(
            '🎉 Welcome to Pro!',
            'You are now a Premium member. Enjoy all the exclusive benefits!',
            [
              { 
                text: 'Awesome!', 
                onPress: async () => {
                  await fetchUser();
                  router.back();
                }
              }
            ]
          );
        } else {
          Alert.alert('Error', 'Purchase failed. Please try again.');
        }
        return; // Exit function for native
      }
        const secureToken = await SecureStore.getItemAsync('auth_token');
        if (!secureToken) {
          Alert.alert('Error', 'Please login first');
          router.push('/auth/login' as any);
          return;
        }
        // Use secureToken for native fetch
        const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/auth/upgrade`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${secureToken}`
          }
        });
        if (response.ok) {
          Alert.alert(
            '🎉 Welcome to Pro!',
            'You are now a Premium member. Enjoy all the exclusive benefits!',
            [
              { 
                text: 'Awesome!', 
                onPress: async () => {
                  await fetchUser();
                  router.back();
                }
              }
            ]
          );
        } else {
          Alert.alert('Error', 'Purchase failed. Please try again.');
        }
        return; // Exit function for native
        token = localStorage.getItem('auth_token');
      } else {
        token = await SecureStore.getItemAsync('auth_token');
      }
      // Universal token retrieval (Web & Native)
      let token = null;
      if (Platform.OS === 'web') {
        token = localStorage.getItem('auth_token');
      } else {
        token = await SecureStore.getItemAsync('auth_token');
      }
      // Universal token retrieval (Web & Native)
      let token = null;
      if (Platform.OS === 'web') {
        const secureToken = await SecureStore.getItemAsync('auth_token');
        if (!secureToken) {
          Alert.alert('Error', 'Please login first');
          router.push('/auth/login' as any);
          return;
        }
        // Use secureToken for native fetch
        const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/auth/upgrade`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${secureToken}`
          }
        });
        if (response.ok) {
          Alert.alert(
            '🎉 Welcome to Pro!',
            'You are now a Premium member. Enjoy all the exclusive benefits!',
            [
              { 
                text: 'Awesome!', 
                onPress: async () => {
                  await fetchUser();
                  router.back();
                }
              }
            ]
          );
        } else {
          Alert.alert('Error', 'Purchase failed. Please try again.');
        }
        return; // Exit function for native
        token = localStorage.getItem('auth_token');
      } else {
        token = await SecureStore.getItemAsync('auth_token');
      }
      // Universal token retrieval (Web & Native)
      let token = null;
      if (Platform.OS === 'web') {
        token = localStorage.getItem('auth_token');
      } else {
        token = await SecureStore.getItemAsync('auth_token');
      }
      if (!token) {
      // Native compatibility for SecureStore
      if (Platform.OS !== 'web') {
      // Native compatibility for SecureStore
      if (Platform.OS !== 'web') {
        const secureToken = await SecureStore.getItemAsync('auth_token');
        if (!secureToken) {
          Alert.alert('Error', 'Please login first');
          router.push('/auth/login' as any);
          return;
        }
        // Use secureToken for native fetch
        const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/auth/upgrade`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${secureToken}`
          }
        });
        if (response.ok) {
          Alert.alert(
            '🎉 Welcome to Pro!',
            'You are now a Premium member. Enjoy all the exclusive benefits!',
            [
              { 
                text: 'Awesome!', 
                onPress: async () => {
                  await fetchUser();
                  router.back();
                }
              }
            ]
          );
        } else {
          Alert.alert('Error', 'Purchase failed. Please try again.');
        }
        return; // Exit function for native
      }
      // Native compatibility for SecureStore
      if (Platform.OS !== 'web') {
        const secureToken = await SecureStore.getItemAsync('auth_token');
        if (!secureToken) {
          Alert.alert('Error', 'Please login first');
          router.push('/auth/login' as any);
          return;
        }
        // Use secureToken for native fetch
        const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/auth/upgrade`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${secureToken}`
          }
        });
        if (response.ok) {
          Alert.alert(
            '🎉 Welcome to Pro!',
            'You are now a Premium member. Enjoy all the exclusive benefits!',
            [
              { 
                text: 'Awesome!', 
                onPress: async () => {
                  await fetchUser();
                  router.back();
                }
              }
            ]
          );
        } else {
          Alert.alert('Error', 'Purchase failed. Please try again.');
        }
        return; // Exit function for native
      }
        const secureToken = await SecureStore.getItemAsync('auth_token');
        if (!secureToken) {
          Alert.alert('Error', 'Please login first');
          router.push('/auth/login' as any);
          return;
        }
  const insets = useSafeAreaInsets();
        // Use secureToken for native fetch
        const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/auth/upgrade`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${secureToken}`
          }
        });
        if (response.ok) {
          Alert.alert(
            '🎉 Welcome to Pro!',
            'You are now a Premium member. Enjoy all the exclusive benefits!',
            [
              { 
                text: 'Awesome!', 
                onPress: async () => {
                  await fetchUser();
                  router.back();
                }
              }
            ]
          );
        } else {
          Alert.alert('Error', 'Purchase failed. Please try again.');
        }
        return; // Exit function for native
      }

        Alert.alert('Error', 'Please login first');
        router.push('/auth/login' as any);
        return;
      }

      // Call our mock upgrade endpoint
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/auth/upgrade`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        Alert.alert(
          '🎉 Welcome to Pro!',
          'You are now a Premium member. Enjoy all the exclusive benefits!',
          [
            { 
              text: 'Awesome!', 
              onPress: async () => {
                await fetchUser(); // Refresh user state
                router.back();
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', 'Purchase failed. Please try again.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="close" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroSection}>
          <LinearGradient
            colors={['#4ECDC4', '#2E86AB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroGradient}
          >
            <Ionicons name="star" size={60} color="#FFFFFF" />
            <Text style={styles.heroTitle}>FitAssist PRO</Text>
            <Text style={styles.heroSubtitle}>Unlock your full potential</Text>
          </LinearGradient>
        </View>

        <View style={styles.featuresList}>
          {FEATURES.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <Ionicons name={feature.icon} size={24} color="#4ECDC4" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDesc}>{feature.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.pricingContainer}>
          <View style={styles.priceCard}>
            <Text style={styles.period}>Monthly</Text>
            <Text style={styles.price}>$4.99<Text style={styles.priceUnit}>/mo</Text></Text>
            <Text style={styles.trialText}>7-day free trial</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.subscribeButton}
          onPress={handleSubscribe}
          disabled={loading}
        >
          <Text style={styles.subscribeButtonText}>
            {loading ? 'Processing...' : 'Subscribe Now'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/legal/terms' as any)}>
          <Text style={styles.termsLink}>Terms of Service & Privacy Policy</Text>
        </TouchableOpacity>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    padding: 16,
  },
  backButton: {
    alignSelf: 'flex-end',
    padding: 8,
  },
  content: {
    flex: 1,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  heroGradient: {
    width: '100%',
    paddingVertical: 40,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 16,
    letterSpacing: 1,
  },
  heroSubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 8,
  },
  featuresList: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(78, 205, 196, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 14,
    color: '#95A5A6',
    lineHeight: 20,
  },
  pricingContainer: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  priceCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#4ECDC4',
  },
  period: {
    fontSize: 16,
    color: '#CCCCCC',
    marginBottom: 8,
  },
  price: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  priceUnit: {
    fontSize: 16,
    color: '#95A5A6',
    fontWeight: 'normal',
  },
  trialText: {
    color: '#4ECDC4',
    marginTop: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  subscribeButton: {
    backgroundColor: '#4ECDC4',
    marginHorizontal: 24,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  subscribeButtonText: {
    color: '#121212',
    fontSize: 18,
    fontWeight: 'bold',
  },
  termsLink: {
    textAlign: 'center',
    color: '#666',
    fontSize: 12,
    marginBottom: 20,
  },
  bottomSpacer: {
    height: 40,
  },
});
