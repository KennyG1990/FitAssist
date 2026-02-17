import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Modal, Alert, FlatList, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotebookStore, LiftExercise } from '../../src/store/notebookStore';
import { useThemeStore } from '../../src/store/themeStore';

export default function Notebook() {
  const insets = useSafeAreaInsets();
  const { lifts, addEntry, removeEntry, addCustomLift, removeLift, loadNotebook } = useNotebookStore();
  const { colors } = useThemeStore();
  const [selectedLift, setSelectedLift] = useState<LiftExercise | null>(null);
  const [showAddEntry, setShowAddEntry] = useState(false);
  const [showAddLift, setShowAddLift] = useState(false);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [notes, setNotes] = useState('');
  const [newLiftName, setNewLiftName] = useState('');

  useEffect(() => { loadNotebook(); }, []);

  // Keep selectedLift in sync with store
  useEffect(() => {
    if (selectedLift) {
      const updated = lifts.find((l) => l.id === selectedLift.id);
      if (updated) setSelectedLift(updated);
    }
  }, [lifts]);

  const handleAddEntry = () => {
    if (!selectedLift || !weight || !reps) return;
    const w = parseFloat(weight); const r = parseInt(reps);
    if (isNaN(w) || isNaN(r) || w <= 0 || r <= 0) { Alert.alert('Invalid Input', 'Enter valid weight and reps.'); return; }
    addEntry(selectedLift.id, w, r, notes || undefined);
    setWeight(''); setReps(''); setNotes(''); setShowAddEntry(false);
  };

  const handleAddCustomLift = () => {
    if (!newLiftName.trim()) return;
    addCustomLift(newLiftName.trim(), 'barbell-outline');
    setNewLiftName(''); setShowAddLift(false);
  };

  const handleDeleteLift = (lift: LiftExercise) => {
    Alert.alert('Delete Exercise?', `Remove "${lift.name}" and all its entries?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { removeLift(lift.id); setSelectedLift(null); } },
    ]);
  };

  const totalPRs = lifts.filter((l) => l.personalRecord > 0).length;
  const totalEntries = lifts.reduce((sum, l) => sum + l.entries.length, 0);

  return (
    <View style={[s.container, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      <View style={[s.header, { borderBottomColor: colors.border }]}>
        <Text style={[s.headerTitle, { color: colors.text }]}>Fitness Notebook</Text>
        <TouchableOpacity onPress={() => setShowAddLift(true)} style={s.addLiftBtn} data-testid="notebook-add-exercise">
          <Ionicons name="add-circle" size={26} color="#4ECDC4" />
        </TouchableOpacity>
      </View>

      <View style={s.statsRow}>
        {[
          { value: lifts.length, label: 'Exercises', color: colors.text },
          { value: totalPRs, label: 'PRs Set', color: '#FFD700' },
          { value: totalEntries, label: 'Total Logs', color: '#4ECDC4' },
        ].map((stat) => (
          <View key={stat.label} style={[s.statCard, { backgroundColor: colors.surface }]}>
            <Text style={[s.statValue, { color: stat.color }]}>{stat.value}</Text>
            <Text style={[s.statLabel, { color: colors.textMuted }]}>{stat.label}</Text>
          </View>
        ))}
      </View>

      <ScrollView style={s.liftsList} showsVerticalScrollIndicator={false}>
        {lifts.map((lift) => (
          <TouchableOpacity
            key={lift.id}
            style={[s.liftCard, { backgroundColor: colors.surface }]}
            onPress={() => setSelectedLift(lift)}
            data-testid={`notebook-lift-${lift.id}`}
          >
            <View style={s.liftCardLeft}>
              <View style={[s.liftIconCircle, { backgroundColor: colors.surfaceLight }]}>
                <Ionicons name={lift.icon as any} size={24} color="#4ECDC4" />
              </View>
              <View style={s.liftInfo}>
                <Text style={[s.liftName, { color: colors.text }]}>{lift.name}</Text>
                <Text style={[s.liftMeta, { color: colors.textMuted }]}>
                  {lift.entries.length} entries{lift.personalRecord > 0 && ` · PR: ${lift.personalRecord}kg`}
                </Text>
              </View>
            </View>
            {lift.personalRecord > 0 && (
              <View style={s.prBadge}>
                <Ionicons name="trophy" size={14} color="#FFD700" />
                <Text style={s.prText}>{lift.personalRecord}kg</Text>
              </View>
            )}
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Lift Detail Modal */}
      <Modal visible={!!selectedLift} animationType="slide" transparent onRequestClose={() => setSelectedLift(null)}>
        <View style={s.modalOverlay}>
          <View style={[s.detailModal, { backgroundColor: colors.surface }]}>
            {selectedLift && (
              <>
                <View style={s.detailHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.detailTitle, { color: colors.text }]}>{selectedLift.name}</Text>
                    {selectedLift.personalRecord > 0 && (
                      <Text style={s.detailPR}>Est. 1RM PR: {selectedLift.personalRecord}kg</Text>
                    )}
                  </View>
                  {selectedLift.id.startsWith('custom_') && (
                    <TouchableOpacity onPress={() => handleDeleteLift(selectedLift)} style={{ padding: 8 }} data-testid="notebook-delete-lift">
                      <Ionicons name="trash-outline" size={20} color="#FF6B6B" />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={() => setSelectedLift(null)} style={{ padding: 4 }}>
                    <Ionicons name="close" size={24} color={colors.text} />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity style={s.addEntryButton} onPress={() => setShowAddEntry(true)} data-testid="notebook-log-set">
                  <Ionicons name="add-circle" size={20} color="#121212" />
                  <Text style={s.addEntryText}>Log New Set</Text>
                </TouchableOpacity>

                {selectedLift.entries.length >= 2 && (
                  <View style={s.progressSection}>
                    <Text style={[s.progressTitle, { color: colors.textMuted }]}>Progress</Text>
                    <View style={[s.miniChart, { backgroundColor: colors.background }]}>
                      {selectedLift.entries.slice(0, 10).reverse().map((entry, idx, arr) => {
                        const max1RM = Math.max(...arr.map((e) => e.estimated1RM));
                        const height = max1RM > 0 ? (entry.estimated1RM / max1RM) * 80 : 10;
                        return (
                          <View key={entry.id} style={s.chartBarContainer}>
                            <View style={[s.chartBar, { height: Math.max(8, height), backgroundColor: entry.estimated1RM === selectedLift.personalRecord ? '#FFD700' : '#4ECDC4' }]} />
                            <Text style={[s.chartLabel, { color: colors.textMuted }]}>{new Date(entry.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}

                <FlatList
                  data={selectedLift.entries}
                  keyExtractor={(item) => item.id}
                  style={s.entriesList}
                  renderItem={({ item }) => (
                    <View style={[s.entryRow, { backgroundColor: colors.surfaceLight }]}>
                      <View style={s.entryInfo}>
                        <Text style={[s.entryWeight, { color: colors.text }]}>{item.weight}kg x {item.reps}</Text>
                        <Text style={s.entry1RM}>Est. 1RM: {item.estimated1RM}kg</Text>
                        <Text style={[s.entryDate, { color: colors.textMuted }]}>
                          {new Date(item.date).toLocaleDateString()}{item.notes ? ` · ${item.notes}` : ''}
                        </Text>
                      </View>
                      {item.estimated1RM === selectedLift.personalRecord && <Ionicons name="trophy" size={16} color="#FFD700" />}
                      <TouchableOpacity onPress={() => Alert.alert('Delete Entry?', 'This cannot be undone.', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Delete', style: 'destructive', onPress: () => removeEntry(selectedLift.id, item.id) },
                      ])} style={s.deleteBtn}>
                        <Ionicons name="trash-outline" size={16} color="#FF6B6B" />
                      </TouchableOpacity>
                    </View>
                  )}
                  ListEmptyComponent={
                    <View style={s.emptyEntries}>
                      <Ionicons name="document-text-outline" size={40} color={colors.surfaceLight} />
                      <Text style={[s.emptyText, { color: colors.textMuted }]}>No entries yet</Text>
                      <Text style={{ color: '#4ECDC4', fontSize: 12, marginTop: 4 }}>Tap "Log New Set" to start tracking</Text>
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
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.modalOverlay}>
          <View style={[s.addEntryModal, { backgroundColor: colors.surface }]}>
            <Text style={[s.addEntryTitle, { color: colors.text }]}>Log Set - {selectedLift?.name}</Text>
            <View style={s.inputRow}>
              <View style={[s.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={[s.inputLabel, { color: colors.textMuted }]}>Weight (kg)</Text>
                <TextInput style={[s.textInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]} value={weight} onChangeText={setWeight} placeholder="100" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" />
              </View>
              <View style={[s.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={[s.inputLabel, { color: colors.textMuted }]}>Reps</Text>
                <TextInput style={[s.textInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]} value={reps} onChangeText={setReps} placeholder="5" placeholderTextColor={colors.textMuted} keyboardType="number-pad" />
              </View>
            </View>
            {weight && reps && !isNaN(parseFloat(weight)) && !isNaN(parseInt(reps)) && (
              <View style={[s.previewRM, { backgroundColor: '#4ECDC415' }]}>
                <Text style={s.previewRMText}>Est. 1RM: {Math.round(parseFloat(weight) * (1 + parseInt(reps) / 30))}kg</Text>
              </View>
            )}
            <View style={s.inputGroup}>
              <Text style={[s.inputLabel, { color: colors.textMuted }]}>Notes (optional)</Text>
              <TextInput style={[s.textInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border, minHeight: 50 }]} value={notes} onChangeText={setNotes} placeholder="Felt strong today..." placeholderTextColor={colors.textMuted} multiline />
            </View>
            <View style={s.modalButtons}>
              <TouchableOpacity style={[s.cancelBtn, { backgroundColor: colors.surfaceLight }]} onPress={() => { setShowAddEntry(false); setWeight(''); setReps(''); setNotes(''); }}>
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.saveBtn} onPress={handleAddEntry}>
                <Text style={s.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add Custom Lift Modal */}
      <Modal visible={showAddLift} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.modalOverlay}>
          <View style={[s.addEntryModal, { backgroundColor: colors.surface }]}>
            <Text style={[s.addEntryTitle, { color: colors.text }]}>Add Custom Exercise</Text>
            <View style={s.inputGroup}>
              <Text style={[s.inputLabel, { color: colors.textMuted }]}>Exercise Name</Text>
              <TextInput style={[s.textInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]} value={newLiftName} onChangeText={setNewLiftName} placeholder="e.g., Incline Dumbbell Press" placeholderTextColor={colors.textMuted} />
            </View>
            <View style={s.modalButtons}>
              <TouchableOpacity style={[s.cancelBtn, { backgroundColor: colors.surfaceLight }]} onPress={() => { setShowAddLift(false); setNewLiftName(''); }}>
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.saveBtn} onPress={handleAddCustomLift}>
                <Text style={s.saveBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  addLiftBtn: { padding: 4 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 16, gap: 12 },
  statCard: { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: 'bold' },
  statLabel: { fontSize: 11, marginTop: 4 },
  liftsList: { flex: 1, paddingHorizontal: 16 },
  liftCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 16, marginBottom: 10 },
  liftCardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  liftIconCircle: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  liftInfo: { flex: 1 },
  liftName: { fontSize: 16, fontWeight: '600' },
  liftMeta: { fontSize: 12, marginTop: 2 },
  prBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2D2800', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginRight: 8, gap: 4 },
  prText: { color: '#FFD700', fontSize: 12, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  detailModal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%', padding: 20 },
  detailHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16, gap: 8 },
  detailTitle: { fontSize: 22, fontWeight: 'bold' },
  detailPR: { fontSize: 14, color: '#FFD700', marginTop: 4 },
  addEntryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#4ECDC4', paddingVertical: 12, borderRadius: 12, marginBottom: 16, gap: 8 },
  addEntryText: { color: '#121212', fontSize: 16, fontWeight: 'bold' },
  progressSection: { marginBottom: 16 },
  progressTitle: { fontSize: 14, fontWeight: '600', marginBottom: 12 },
  miniChart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 100, borderRadius: 12, padding: 12 },
  chartBarContainer: { alignItems: 'center', flex: 1 },
  chartBar: { width: 20, borderRadius: 4, minHeight: 8 },
  chartLabel: { fontSize: 8, marginTop: 4 },
  entriesList: { maxHeight: 300 },
  entryRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, padding: 12, marginBottom: 8 },
  entryInfo: { flex: 1 },
  entryWeight: { fontSize: 16, fontWeight: 'bold' },
  entry1RM: { fontSize: 13, color: '#4ECDC4', marginTop: 2 },
  entryDate: { fontSize: 11, marginTop: 2 },
  deleteBtn: { padding: 8 },
  emptyEntries: { alignItems: 'center', paddingVertical: 32 },
  emptyText: { fontSize: 14, marginTop: 8 },
  addEntryModal: { borderRadius: 20, padding: 20, margin: 20 },
  addEntryTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16 },
  inputRow: { flexDirection: 'row' },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 13, marginBottom: 8 },
  textInput: { borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1 },
  previewRM: { borderRadius: 10, padding: 10, marginBottom: 16, alignItems: 'center' },
  previewRMText: { color: '#4ECDC4', fontSize: 14, fontWeight: '600' },
  modalButtons: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center' },
  cancelBtnText: { fontWeight: '600' },
  saveBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#4ECDC4', alignItems: 'center' },
  saveBtnText: { color: '#121212', fontWeight: 'bold' },
});
