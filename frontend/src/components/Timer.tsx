import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';

interface TimerProps {
  duration: number;
  timeRemaining: number;
  isResting: boolean;
  isPaused: boolean;
  onTimeUpdate: (time: number) => void;
  onComplete: () => void;
  onPauseToggle: () => void;
}

export default function Timer({
  duration,
  timeRemaining,
  isResting,
  isPaused,
  onTimeUpdate,
  onComplete,
  onPauseToggle,
}: TimerProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  
  const [countdownSound, setCountdownSound] = useState<Audio.Sound | null>(null);
  const [finishedSound, setFinishedSound] = useState<Audio.Sound | null>(null);

  useEffect(() => {
    async function loadSounds() {
      try {
        const { sound: countdown } = await Audio.Sound.createAsync(
          require('../../assets/sounds/countdown.mp3')
        );
        const { sound: finished } = await Audio.Sound.createAsync(
          require('../../assets/sounds/finished.mp3')
        );
        setCountdownSound(countdown);
        setFinishedSound(finished);
      } catch (error) {
        console.log('Error loading sounds', error);
      }
    }
    loadSounds();

    return () => {
      // Unload sounds
      if (countdownSound) countdownSound.unloadAsync();
      if (finishedSound) finishedSound.unloadAsync();
    };
  }, []);

  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      if (timeRemaining > 0) {
        onTimeUpdate(timeRemaining - 1);
        
        // Play countdown sound for last 5 seconds (5, 4, 3, 2, 1)
        if (timeRemaining <= 6 && timeRemaining > 1 && countdownSound) {
           countdownSound.replayAsync();
        }
        
      } else {
        // Play finished sound at 0
        if (finishedSound) {
            finishedSound.replayAsync();
        }
        onComplete();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [timeRemaining, isPaused, countdownSound, finishedSound]);

  useEffect(() => {
    // Pulse animation when time is low
    if (timeRemaining <= 5 && timeRemaining > 0 && !isPaused) {
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [timeRemaining]);

  useEffect(() => {
    // Update progress
    const progress = duration > 0 ? (duration - timeRemaining) / duration : 0;
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 300,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
  }, [timeRemaining, duration]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? (duration - timeRemaining) / duration : 0;
  const circumference = 2 * Math.PI * 70;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.timerCircle, { transform: [{ scale: pulseAnim }] }]}>
        {/* Background circle */}
        <View style={styles.svgContainer}>
          <View style={[styles.progressBackground, isResting && styles.restingBackground]} />
          {/* We'll use a simple View-based progress indicator */}
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: isResting ? '#FFE66D' : '#4ECDC4',
                transform: [{ rotate: `${progress * 360}deg` }],
              },
            ]}
          />
        </View>

        <View style={styles.timerContent}>
          {isResting ? (
            <Ionicons name="pause-circle-outline" size={32} color="#FFE66D" />
          ) : (
            <Ionicons name="fitness-outline" size={32} color="#4ECDC4" />
          )}
          <Text style={[styles.timeText, isResting && styles.restingText]}>
            {formatTime(timeRemaining)}
          </Text>
          <Text style={[styles.statusText, isResting && styles.restingStatusText]}>
            {isResting ? 'REST' : 'GO!'}
          </Text>
        </View>
      </Animated.View>

      {/* Progress bar */}
      <View style={styles.progressBarContainer}>
        <View style={styles.progressBarBackground}>
          <View
            style={[
              styles.progressBar,
              {
                width: `${progress * 100}%`,
                backgroundColor: isResting ? '#FFE66D' : '#4ECDC4',
              },
            ]}
          />
        </View>
      </View>

      {/* Pause/Play button */}
      <TouchableOpacity style={styles.pauseButton} onPress={onPauseToggle}>
        <Ionicons
          name={isPaused ? 'play-circle' : 'pause-circle'}
          size={56}
          color="#FFFFFF"
        />
        <Text style={styles.pauseButtonText}>{isPaused ? 'Resume' : 'Pause'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  timerCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#4ECDC4',
    position: 'relative',
    overflow: 'hidden',
  },
  svgContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  progressBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 90,
    backgroundColor: 'rgba(78, 205, 196, 0.1)',
  },
  restingBackground: {
    backgroundColor: 'rgba(255, 230, 109, 0.1)',
  },
  progressFill: {
    position: 'absolute',
    width: '50%',
    height: '100%',
    left: '50%',
    transformOrigin: 'left center',
    opacity: 0.3,
  },
  timerContent: {
    alignItems: 'center',
    zIndex: 1,
  },
  timeText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginVertical: 4,
  },
  restingText: {
    color: '#FFE66D',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4ECDC4',
  },
  restingStatusText: {
    color: '#FFE66D',
  },
  progressBarContainer: {
    width: '80%',
    marginTop: 24,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#2D2D2D',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  pauseButton: {
    marginTop: 24,
    alignItems: 'center',
  },
  pauseButtonText: {
    color: '#FFFFFF',
    marginTop: 4,
    fontSize: 14,
  },
});
