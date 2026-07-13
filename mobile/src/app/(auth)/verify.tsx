import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import { Colors } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/useAuthStore';

export default function VerifyScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuthStore();
  const colors = Colors.light;

  const handleVerify = async () => {
    if (!otp) return alert('Please enter OTP');
    
    setLoading(true);
    try {
      const res = await axios.post(`${process.env.EXPO_PUBLIC_API_URL}/auth/verify`, { email, otp });
      if (res.data.success) {
        await login(res.data.user, res.data.token);
        router.replace('/');
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      await axios.post(`${process.env.EXPO_PUBLIC_API_URL}/auth/resend-otp`, { email });
      alert('OTP Resent');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to resend OTP');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>Verify Email</Text>
      </View>

      <View style={styles.content}>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>We sent an OTP to {email}</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter 6-digit OTP"
          value={otp}
          onChangeText={setOtp}
          keyboardType="number-pad"
          maxLength={6}
        />

        <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]} onPress={handleVerify} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Verify & Login</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={handleResend} style={styles.linkContainer}>
          <Text style={styles.linkText}>Didn't receive code? <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Resend</Text></Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10 },
  backBtn: { marginRight: 15 },
  headerTitle: { fontSize: 24, fontWeight: 'bold' },
  content: { padding: 24, flex: 1, justifyContent: 'center' },
  subtitle: { fontSize: 16, marginBottom: 32, textAlign: 'center' },
  input: { backgroundColor: '#F0F0F3', borderRadius: 12, padding: 16, marginBottom: 24, fontSize: 24, letterSpacing: 8, textAlign: 'center', fontWeight: 'bold' },
  btn: { padding: 16, borderRadius: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  linkContainer: { marginTop: 24, alignItems: 'center' },
  linkText: { color: '#60646C', fontSize: 15 },
});
