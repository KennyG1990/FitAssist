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
  Image,
  Modal,
  Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { useProfileStore } from '../src/store/profileStore';

import { useAuth } from '../src/context/AuthContext';
import { useTutorialStore } from '../src/store/tutorialStore';
import FeedbackModal from '../src/components/FeedbackModal';
import SettingsModal from '../src/components/SettingsModal';
// Configure notifications
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch (error) {
  console.warn('Notification handler setup failed:', error);
}

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male', icon: 'male' as const },
  { value: 'female', label: 'Female', icon: 'female' as const },
  { value: 'other', label: 'Other', icon: 'person' as const },
];

const FITNESS_GOALS = [
  { value: 'lose_weight', label: 'Lose Weight', icon: 'trending-down' as const },
  { value: 'build_muscle', label: 'Build Muscle', icon: 'barbell' as const },
  { value: 'build_strength', label: 'Build Strength', icon: 'hammer' as const },
  { value: 'maintain', label: 'Maintain', icon: 'shield-checkmark' as const },
  { value: 'improve_endurance', label: 'Improve Endurance', icon: 'heart' as const },
];
const DIETARY_OPTIONS = [
  { value: 'none', label: 'Omnivore', icon: 'restaurant' as const },
  { value: 'vegetarian', label: 'Vegetarian', icon: 'leaf' as const },
  { value: 'vegan', label: 'Vegan', icon: 'nutrition' as const },
  { value: 'pescatarian', label: 'Pescatarian', icon: 'fish' as const },
];


const DAYS_OF_WEEK = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];
const kgToLbs = (kg: number | string) => {
  if (!kg) return '';
  const val = typeof kg === 'string' ? parseFloat(kg) : kg;
  return isNaN(val) ? '' : (val * 2.20462).toFixed(1);
};

const lbsToKg = (lbs: string) => {
  if (!lbs) return '';
  const val = parseFloat(lbs);
  return isNaN(val) ? '' : (val / 2.20462).toFixed(1);
};

const cmToFtIn = (cm: number | string) => {
  if (!cm) return { ft: '', in: '' };
  const val = typeof cm === 'string' ? parseFloat(cm) : cm;
  if (isNaN(val)) return { ft: '', in: '' };
  const inchesTotal = val / 2.54;
  const ft = Math.floor(inchesTotal / 12);
  const inches = (inchesTotal % 12).toFixed(0); // Round inches for cleaner display
  return { ft: ft.toString(), in: inches };
};

const ftInToCm = (ft: string, inches: string) => {
  const f = parseFloat(ft) || 0;
  const i = parseFloat(inches) || 0;
  return ((f * 12 + i) * 2.54).toFixed(1);
};


export default function Profile() {
  const insets = useSafeAreaInsets();
  const { 
  const [showSettingsModal, setShowSettingsModal] = useState(false);
    profile, 
    updateProfile, 
    loadProfile, 
    clearProfile, 
    getBMI, 
    getBMICategory,
    setAvatar,
    addCustomMessage,
    removeCustomMessage,
  } = useProfileStore();
    const { startTutorial } = useTutorialStore();
  
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age?.toString() || '');
  const { user, logout } = useAuth();
  const [height, setHeight] = useState(profile.height?.toString() || '');
  const [weight, setWeight] = useState(profile.weight?.toString() || '');
  const [measurementSystem, setMeasurementSystem] = useState<'metric' | 'imperial'>('metric');
  
  // Imperial states (derived from metric or user input)
  const [heightFt, setHeightFt] = useState('');
  const [heightIn, setHeightIn] = useState('');
  const [weightLbs, setWeightLbs] = useState('');

  const [gender, setGender] = useState(profile.gender);
  // Sync imperial states with metric states
  const updateMetricFromImperial = (ft: string, inc: string) => {
    const cm = ftInToCm(ft, inc);
    setHeight(cm);
  };

  const updateHeightMetric = (cm: string) => {
    setHeight(cm);
    const { ft, in: inc } = cmToFtIn(cm);
    setHeightFt(ft);
    setHeightIn(inc);
  };

  const updateHeightFt = (ft: string) => {
    setHeightFt(ft);
    updateMetricFromImperial(ft, heightIn);
  };

  const updateHeightIn = (inc: string) => {
    setHeightIn(inc);
    updateMetricFromImperial(heightFt, inc);
  };

  const updateWeightMetric = (kg: string) => {
    setWeight(kg);
    setWeightLbs(kgToLbs(kg));
  };

  const updateWeightLbs = (lbs: string) => {
    setWeightLbs(lbs);
    setWeight(lbsToKg(lbs));
  };

  const toggleSystem = () => {
    const newSystem = measurementSystem === 'metric' ? 'imperial' : 'metric';
    setMeasurementSystem(newSystem);
    // Refresh derived states to ensure they match current metric values
    if (newSystem === 'imperial') {
        const { ft, in: inc } = cmToFtIn(height);
    if (profile.height) {
      const { ft, in: inc } = cmToFtIn(profile.height);
      setHeightFt(ft);
      setHeightIn(inc);
    }
    if (profile.weight) {
      setWeightLbs(kgToLbs(profile.weight));
    }
        setHeightFt(ft);
        setHeightIn(inc);
        setWeightLbs(kgToLbs(weight));
    }
  };
  const [fitnessGoal, setFitnessGoal] = useState(profile.fitnessGoal);
  const [dietaryPreference, setDietaryPreference] = useState(profile.dietaryPreference);
  
  // New states
  const [newMessage, setNewMessage] = useState('');
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(profile.reminderEnabled);
  const [reminderTime, setReminderTime] = useState(profile.reminderTime);
  const [reminderDays, setReminderDays] = useState(profile.reminderDays);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  useEffect(() => {
    loadProfile();
    requestNotificationPermissions();
  }, []);

  useEffect(() => {
    setName(profile.name);
    setAge(profile.age?.toString() || '');
    setHeight(profile.height?.toString() || '');
    setWeight(profile.weight?.toString() || '');
    setGender(profile.gender);
    setFitnessGoal(profile.fitnessGoal);
    setDietaryPreference(profile.dietaryPreference);
    setReminderEnabled(profile.reminderEnabled);
    setReminderTime(profile.reminderTime || '08:00');
    setReminderDays(profile.reminderDays || [1, 2, 3, 4, 5]);
  }, [profile]);

  const requestNotificationPermissions = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      console.log('Notification permission not granted');
    }
  };

  const handleSave = async () => {
    await updateProfile({
      name,
      age: age ? parseInt(age) : null,
      height: height ? parseFloat(height) : null,
      weight: weight ? parseFloat(weight) : null,
      gender,
      fitnessGoal,
      dietaryPreference,
      reminderEnabled,
      reminderTime,
      reminderDays,
    });
    
    // Schedule notifications if enabled (only on native platforms)
    if (Platform.OS !== 'web') {
      if (reminderEnabled) {
        await scheduleWorkoutReminders();
      } else {
        await Notifications.cancelAllScheduledNotificationsAsync();
      }
    }
    
    Alert.alert('Success', 'Profile saved successfully!');
  };

  const scheduleWorkoutReminders = async () => {
    try {
      // Cancel existing notifications first
      await Notifications.cancelAllScheduledNotificationsAsync();
      
      if (!reminderTime || typeof reminderTime !== 'string') return;

      const [hours, minutes] = reminderTime.split(':').map(Number);
      
      if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
          console.warn('Invalid time for reminder:', reminderTime);
          return;
      }

      // Schedule for each selected day
      for (const day of reminderDays) {
        if (day < 0 || day > 6) continue;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: "Time to Work Out! 💪",
            body: name 
              ? `Hey ${name}! Your workout is waiting. Let's crush it today!`
              : "Your workout is waiting. Let's crush it today!",
            sound: true,
          },
          trigger: {
            // On native (Android/iOS), using weekday+hour+minute with repeats: true works for daily/weekly schedules
            weekday: day + 1, // Expo uses 1-7 for Sun-Sat
            hour: hours,
            minute: minutes,
            repeats: true,
          },
        });
      }
    } catch (error) {
      console.error("Error scheduling notifications:", error);
      Alert.alert("Notification Error", "Could not schedule reminders. Please try again.");
    }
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
            if (Platform.OS !== 'web') {
              await Notifications.cancelAllScheduledNotificationsAsync();
            }
            setName('');
            setAge('');
            setHeight('');
            setWeight('');
            setGender(null);
            setFitnessGoal(null);
            setReminderEnabled(false);
          },
        },
      ]
    );
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      await setAvatar(base64Image);
    }
  };

  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera access to take a photo');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
              <TouchableOpacity onPress={() => setShowSettingsModal(true)} style={{ padding: 4, marginLeft: 8 }}>
                <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowSettingsModal(true)} style={{ padding: 4, marginLeft: 8 }}>
                <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      await setAvatar(base64Image);
    }
  };

  const handleAvatarPress = () => {
    Alert.alert(
      'Profile Photo',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: handleTakePhoto },
        { text: 'Choose from Gallery', onPress: handlePickImage },
        profile.avatar ? { text: 'Remove Photo', onPress: () => setAvatar(null), style: 'destructive' } : null,
        { text: 'Cancel', style: 'cancel' },
      ].filter(Boolean) as any
    );
  };

  const handleAddMessage = async () => {
    if (newMessage.trim()) {
      await addCustomMessage(newMessage.trim());
      setNewMessage('');
      setShowMessageModal(false);
    }
  };

  const toggleReminderDay = (day: number) => {
    if (reminderDays.includes(day)) {
      setReminderDays(reminderDays.filter(d => d !== day));
    } else {
      setReminderDays([...reminderDays, day].sort());
    }
  const handleReplayTutorial = () => {
    startTutorial();
    router.push('/' as any);
  };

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
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.headerTitle}>My Profile</Text>
              <Text style={{ color: user ? '#4ECDC4' : '#666', fontSize: 10 }}>
                {user ? (user.is_premium ? 'Premium Member' : 'Free Account') : 'Guest (Not Logged In)'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {user ? (
                <>
                  <TouchableOpacity onPress={() => router.push('/subscription' as any)} style={{ padding: 4, marginRight: 8 }}>
                    <Ionicons name="star" size={24} color="#FFD700" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => logout()} style={{ padding: 4, marginRight: 8 }}>
                    <Ionicons name="log-out-outline" size={24} color="#FF6B6B" />
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity onPress={() => router.push('/auth/login' as any)} style={{ flexDirection: 'row', alignItems: 'center', padding: 4, marginRight: 8 }}>
                  <Text style={{ color: '#4ECDC4', fontWeight: 'bold', marginRight: 4 }}>Sign In</Text>
                  <Ionicons name="log-in-outline" size={24} color="#4ECDC4" />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={handleClearProfile} style={{ padding: 4 }}>
                <Ionicons name="trash-outline" size={24} color="#FF6B6B" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <TouchableOpacity onPress={handleAvatarPress} style={styles.avatarContainer}>
              {profile.avatar ? (
                <Image source={{ uri: profile.avatar }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={48} color="#4ECDC4" />
                </View>
              )}
              <View style={styles.avatarEditBadge}>
                <Ionicons name="camera" size={16} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
            <Text style={styles.greeting}>
              {name ? `Hello, ${name}!` : 'Set up your profile'}
            </Text>
            <TouchableOpacity 
              style={styles.progressButton}
              onPress={() => router.push('/progress' as any)}
            >
              <Ionicons name="stats-chart" size={16} color="#4ECDC4" />
              <Text style={styles.progressButtonText}>View Progress</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.progressButton, { backgroundColor: '#FFD700', borderColor: '#FFD700', marginTop: 12, borderWidth: 0 }]}
              onPress={() => router.push('/subscription' as any)}
            >
              <Ionicons name="star" size={16} color="#121212" />
              <Text style={[styles.progressButtonText, { color: '#121212', fontWeight: 'bold' }]}>
                {user?.is_premium ? 'Manage Premium' : 'Upgrade to Premium'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Name Input */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
          <View style={[styles.section, {marginBottom: 16}]}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                <Ionicons name="settings-outline" size={18} color="#4ECDC4" /> Units
              </Text>
              <View style={styles.toggleContainer}>
                <TouchableOpacity
                  style={[styles.toggleButton, measurementSystem === 'metric' && styles.toggleButtonActive]}
                  onPress={toggleSystem}
                  disabled={measurementSystem === 'metric'}
                >
                  <Text style={[styles.toggleText, measurementSystem === 'metric' && styles.toggleTextActive]}>Metric</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toggleButton, measurementSystem === 'imperial' && styles.toggleButtonActive]}
                  onPress={toggleSystem}
                  disabled={measurementSystem === 'imperial'}
                >
                  <Text style={[styles.toggleText, measurementSystem === 'imperial' && styles.toggleTextActive]}>Imperial</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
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
            <View style={styles.measurementsRow}>
              {measurementSystem === 'metric' ? (
                // Metric Inputs
                <>
                  <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.inputLabel}>Height (cm)</Text>
                    <TextInput
                      style={styles.textInput}
                      value={height}
                      onChangeText={updateHeightMetric}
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
                      onChangeText={updateWeightMetric}
                      placeholder="70"
                      placeholderTextColor="#666"
                      keyboardType="decimal-pad"
                    />
                  </View>
                </>
              ) : (
                // Imperial Inputs
                <>
                  <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.inputLabel}>Height (ft / in)</Text>
                    <View style={{flexDirection: 'row', gap: 8}}>
                        <TextInput
                        style={[styles.textInput, {flex: 1}]}
                        value={heightFt}
                        onChangeText={updateHeightFt}
                        placeholder="5"
                        placeholderTextColor="#666"
                        keyboardType="decimal-pad"
                        />
                        <TextInput
                        style={[styles.textInput, {flex: 1}]}
                        value={heightIn}
                        onChangeText={updateHeightIn}
                        placeholder="7"
                        placeholderTextColor="#666"
                        keyboardType="decimal-pad"
                        />
                    </View>
                  </View>

                  <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.inputLabel}>Weight (lbs)</Text>
                    <TextInput
                      style={styles.textInput}
                      value={weightLbs}
                      onChangeText={updateWeightLbs}
                      placeholder="150"
                      placeholderTextColor="#666"
                      keyboardType="decimal-pad"
                    />
                  </View>
                </>
              )}
            </View>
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

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Dietary Preference</Text>
              <View style={styles.optionsRow}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {DIETARY_OPTIONS.map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.optionButton,
                        dietaryPreference === option.value && styles.optionButtonSelected,
                        { marginRight: 8, minWidth: 100 }
                      ]}
                      onPress={() => setDietaryPreference(option.value as any)}
                    >
                      <Ionicons
                        name={option.icon}
                        size={20}
                        color={dietaryPreference === option.value ? '#121212' : '#CCCCCC'}
                      />
                      <Text
                        style={[
                          styles.optionText,
                          dietaryPreference === option.value && styles.optionTextSelected,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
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

          
          {/* Daily Nutritional Targets */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="nutrition-outline" size={18} color="#4ECDC4" /> Daily Targets
            </Text>
            
            {/* We need to calculate these here or import a helper */}
            {(() => {
               // Temporary calculation logic for display (mirroring store)
               // In a real app, this should be a selector or memoized value from store
               const w = profile.weight || 70; // Fallback weight
               
               // BMR Estimate (Mifflin-St Jeor) - Simplified
               const bmr = 10 * w + 6.25 * (profile.height || 170) - 5 * (profile.age || 30) + (profile.gender === 'female' ? -161 : 5);
               
               // TDEE Estimate (Sedentary/Light Activity baseline)
               const tdee = bmr * 1.35;
               
               // Goal Adjustment
               const adjustment = profile.fitnessGoal === 'lose_weight' ? -500 :
                                  profile.fitnessGoal === 'build_muscle' ? 300 :
                                  profile.fitnessGoal === 'build_strength' ? 250 :
                                  profile.fitnessGoal === 'improve_endurance' ? 200 : 0;
                                  
               const dailyCals = Math.round(tdee + adjustment);
               
               // Macro Split (approximate)
               // Strength/Muscle: High Protein (30%), Mod Fat (25%), Rest Carb
               // Endurance: High Carb (50%), Mod Protein (20%), Rest Fat
               const isStrength = profile.fitnessGoal === 'build_muscle' || profile.fitnessGoal === 'build_strength';
               const proteinRatio = isStrength ? 0.3 : 0.25;
               const fatRatio = 0.25;
               const carbRatio = 1 - proteinRatio - fatRatio;
               
               const protein = Math.round((dailyCals * proteinRatio) / 4);
               const fats = Math.round((dailyCals * fatRatio) / 9);
               const carbs = Math.round((dailyCals * carbRatio) / 4);
               
               return (
                 <View style={styles.nutritionCard}>
                   <View style={styles.nutritionRow}>
                     <View style={styles.nutritionItem}>
                       <Text style={styles.nutritionValue}>{dailyCals}</Text>
                       <Text style={styles.nutritionLabel}>Calories</Text>
                     </View>
                     <View style={styles.verticalDivider} />
                     <View style={styles.nutritionItem}>
                       <Text style={styles.nutritionValue}>{protein}g</Text>
                       <Text style={styles.nutritionLabel}>Protein</Text>
                     </View>
                     <View style={styles.verticalDivider} />
                     <View style={styles.nutritionItem}>
                       <Text style={styles.nutritionValue}>{carbs}g</Text>
                       <Text style={styles.nutritionLabel}>Carbs</Text>
                     </View>
                     <View style={styles.verticalDivider} />
                     <View style={styles.nutritionItem}>
                       <Text style={styles.nutritionValue}>{fats}g</Text>
                       <Text style={styles.nutritionLabel}>Fats</Text>
                     </View>
                   </View>
                   <Text style={styles.nutritionNote}>
                     *Estimated daily targets based on your goal: {profile.fitnessGoal ? profile.fitnessGoal.replace('_', ' ').toUpperCase() : 'MAINTAIN'}
                   </Text>
                    {dietaryPreference && dietaryPreference !== 'none' && (
                      <View style={[styles.nutritionCard, { marginTop: 12, borderWidth: 0, padding: 0 }]}>
                        <View style={[styles.nutritionRow, { marginBottom: 8 }]}>
                          <Ionicons name="leaf" size={20} color="#4ECDC4" />
                          <Text style={[styles.nutritionValue, { fontSize: 16, marginLeft: 10, marginBottom: 0 }]}>
                            {dietaryPreference.charAt(0).toUpperCase() + dietaryPreference.slice(1)} Tips
                          </Text>
                        </View>
                        <View style={{ gap: 8 }}>
                          {dietaryPreference === 'vegan' && (
                            <>
                              <Text style={styles.optionText}>• Focus on lentil, tofu, and quinoa sources for protein.</Text>
                              <Text style={styles.optionText}>• Consider supplementing B12 and Iron.</Text>
                            </>
                          )}
                          {dietaryPreference === 'vegetarian' && (
                            <Text style={styles.optionText}>• Eggs and Greek yogurt are excellent protein sources.</Text>
                          )}
                          {dietaryPreference === 'pescatarian' && (
                            <Text style={styles.optionText}>• Fatty fish like salmon provides essential Omega-3s.</Text>
                          )}
                        </View>
                      </View>
                    )}
                 </View>
               );
            })()}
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
      <SettingsModal
        visible={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        measurementSystem={measurementSystem}
        setMeasurementSystem={(system) => {
            setMeasurementSystem(system);
            // Refresh derived states to ensure they match current metric values
            if (system === 'imperial') {
                const { ft, in: inc } = cmToFtIn(height);
                setHeightFt(ft);
                setHeightIn(inc);
                setWeightLbs(kgToLbs(weight));
            }
        }}
      />

          {/* Custom Motivational Messages */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                <Ionicons name="megaphone-outline" size={18} color="#4ECDC4" /> Custom Messages
              </Text>
              <TouchableOpacity 
                style={styles.addButton}
                onPress={() => setShowMessageModal(true)}
              >
                <Ionicons name="add" size={20} color="#4ECDC4" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.sectionSubtitle}>
              Add your own motivational messages to hear during workouts
            </Text>

            {profile.customMotivationalMessages.length === 0 ? (
              <View style={styles.emptyMessages}>
                <Ionicons name="chatbubble-outline" size={32} color="#2D2D2D" />
                <Text style={styles.emptyText}>No custom messages yet</Text>
                <Text style={styles.emptyHint}>Tap + to add your own!</Text>
              </View>
            ) : (
              <View style={styles.messagesList}>
                {profile.customMotivationalMessages.map((msg, index) => (
                  <View key={index} style={styles.messageItem}>
                    <Ionicons name="chatbubble" size={16} color="#4ECDC4" />
                    <Text style={styles.messageText} numberOfLines={2}>{msg}</Text>
                    <TouchableOpacity 
                      onPress={() => removeCustomMessage(index)}
                      style={styles.removeButton}
                    >
                      <Ionicons name="close-circle" size={20} color="#FF6B6B" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Workout Reminders */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="notifications-outline" size={18} color="#4ECDC4" /> Workout Reminders
            </Text>
            
            {Platform.OS === 'web' && (
              <View style={styles.webNotice}>
                <Ionicons name="information-circle-outline" size={16} color="#FFE66D" />
                <Text style={styles.webNoticeText}>
                  Reminders only work on mobile devices. Your settings will be saved.
                </Text>
              </View>
            )}

            <View style={styles.reminderToggle}>
              <View style={styles.reminderToggleLeft}>
                <Ionicons name="alarm-outline" size={24} color="#FFE66D" />
                <Text style={styles.reminderToggleText}>Enable Reminders</Text>
              </View>
              <Switch
                value={reminderEnabled}
                onValueChange={setReminderEnabled}
                trackColor={{ false: '#2D2D2D', true: '#4ECDC4' }}
                thumbColor={reminderEnabled ? '#FFFFFF' : '#666'}
              />
            </View>

            {reminderEnabled && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Reminder Time</Text>
                  <View style={styles.timeInputContainer}>
                    <TextInput
                      style={styles.timeInput}
                      value={reminderTime}
                      onChangeText={setReminderTime}
                      placeholder="08:00"
                      placeholderTextColor="#666"
                      keyboardType="numbers-and-punctuation"
                    />
                    <Text style={styles.timeHint}>24-hour format (HH:MM)</Text>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Reminder Days</Text>
                  <View style={styles.daysContainer}>
                    {DAYS_OF_WEEK.map((day) => (
                      <TouchableOpacity
                        key={day.value}
                        style={[
                          styles.dayButton,
                          reminderDays.includes(day.value) && styles.dayButtonSelected,
                        ]}
                        onPress={() => toggleReminderDay(day.value)}
                      >
                        <Text
                          style={[
          {/* Replay Tutorial Button */}
          <TouchableOpacity 
            style={[styles.feedbackButton, { marginTop: 16 }]} 
            onPress={handleReplayTutorial}
          >
            <Ionicons name="school-outline" size={24} color="#FFFFFF" />
            <Text style={styles.feedbackButtonText}>Replay Tutorial</Text>
          </TouchableOpacity>
                            styles.dayText,
                            reminderDays.includes(day.value) && styles.dayTextSelected,
                          ]}
                        >
                          {day.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            )}
          </View>
          {/* Feedback Button */}
          <TouchableOpacity 
            style={styles.feedbackButton} 
            onPress={() => setShowFeedbackModal(true)}
          >
            <Ionicons name="chatbox-ellipses-outline" size={24} color="#FFFFFF" />
            <Text style={styles.feedbackButtonText}>Send Feedback</Text>
          </TouchableOpacity>

          {/* Save Button */}
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Ionicons name="checkmark-circle" size={24} color="#121212" />
            <Text style={styles.saveButtonText}>Save Profile</Text>
          </TouchableOpacity>

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Add Message Modal */}
      <Modal
        visible={showMessageModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMessageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Custom Message</Text>
            <Text style={styles.modalSubtitle}>
              Use {'{name}'} to include your name in the message
            </Text>
            <TextInput
              style={styles.modalInput}
              value={newMessage}
              onChangeText={setNewMessage}
              placeholder="e.g., You've got this {name}! Keep pushing!"
              placeholderTextColor="#666"
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={() => {
                  setNewMessage('');
                  setShowMessageModal(false);
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.modalAddButton}
                onPress={handleAddMessage}
              >
                <Text style={styles.modalAddText}>Add Message</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <FeedbackModal 
        visible={showFeedbackModal} 
        onClose={() => setShowFeedbackModal(false)} 
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  nutritionCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  nutritionItem: {
    alignItems: 'center',
    flex: 1,
  },
  nutritionValue: {
    color: '#4ECDC4',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  nutritionLabel: {
    color: '#95A5A6',
    fontSize: 12,
  },
  verticalDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#333',
  },
  nutritionNote: {
    color: '#666',
    fontSize: 11,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 4,
  },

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
  avatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#4ECDC4',
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#4ECDC4',
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#4ECDC4',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#121212',
  },
  greeting: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  progressButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  progressButtonText: {
    color: '#4ECDC4',
    marginLeft: 6,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 12,
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#4ECDC4',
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
  emptyMessages: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
  },
  emptyText: {
    color: '#666',
    marginTop: 8,
  },
  emptyHint: {
    color: '#4ECDC4',
    fontSize: 12,
    marginTop: 4,
  },
  messagesList: {
    gap: 8,
  },
  messageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    padding: 12,
    borderRadius: 12,
  },
  messageText: {
    flex: 1,
    color: '#CCCCCC',
    marginLeft: 10,
    fontSize: 14,
  },
  removeButton: {
    padding: 4,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2D2D2D',
    overflow: 'hidden',
  },
  toggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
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
  reminderToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E1E1E',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  webNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A1A',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#3A3A1A',
  },
  webNoticeText: {
    color: '#FFE66D',
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
  reminderToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reminderToggleText: {
    color: '#FFFFFF',
    marginLeft: 12,
    fontSize: 16,
  },
  timeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeInput: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 14,
    color: '#FFFFFF',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
    width: 100,
    textAlign: 'center',
  },
  timeHint: {
    color: '#666',
    marginLeft: 12,
    fontSize: 12,
  },
  daysContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  dayButtonSelected: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  dayText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
  },
  dayTextSelected: {
    color: '#121212',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1E1E1E',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#666',
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: '#121212',
    borderRadius: 12,
    padding: 14,
    color: '#FFFFFF',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#2D2D2D',
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  feedbackButton: {
    backgroundColor: '#1E1E1E',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#4ECDC4',
    gap: 10,
  },
  feedbackButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalAddButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#4ECDC4',
    alignItems: 'center',
  },
  modalAddText: {
    color: '#121212',
    fontWeight: 'bold',
  },
});
