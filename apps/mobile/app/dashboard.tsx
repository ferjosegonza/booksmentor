import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001';

interface Subscription {
  id: number;
  libro: { titulo: string; autor: string };
  estado: { nombre: string };
  porcentaje_avance: number;
}

interface Delivery {
  id: number;
  fecha_envio: string;
  contenido: string;
  idioma: { nombre: string };
  ensenanza: { libro: { titulo: string } };
}

export default function DashboardScreen() {
  const router = useRouter();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      router.replace('/auth/login');
      return;
    }

    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [subscriptionsResponse, deliveriesResponse] = await Promise.all([
        fetch(`${API_URL}/api/subscriptions`, { headers }),
        fetch(`${API_URL}/api/deliveries/history`, { headers }),
      ]);

      if (subscriptionsResponse.status === 401 || deliveriesResponse.status === 401) {
        await AsyncStorage.multiRemove(['token', 'user']);
        router.replace('/auth/login');
        return;
      }

      if (!subscriptionsResponse.ok || !deliveriesResponse.ok) {
        throw new Error('No se pudieron cargar tus datos.');
      }

      setSubscriptions(await subscriptionsResponse.json());
      setDeliveries(await deliveriesResponse.json());
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useFocusEffect(useCallback(() => {
    loadDashboard();
  }, [loadDashboard]));

  const logout = async () => {
    await AsyncStorage.multiRemove(['token', 'user']);
    router.replace('/');
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#0ea5e9" /></View>;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mis lecturas</Text>
        <TouchableOpacity onPress={logout}><Text style={styles.link}>Cerrar sesión</Text></TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.primaryButton} onPress={() => router.push('/books/search')}>
        <Text style={styles.primaryButtonText}>Buscar libros</Text>
      </TouchableOpacity>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.heading}>Mis suscripciones</Text>
      {subscriptions.length === 0 ? <Text style={styles.muted}>Todavía no tienes suscripciones.</Text> : null}
      {subscriptions.map((subscription) => (
        <View key={subscription.id} style={styles.card}>
          <Text style={styles.cardTitle}>{subscription.libro.titulo}</Text>
          <Text style={styles.muted}>{subscription.libro.autor}</Text>
          <Text style={styles.muted}>{subscription.estado.nombre} · {Math.round(subscription.porcentaje_avance)}%</Text>
        </View>
      ))}

      <Text style={styles.heading}>Enseñanzas recibidas</Text>
      {deliveries.length === 0 ? <Text style={styles.muted}>Todavía no tienes enseñanzas disponibles.</Text> : null}
      {deliveries.map((delivery) => (
        <View key={delivery.id} style={styles.card}>
          <Text style={styles.cardTitle}>{delivery.ensenanza.libro.titulo}</Text>
          <Text style={styles.muted}>{delivery.idioma.nombre} · {new Date(delivery.fecha_envio).toLocaleDateString()}</Text>
          <Text style={styles.body}>{delivery.contenido}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { padding: 20, backgroundColor: '#f0f9ff', flexGrow: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 26, fontWeight: '700', color: '#1e3a8a' },
  heading: { fontSize: 20, fontWeight: '700', color: '#1e3a8a', marginTop: 28, marginBottom: 12 },
  link: { color: '#0ea5e9', fontWeight: '600' },
  primaryButton: { backgroundColor: '#0ea5e9', padding: 14, borderRadius: 10, alignItems: 'center' },
  primaryButtonText: { color: 'white', fontWeight: '700' },
  card: { backgroundColor: 'white', padding: 16, borderRadius: 10, marginBottom: 12 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#1e293b', marginBottom: 4 },
  muted: { color: '#64748b', marginTop: 4 },
  body: { color: '#334155', marginTop: 12, lineHeight: 22 },
  error: { color: '#b91c1c', marginTop: 16 },
});
