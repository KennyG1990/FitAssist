import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotebookStore, LiftExercise, LiftEntry } from '../../src/store/notebookStore';
import { useThemeStore } from '../../src/store/themeStore';

export default function Notebook() {
  const insets = useSafeAreaInsets();
  const { lifts, addEntry, removeEntry, addCustomLift, loadNotebook } = useNotebookStore();
  const { colors } = useThemeStore();
  const [selectedLift, setSelectedLift] = useState<LiftExercise | null>(null);
  const [showAddEntry, setShowAddEntry] = useState(false);
  const [showAddLift, setShowAddLift] = useState(false);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [notes, setNotes] = useState('');
  const [newLiftName, setNewLiftName] = useState('');

  useEffect(() => {
    loadNotebook();
  }, []);

  const handleAddEntry = () => {
    if (!selectedLift || !weight || !reps) return;
    const w = parseFloat(weight);
    const r = parseInt(reps);
    if (isNaN(w) || isNaN(r) || w <= 0 || r <= 0) {
      Alert.alert('Invalid Input', 'Please enter valid weight and reps.');
      return;
    }
    addEntry(selectedLift.id, w, r, notes || undefined);
    setWeight('');
    setReps('');
    setNotes('');
    setShowAddEntry(false);
  };

  const handleAddCustomLift = () => {
    if (!newLiftName.trim()) return;
    addCustomLift(newLiftName.trim(), 'barbell-outline');
    setNewLiftName('');
    setShowAddLift(false);
  };

  const totalPRs = lifts.filter((l) => l.personalRecord > 0).length;
  const totalEntries = lifts.reduce((sum, l) => sum + l.entries.length, 0);

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Fitness Notebook</Text>
        <TouchableOpacity onPress={() => setShowAddLift(true)} style={styles.addLiftBtn}>
          <Ionicons name="add" size={24} color="#4ECDC4" />
        </TouchableOpacity>
      </View>

      {/* Stats Summary */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{lifts.length}</Text>
          <Text style={styles.statLabel}>Exercises</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#FFD700' }]}>{totalPRs}</Text>
          <Text style={styles.statLabel}>PRs Set</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#4ECDC4' }]}>{totalEntries}</Text>
          <Text style={styles.statLabel}>Total Logs</Text>
        </View>
      </View>

      {/* Lifts List */}
      <ScrollView style={styles.liftsList} showsVerticalScrollIndicator={false}>
        {lifts.map((lift) => (
          <TouchableOpacity
            key={lift.id}
            style={styles.liftCard}
            onPress={() => setSelectedLift(lift)}
          >
            <View style={styles.liftCardLeft}>
              <View style={styles.liftIconCircle}>
                <Ionicons name={lift.icon as any} size={24} color="#4ECDC4" />
              </View>
              <View style={styles.liftInfo}>
                <Text style={styles.liftName}>{lift.name}</Text>
                <Text style={styles.liftMeta}>
                  {lift.entries.length} entries
                  {lift.personalRecord > 0 && ` • PR: ${lift.personalRecord}kg`}
                </Text>
              </View>
            </View>
            {lift.personalRecord > 0 && (
              <View style={styles.prBadge}>
                <Ionicons name="trophy" size={14} color="#FFD700" />
                <Text style={styles.prText}>{lift.personalRecord}kg</Text>
              </View>
            )}
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Lift Detail Modal */}
      <Modal
        visible={!!selectedLift}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedLift(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailModal}>
            {selectedLift && (
              <>
                <View style={styles.detailHeader}>
                  <View>
                    <Text style={styles.detailTitle}>{selectedLift.name}</Text>
                    {selectedLift.personalRecord > 0 && (
                      <Text style={styles.detailPR}>
                        Estimated 1RM PR: {selectedLift.personalRecord}kg
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => setSelectedLift(null)}>
                    <Ionicons name="close" size={24} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.addEntryButton}
                  onPress={() => setShowAddEntry(true)}
                >
                  <Ionicons name="add-circle" size={20} color="#121212" />
                  <Text style={styles.addEntryText}>Log New Set</Text>
                </TouchableOpacity>

                {/* Progress chart placeholder */}
                {selectedLift.entries.length >= 2 && (
                  <View style={styles.progressSection}>
                    <Text style={styles.progressTitle}>Progress</Text>
                    <View style={styles.miniChart}>
                      {selectedLift.entries.slice(0, 10).reverse().map((entry, idx, arr) => {
                        const max1RM = Math.max(...arr.map(e => e.estimated1RM));
                        const height = max1RM > 0 ? (entry.estimated1RM / max1RM) * 80 : 10;
                        return (
                          <View key={entry.id} style={styles.chartBarContainer}>
                            <View
                              style={[
                                styles.chartBar,
                                {
                                  height: Math.max(8, height),
                                  backgroundColor: entry.estimated1RM === selectedLift.personalRecord ? '#FFD700' : '#4ECDC4',
                                },
                              ]}
                            />
                            <Text style={styles.chartLabel}>
                              {new Date(entry.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Entries list */}
                <FlatList
                  data={selectedLift.entries}
                  keyExtractor={(item) => item.id}
                  style={styles.entriesList}
                  renderItem={({ item }) => (
                    <View style={styles.entryRow}>
                      <View style={styles.entryInfo}>
                        <Text style={styles.entryWeight}>{item.weight}kg x {item.reps}</Text>
                        <Text style={styles.entry1RM}>Est. 1RM: {item.estimated1RM}kg</Text>
                        <Text style={styles.entryDate}>
                          {new Date(item.date).toLocaleDateString()}
                          {item.notes ? ` • ${item.notes}` : ''}
                        </Text>
                      </View>
                      {item.estimated1RM === selectedLift.personalRecord && (
                        <Ionicons name="trophy" size={16} color="#FFD700" />
                      )}
                      <TouchableOpacity
                        onPress={() => {
                          Alert.alert('Delete Entry?', 'This cannot be undone.', [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Delete',
                              style: 'destructive',
                              onPress: () => removeEntry(selectedLift.id, item.id),
                            },
                          ]);
                        }}
                        style={styles.deleteBtn}
                      >
                        <Ionicons name="trash-outline" size={16} color="#FF6B6B" />
                      </TouchableOpacity>
                    </View>
                  )}
                  ListEmptyComponent={
                    <View style={styles.emptyEntries}>
                      <Ionicons name="document-text-outline" size={40} color="#2D2D2D" />
                      <Text style={styles.emptyText}>No entries yet</Text>
                      <Text style={styles.emptyHint}>Tap &quot;Log New Set&quot; to start tracking</Text>
                    </View>
                  }
                />
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Add Entry Modal */}
      <Modal visible={showAddEntry} transparent animationType="fade">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.addEntryModal}>
            <Text style={styles.addEntryTitle}>
              Log Set - {selectedLift?.name}
            </Text>

            <View style={styles.inputRow}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>Weight (kg)</Text>
                <TextInput
                  style={styles.textInput}
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="100"
                  placeholderTextColor="#666"
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>Reps</Text>
                <TextInput
                  style={styles.textInput}
                  value={reps}
                  onChangeText={setReps}
                  placeholder="5"
                  placeholderTextColor="#666"
                  keyboardType="number-pad"
                />
              </View>
            </View>

            {weight && reps && !isNaN(parseFloat(weight)) && !isNaN(parseInt(reps)) && (
              <View style={styles.previewRM}>
                <Text style={styles.previewRMText}>
                  Estimated 1RM: {Math.round(parseFloat(weight) * (1 + parseInt(reps) / 30))}kg
                </Text>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Notes (optional)</Text>
              <TextInput
                style={[styles.textInput, { minHeight: 50 }]}
                value={notes}
                onChangeText={setNotes}
                placeholder="Felt strong today..."
                placeholderTextColor="#666"
                multiline
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setShowAddEntry(false);
                  setWeight('');
                  setReps('');
                  setNotes('');
                }}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAddEntry}>
                <Text style={styles.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add Custom Lift Modal */}
      <Modal visible={showAddLift} transparent animationType="fade">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.addEntryModal}>
            <Text style={styles.addEntryTitle}>Add Custom Exercise</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Exercise Name</Text>
              <TextInput
                style={styles.textInput}
                value={newLiftName}
                onChangeText={setNewLiftName}
                placeholder="e.g., Incline Dumbbell Press"
                placeholderTextColor="#666"
              />
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setShowAddLift(false);
                  setNewLiftName('');
                }}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAddCustomLift}>
                <Text style={styles.saveBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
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
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  addLiftBtn: {
    padding: 4,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 4,
  },
  liftsList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  liftCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  liftCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  liftIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2D2D2D',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  liftInfo: {
    flex: 1,
  },
  liftName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  liftMeta: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  prBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2800',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 8,
    gap: 4,
  },
  prText: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: 'bold',
  },
  // Detail Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  detailModal: {
    backgroundColor: '#1E1E1E',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    padding: 20,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  detailTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  detailPR: {
    fontSize: 14,
    color: '#FFD700',
    marginTop: 4,
  },
  addEntryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4ECDC4',
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  addEntryText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
  },
  progressSection: {
    marginBottom: 16,
  },
  progressTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#CCCCCC',
    marginBottom: 12,
  },
  miniChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 100,
    backgroundColor: '#121212',
    borderRadius: 12,
    padding: 12,
  },
  chartBarContainer: {
    alignItems: 'center',
    flex: 1,
  },
  chartBar: {
    width: 20,
    borderRadius: 4,
    minHeight: 8,
  },
  chartLabel: {
    fontSize: 8,
    color: '#666',
    marginTop: 4,
  },
  entriesList: {
    maxHeight: 300,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2D2D',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  entryInfo: {
    flex: 1,
  },
  entryWeight: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  entry1RM: {
    fontSize: 13,
    color: '#4ECDC4',
    marginTop: 2,
  },
  entryDate: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  deleteBtn: {
    padding: 8,
  },
  emptyEntries: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    color: '#666',
    fontSize: 14,
    marginTop: 8,
  },
  emptyHint: {
    color: '#4ECDC4',
    fontSize: 12,
    marginTop: 4,
  },
  // Add Entry Modal
  addEntryModal: {
    backgroundColor: '#1E1E1E',
    borderRadius: 20,
    padding: 20,
    margin: 20,
  },
  addEntryTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: '#95A5A6',
    fontSize: 13,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#121212',
    borderRadius: 12,
    padding: 14,
    color: '#FFFFFF',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  previewRM: {
    backgroundColor: '#1A2A2A',
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
    alignItems: 'center',
  },
  previewRMText: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#2D2D2D',
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#4ECDC4',
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#121212',
    fontWeight: 'bold',
  },
});
