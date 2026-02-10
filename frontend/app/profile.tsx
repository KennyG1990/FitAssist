import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useProfileStore } from '../src/store/profileStore';

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male', icon: 'male' as const },
  { value: 'female', label: 'Female', icon: 'female' as const },
  { value: 'other', label: 'Other', icon: 'person' as const },
];

const FITNESS_GOALS = [
  { value: 'lose_weight', label: 'Lose Weight', icon: 'trending-down' as const },
  { value: 'build_muscle', label: 'Build Muscle', icon: 'barbell' as const },
  { value: 'maintain', label: 'Maintain', icon: 'shield-checkmark' as const },
  { value: 'improve_endurance', label: 'Improve Endurance', icon: 'heart' as const },
];

export default function Profile() {
  const { profile, updateProfile, loadProfile, clearProfile, getBMI, getBMICategory } = useProfileStore();
  
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age?.toString() || '');
  const [height, setHeight] = useState(profile.height?.toString() || '');
  const [weight, setWeight] = useState(profile.weight?.toString() || '');
  const [gender, setGender] = useState(profile.gender);
  const [fitnessGoal, setFitnessGoal] = useState(profile.fitnessGoal);

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    setName(profile.name);
    setAge(profile.age?.toString() || '');
    setHeight(profile.height?.toString() || '');
    setWeight(profile.weight?.toString() || '');
    setGender(profile.gender);
    setFitnessGoal(profile.fitnessGoal);
  }, [profile]);

  const handleSave = async () => {
    await updateProfile({
      name,
      age: age ? parseInt(age) : null,
      height: height ? parseFloat(height) : null,
      weight: weight ? parseFloat(weight) : null,
      gender,
      fitnessGoal,
    });
    Alert.alert('Success', 'Profile saved successfully!');
  };

  const handleClearProfile = () => {
    Alert.alert(
      'Clear Profile?',
      'This will delete all your profile data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await clearProfile();
            setName('');
            setAge('');
            setHeight('');
            setWeight('');
            setGender(null);
            setFitnessGoal(null);
          },
        },
      ]
    );
  };

  const bmi = getBMI();
  const bmiCategory = getBMICategory();

  const getBMIColor = () => {
    if (!bmi) return '#666';
    if (bmi < 18.5) return '#5DADE2';
    if (bmi < 25) return '#4ECDC4';
    if (bmi < 30) return '#FFE66D';
    return '#FF6B6B';
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>My Profile</Text>
            <TouchableOpacity onPress={handleClearProfile} style={styles.clearButton}>
              <Ionicons name="trash-outline" size={20} color="#FF6B6B" />
            </TouchableOpacity>
          </View>

          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarCircle}>
              <Ionicons name="person" size={48} color="#4ECDC4" />
            </View>
            <Text style={styles.greeting}>
              {name ? `Hello, ${name}!` : 'Set up your profile'}
            </Text>
          </View>

          {/* Name Input */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="person-outline" size={18} color="#4ECDC4" /> Personal Info
            </Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Name</Text>
              <TextInput
                style={styles.textInput}
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Age</Text>
              <TextInput
                style={styles.textInput}
                value={age}
                onChangeText={setAge}
                placeholder="Enter your age"
                placeholderTextColor="#666"
                keyboardType="number-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Gender</Text>
              <View style={styles.optionsRow}>
                {GENDER_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.optionButton,
                      gender === option.value && styles.optionButtonSelected,
                    ]}
                    onPress={() => setGender(option.value as typeof gender)}
                  >
                    <Ionicons
                      name={option.icon}
                      size={20}
                      color={gender === option.value ? '#121212' : '#CCCCCC'}
                    />
                    <Text
                      style={[
                        styles.optionText,
                        gender === option.value && styles.optionTextSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Body Measurements */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="body-outline" size={18} color="#4ECDC4" /> Body Measurements
            </Text>

            <View style={styles.measurementsRow}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>Height (cm)</Text>
                <TextInput
                  style={styles.textInput}
                  value={height}
                  onChangeText={setHeight}
                  placeholder="170"
                  placeholderTextColor="#666"
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>Weight (kg)</Text>
                <TextInput
                  style={styles.textInput}
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="70"
                  placeholderTextColor="#666"
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            {/* BMI Display */}
            {bmi && (
              <View style={styles.bmiCard}>
                <View style={styles.bmiHeader}>
                  <Ionicons name="analytics" size={24} color={getBMIColor()} />
                  <Text style={styles.bmiTitle}>Your BMI</Text>
                </View>
                <View style={styles.bmiContent}>
                  <Text style={[styles.bmiValue, { color: getBMIColor() }]}>{bmi}</Text>
                  <View style={[styles.bmiCategoryBadge, { backgroundColor: getBMIColor() }]}>
                    <Text style={styles.bmiCategoryText}>{bmiCategory}</Text>
                  </View>
                </View>
                <Text style={styles.bmiNote}>
                  {bmiCategory === 'Normal'
                    ? 'Great job! Your BMI is in the healthy range.'
                    : bmiCategory === 'Underweight'
                    ? 'Consider increasing calorie intake with nutrient-rich foods.'
                    : 'Regular exercise and balanced nutrition can help reach optimal BMI.'}
                </Text>
              </View>
            )}
          </View>

          {/* Fitness Goal */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="flag-outline" size={18} color="#4ECDC4" /> Fitness Goal
            </Text>

            <View style={styles.goalsGrid}>
              {FITNESS_GOALS.map((goal) => (
                <TouchableOpacity
                  key={goal.value}
                  style={[
                    styles.goalCard,
                    fitnessGoal === goal.value && styles.goalCardSelected,
                  ]}
                  onPress={() => setFitnessGoal(goal.value as typeof fitnessGoal)}
                >
                  <Ionicons
                    name={goal.icon}
                    size={28}
                    color={fitnessGoal === goal.value ? '#121212' : '#4ECDC4'}
                  />
                  <Text
                    style={[
                      styles.goalText,
                      fitnessGoal === goal.value && styles.goalTextSelected,
                    ]}
                  >
                    {goal.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Benefits Info */}
          <View style={styles.benefitsCard}>
            <Ionicons name="information-circle" size={24} color="#4ECDC4" />
            <View style={styles.benefitsContent}>
              <Text style={styles.benefitsTitle}>Why add your profile?</Text>
              <Text style={styles.benefitsText}>
                {'\u2022'} Get personalized motivational messages during workouts{'\n'}
                {'\u2022'} Track estimated calories burned{'\n'}
                {'\u2022'} Receive tailored nutritional advice{'\n'}
                {'\u2022'} Monitor your BMI and fitness progress
              </Text>
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Ionicons name="checkmark-circle" size={24} color="#121212" />
            <Text style={styles.saveButtonText}>Save Profile</Text>
          </TouchableOpacity>

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  clearButton: {
    padding: 4,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#4ECDC4',
    marginBottom: 12,
  },
  greeting: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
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
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 14,
    color: '#FFFFFF',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  optionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E1E1E',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2D2D2D',
    gap: 8,
  },
  optionButtonSelected: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  optionText: {
    color: '#CCCCCC',
    fontSize: 14,
  },
  optionTextSelected: {
    color: '#121212',
    fontWeight: '600',
  },
  measurementsRow: {
    flexDirection: 'row',
  },
  bmiCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
  },
  bmiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  bmiTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  bmiContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  bmiValue: {
    fontSize: 42,
    fontWeight: 'bold',
    marginRight: 16,
  },
  bmiCategoryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  bmiCategoryText: {
    color: '#121212',
    fontWeight: 'bold',
    fontSize: 14,
  },
  bmiNote: {
    color: '#95A5A6',
    fontSize: 13,
    lineHeight: 18,
  },
  goalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  goalCard: {
    width: '47%',
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  goalCardSelected: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  goalText: {
    color: '#CCCCCC',
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  goalTextSelected: {
    color: '#121212',
    fontWeight: '600',
  },
  benefitsCard: {
    backgroundColor: '#1A2A2A',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  benefitsContent: {
    flex: 1,
    marginLeft: 12,
  },
  benefitsTitle: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  benefitsText: {
    color: '#CCCCCC',
    fontSize: 13,
    lineHeight: 20,
  },
  saveButton: {
    backgroundColor: '#4ECDC4',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 8,
  },
  saveButtonText: {
    color: '#121212',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  bottomSpacer: {
    height: 40,
  },
});
