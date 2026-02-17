import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
  ScrollView,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTutorialStore } from '../store/tutorialStore';
import { useThemeStore } from '../store/themeStore';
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
  const { mode, toggleTheme, colors } = useThemeStore();

  const handleReplayTutorial = () => {
    onClose();
    startTutorial();
    router.push('/' as any);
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
            <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.header, { borderBottomColor: colors.border }]}>
                <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.scrollContent}>
                {/* Appearance Section */}
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    <Ionicons name="color-palette-outline" size={18} color={colors.accent} /> Appearance
                  </Text>
                  <View style={[styles.settingRow, { backgroundColor: colors.surfaceLight }]}>
                    <View style={styles.settingRowLeft}>
                      <Ionicons
                        name={mode === 'dark' ? 'moon' : 'sunny'}
                        size={20}
                        color={mode === 'dark' ? '#FFE66D' : '#FF9F43'}
                      />
                      <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>
                        {mode === 'dark' ? 'Dark Mode' : 'Light Mode'}
                      </Text>
                    </View>
                    <Switch
                      value={mode === 'dark'}
                      onValueChange={toggleTheme}
                      trackColor={{ false: '#2D2D2D', true: '#4ECDC4' }}
                      thumbColor={mode === 'dark' ? '#FFFFFF' : '#666'}
                    />
                  </View>
                </View>

                {/* Units Section */}
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    <Ionicons name="resize-outline" size={18} color={colors.accent} /> Units
                  </Text>
                  <View style={[styles.settingRow, { backgroundColor: colors.surfaceLight }]}>
                    <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>Measurement System</Text>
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

                {/* Tools Section */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    <Ionicons name="construct-outline" size={18} color="#4ECDC4" /> Tools
                  </Text>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => {
                      onClose();
                      router.push('/notebook' as any);
                    }}
                  >
                    <View style={styles.actionLeft}>
                      <Ionicons name="book-outline" size={20} color="#4ECDC4" />
                      <Text style={styles.actionButtonText}>Fitness Notebook</Text>
                    </View>
                    <Text style={styles.actionHint}>Track 1RM & PRs</Text>
                    <Ionicons name="chevron-forward" size={20} color="#666" />
                  </TouchableOpacity>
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
                    <View style={styles.actionLeft}>
                      <Ionicons name="play-circle-outline" size={20} color="#FFFFFF" />
                      <Text style={styles.actionButtonText}>Replay Tutorial</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#666" />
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
                    <View style={styles.actionLeft}>
                      <Ionicons name="shield-checkmark-outline" size={20} color="#FFFFFF" />
                      <Text style={styles.actionButtonText}>Terms & Privacy</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#666" />
                  </TouchableOpacity>
                </View>

                {/* About Section */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    <Ionicons name="information-circle-outline" size={18} color="#4ECDC4" /> About
                  </Text>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Version</Text>
                    <Text style={styles.infoValue}>1.1.0</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Build</Text>
                    <Text style={styles.infoValue}>2025.06</Text>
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
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    padding: 16,
    borderRadius: 12,
  },
  settingRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
    marginBottom: 8,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  actionHint: {
    color: '#666',
    fontSize: 11,
    marginRight: 8,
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
