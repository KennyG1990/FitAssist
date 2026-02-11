import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, SafeAreaView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TermsScreen() {
  return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="close" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms & Privacy</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Terms of Service</Text>
          <Text style={styles.text}>
            By using FitAssist, you agree to these terms. FitAssist provides workout recommendations for informational purposes only. Consult a doctor before starting any exercise program.
          </Text>
          <Text style={styles.text}>
            We are not responsible for any injuries sustained while performing exercises suggested by this app. Use your best judgment and listen to your body.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Privacy Policy</Text>
          <Text style={styles.text}>
            We respect your privacy. Your workout data is stored locally on your device unless you choose to create an account for social features.
          </Text>
          <Text style={styles.text}>
            When you create an account, we store your username, email (hashed/secured), and friend connections on our secure servers. We do not sell your personal data to third parties.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. User Content</Text>
          <Text style={styles.text}>
            Users are responsible for their interactions in the Community section. Harassment, hate speech, or inappropriate content will result in account termination.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. Premium Subscriptions</Text>
          <Text style={styles.text}>
            FitAssist Pro is an optional subscription. Payment is charged to your App Store account. Subscriptions auto-renew unless canceled 24 hours before the end of the period.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Last updated: June 2025</Text>
          <Text style={styles.footerText}>Contact: support@fitassist.app</Text>
        </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  backButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4ECDC4',
    marginBottom: 8,
  },
  text: {
    fontSize: 14,
    color: '#CCCCCC',
    lineHeight: 22,
    marginBottom: 12,
  },
  footer: {
    marginTop: 20,
    marginBottom: 40,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
    paddingTop: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginBottom: 4,
  },
});
