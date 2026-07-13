import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import { Colors } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function ForgotPasswordScreen() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const colors = Colors.light;

  const handleRequestOtp = async () => {
    if (!email) return alert('Please enter your email address');
    
    setLoading(true);
    try {
      const res = await axios.post(`${process.env.EXPO_PUBLIC_API_URL}/auth/forgot-password`, { email });
      if (res.data.success) {
        alert(res.data.message);
        setStep(2);
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to request OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!otp || !newPassword) return alert('Please enter the OTP and your new password');
    
    setLoading(true);
    try {
      const res = await axios.post(`${process.env.EXPO_PUBLIC_API_URL}/auth/reset-password`, { 
        email, 
        otp, 
        newPassword 
      });
      if (res.data.success) {
        alert(res.data.message);
        router.replace('/(auth)/login');
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </TouchableOpacity>

      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.primary }]}>Reset Password</Text>
        
        {step === 1 ? (
          <>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Enter your email address to receive a password reset OTP.
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TouchableOpacity 
              style={[styles.btn, { backgroundColor: colors.primary }]} 
              onPress={handleRequestOtp}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Send OTP</Text>}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              We've sent an OTP to {email}. Enter it below along with your new password.
            </Text>

            <TextInput
              style={styles.input}
              placeholder="6-Digit OTP"
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
            />

            <TextInput
              style={styles.input}
              placeholder="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />

            <TouchableOpacity 
              style={[styles.btn, { backgroundColor: colors.primary }]} 
              onPress={handleResetPassword}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Reset Password</Text>}
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  backBtn: { padding: 16 },
  content: { flex: 1, padding: 24, paddingTop: 40 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 32, lineHeight: 22 },
  input: { backgroundColor: '#F0F0F3', borderRadius: 12, padding: 16, marginBottom: 16, fontSize: 16 },
  btn: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
