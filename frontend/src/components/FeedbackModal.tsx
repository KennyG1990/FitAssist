import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Linking,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Device from 'expo-device';
import * as MailComposer from 'expo-mail-composer';

interface FeedbackModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function FeedbackModal({ visible, onClose }: FeedbackModalProps) {
  const [feedback, setFeedback] = useState('');

  const getDeviceInfo = () => {
    return `
    
-----------------------------------
Device: ${Device.modelName || 'Unknown'}
OS: ${Device.osName || Platform.OS} ${Device.osVersion || 'Unknown'}
-----------------------------------`;
  };

  const handleSend = async () => {
    if (!feedback.trim()) {
      Alert.alert('Empty Feedback', 'Please enter some feedback before sending.');
      return;
    }

    const subject = 'FitPlanner App Feedback';
    const body = feedback + getDeviceInfo();
    const recipient = 'RLm4a1@hotmail.com';

    try {
      const isAvailable = await MailComposer.isAvailableAsync();

      if (isAvailable) {
        await MailComposer.composeAsync({
          recipients: [recipient],
          subject: subject,
          body: body,
        });
        setFeedback('');
        onClose();
      } else {
        // Fallback to Linking if MailComposer is not available
        const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        const canOpen = await Linking.canOpenURL(mailtoUrl);
        
        if (canOpen) {
          await Linking.openURL(mailtoUrl);
          setFeedback('');
          onClose();
        } else {
          Alert.alert('Error', 'No email app found. Please set up an email account.');
        }
      }
    } catch (error) {
      console.error('Error sending feedback:', error);
      Alert.alert('Error', 'An error occurred while trying to open email client.');
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Send Feedback</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.subtitle}>
            Have suggestions or found a bug? Let us know!
          </Text>

          <TextInput
            style={styles.input}
            value={feedback}
            onChangeText={setFeedback}
            placeholder="Type your feedback here..."
            placeholderTextColor="#666"
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />

          <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
            <Ionicons name="mail-outline" size={20} color="#121212" />
            <Text style={styles.sendButtonText}>Send via Email</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    borderWidth: 1,
    borderColor: '#333',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    color: '#999',
    fontSize: 14,
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#121212',
    borderRadius: 12,
    padding: 14,
    color: '#FFFFFF',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
    minHeight: 120,
    marginBottom: 20,
  },
  sendButton: {
    backgroundColor: '#4ECDC4',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  sendButtonText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
