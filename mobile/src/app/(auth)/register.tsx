import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import { Colors } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function RegisterScreen() {
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const colors = Colors.light;

  const handleRegister = async () => {
    if (!formData.name || !formData.email || !formData.phone || !formData.password) {
      return alert('All fields are required');
    }
    if (formData.password.length < 12) {
      return alert('Please use a password with at least 12 characters.');
    }
    
    setLoading(true);
    try {
      const res = await axios.post(`${process.env.EXPO_PUBLIC_API_URL}/auth/register`, formData);
      if (res.data.success) {
        alert(res.data.message);
        router.push({ pathname: '/(auth)/verify', params: { email: formData.email } });
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>Create Account</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Sign up to get started</Text>

        <TextInput style={styles.input} placeholder="Full Name" value={formData.name} onChangeText={t => setFormData({...formData, name: t})} />
        <TextInput style={styles.input} placeholder="Email Address" value={formData.email} onChangeText={t => setFormData({...formData, email: t})} keyboardType="email-address" autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="Phone Number" value={formData.phone} onChangeText={t => setFormData({...formData, phone: t})} keyboardType="phone-pad" />
        <TextInput style={styles.input} placeholder="Password (12+ characters)" value={formData.password} onChangeText={t => setFormData({...formData, password: t})} secureTextEntry maxLength={128} />

        <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Register</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/(auth)/login')} style={styles.linkContainer}>
          <Text style={styles.linkText}>Already have an account? <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Log In</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10 },
  backBtn: { marginRight: 15 },
  headerTitle: { fontSize: 24, fontWeight: 'bold' },
  content: { padding: 24 },
  subtitle: { fontSize: 16, marginBottom: 24 },
  input: { backgroundColor: '#F0F0F3', borderRadius: 12, padding: 16, marginBottom: 16, fontSize: 16 },
  btn: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  linkContainer: { marginTop: 24, alignItems: 'center' },
  linkText: { color: '#60646C', fontSize: 15 },
});
