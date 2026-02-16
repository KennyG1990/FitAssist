import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Switch,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTutorialStore } from '../store/tutorialStore';
import { router } from 'expo-router';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  measurementSystem: 'metric' | 'imperial';
  setMeasurementSystem: (system: 'metric' | 'imperial') => void;
}

export default function SettingsModal({
  visible,
  onClose,
  measurementSystem,
  setMeasurementSystem,
}: SettingsModalProps) {
  const { startTutorial } = useTutorialStore();

  const handleReplayTutorial = () => {
    onClose();
    startTutorial();
    router.push('/' as any);
  };

  const toggleSystem = () => {
    setMeasurementSystem(measurementSystem === 'metric' ? 'imperial' : 'metric');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent}>
              <View style={styles.header}>
                <Text style={styles.title}>Settings</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.scrollContent}>
                {/* Units Section */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    <Ionicons name="resize-outline" size={18} color="#4ECDC4" /> Units
                  </Text>
                  <View style={styles.settingRow}>
                    <Text style={styles.settingLabel}>Measurement System</Text>
                    <View style={styles.toggleContainer}>
                      <TouchableOpacity
                        style={[
                          styles.toggleButton,
                          measurementSystem === 'metric' && styles.toggleButtonActive,
                        ]}
                        onPress={() => setMeasurementSystem('metric')}
                      >
                        <Text
                          style={[
                            styles.toggleText,
                            measurementSystem === 'metric' && styles.toggleTextActive,
                          ]}
                        >
                          Metric
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.toggleButton,
                          measurementSystem === 'imperial' && styles.toggleButtonActive,
                        ]}
                        onPress={() => setMeasurementSystem('imperial')}
                      >
                        <Text
                          style={[
                            styles.toggleText,
                            measurementSystem === 'imperial' && styles.toggleTextActive,
                          ]}
                        >
                          Imperial
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                {/* Tutorial Section */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    <Ionicons name="school-outline" size={18} color="#4ECDC4" /> App Guide
                  </Text>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={handleReplayTutorial}
                  >
                    <Text style={styles.actionButtonText}>Replay Tutorial</Text>
                    <Ionicons name="play-circle-outline" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                {/* Legal Section */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    <Ionicons name="document-text-outline" size={18} color="#4ECDC4" /> Legal
                  </Text>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => {
                        onClose();
                        router.push('/legal/terms' as any);
                    }}
                  >
                    <Text style={styles.actionButtonText}>Terms & Privacy</Text>
                    <Ionicons name="chevron-forward" size={20} color="#666" />
                  </TouchableOpacity>
                </View>

                {/* About Section (Placeholder) */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    <Ionicons name="information-circle-outline" size={18} color="#4ECDC4" /> About
                  </Text>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Version</Text>
                    <Text style={styles.infoValue}>1.0.0</Text>
                  </View>
                </View>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1E1E1E',
    borderRadius: 20,
    maxHeight: '80%',
    width: '100%',
    borderWidth: 1,
    borderColor: '#333',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  closeButton: {
    padding: 4,
  },
  scrollContent: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    padding: 16,
    borderRadius: 12,
  },
  settingLabel: {
    color: '#CCCCCC',
    fontSize: 14,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
    padding: 2,
  },
  toggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  toggleButtonActive: {
    backgroundColor: '#4ECDC4',
  },
  toggleText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
  },
  toggleTextActive: {
    color: '#121212',
  },
  actionButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    padding: 16,
    borderRadius: 12,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: {
    color: '#999',
    fontSize: 14,
  },
  infoValue: {
    color: '#FFFFFF',
    fontSize: 14,
  },
});
