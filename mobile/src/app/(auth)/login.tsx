import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import { Colors } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuthStore();
  const colors = Colors.light;

  const handleLogin = async () => {
    if (!email || !password) return alert('Please enter email and password');
    
    setLoading(true);
    try {
      const res = await axios.post(`${process.env.EXPO_PUBLIC_API_URL}/auth/login`, { email, password });
      
      if (res.data.success) {
        await login(res.data.user, res.data.token);
        router.replace('/');
      }
    } catch (error: any) {
      if (error.response?.data?.unverified) {
        alert(error.response.data.message);
        router.push({ pathname: '/(auth)/verify', params: { email } });
      } else {
        alert(error.response?.data?.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Image source={require('@/assets/images/Peptides.png')} style={styles.logo} resizeMode="contain" />
        <Text style={[styles.title, { color: colors.primary }]}>Welcome Back</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Log in to access your dashboard</Text>

        <TextInput
          style={styles.input}
          placeholder="Email Address"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity 
          style={styles.forgotPasswordContainer} 
          onPress={() => router.push('/(auth)/forgot-password')}
        >
          <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.btn, { backgroundColor: colors.primary }]} 
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Log In</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/(auth)/register')} style={styles.linkContainer}>
          <Text style={styles.linkText}>Don't have an account? <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Register</Text></Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  logo: { width: 200, height: 60, alignSelf: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 32 },
  input: { backgroundColor: '#F0F0F3', borderRadius: 12, padding: 16, marginBottom: 16, fontSize: 16 },
  btn: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  forgotPasswordContainer: { alignSelf: 'flex-end', marginBottom: 16, marginTop: -8 },
  forgotPasswordText: { color: '#3b82f6', fontSize: 14, fontWeight: '500' },
  linkContainer: { marginTop: 24, alignItems: 'center' },
  linkText: { color: '#60646C', fontSize: 15 },
});
