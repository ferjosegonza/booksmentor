import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001';

interface Book {
  id: number | string;
  type: 'local' | 'google';
  title: string;
  author: string;
  year?: number | null;
  googleBooksId?: string;
}

interface Language {
  id: number;
  nombre: string;
}

export default function BookSearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [books, setBooks] = useState<Book[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [selectedLanguages, setSelectedLanguages] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('token').then((token) => {
      if (!token) router.replace('/auth/login');
    });
  }, [router]);

  const search = async () => {
    if (!query.trim()) return;
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      router.replace('/auth/login');
      return;
    }

    setLoading(true);
    try {
      const [bookResponse, languageResponse] = await Promise.all([
        fetch(`${API_URL}/api/books/search?q=${encodeURIComponent(query)}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/subscriptions/languages`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (!bookResponse.ok || !languageResponse.ok) throw new Error('No se pudo completar la búsqueda.');
      setBooks(await bookResponse.json());
      setLanguages(await languageResponse.json());
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  };

  const subscribe = async () => {
    if (!selectedBook || (selectedBook.type === 'local' && selectedLanguages.length === 0)) return;
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      router.replace('/auth/login');
      return;
    }

    setLoading(true);
    try {
      let bookId = selectedBook.id;
      if (selectedBook.type === 'google') {
        const createResponse = await fetch(`${API_URL}/api/books/create-from-google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ googleBooksId: selectedBook.googleBooksId }),
        });
        if (!createResponse.ok) throw new Error('No se pudo solicitar el libro.');
        const createdBook = await createResponse.json();
        if (createdBook.estado !== 'aprobado') {
          Alert.alert(
            'Libro solicitado',
            'El libro se agregó para revisión. Podrás suscribirte cuando el equipo apruebe sus enseñanzas.',
            [{ text: 'OK', onPress: () => router.back() }],
          );
          return;
        }

        setSelectedBook({ ...selectedBook, type: 'local', id: createdBook.id });
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_URL}/api/subscriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ bookId: Number(bookId), idiomaIds: selectedLanguages }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(Array.isArray(result.message) ? result.message.join(' ') : result.message || 'No se pudo crear la suscripción.');
      }
      router.back();
    } catch (error) {
      Alert.alert('No se pudo completar', error instanceof Error ? error.message : 'Error de conexión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity onPress={() => router.back()}><Text style={styles.link}>← Volver</Text></TouchableOpacity>
      <Text style={styles.title}>Buscar libros</Text>
      <TextInput
        style={styles.input}
        placeholder="Título o autor"
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={search}
        returnKeyType="search"
      />
      <TouchableOpacity style={styles.primaryButton} onPress={search} disabled={loading}>
        {loading ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>Buscar</Text>}
      </TouchableOpacity>
      {books.map((book) => (
        <TouchableOpacity
          key={`${book.type}-${book.id}`}
          style={[styles.card, selectedBook?.id === book.id && styles.selected]}
          onPress={() => {
            setSelectedBook(book);
            setSelectedLanguages([]);
          }}
        >
          <Text style={styles.cardTitle}>{book.title}</Text>
          <Text style={styles.muted}>{book.author}{book.year ? ` · ${book.year}` : ''}</Text>
          <Text style={styles.muted}>{book.type === 'local' ? 'Disponible en el catálogo' : 'Nuevo: requiere revisión'}</Text>
        </TouchableOpacity>
      ))}
      {selectedBook ? (
        <View>
          <Text style={styles.heading}>{selectedBook.type === 'google' ? 'Solicitar revisión del libro' : 'Elige un idioma'}</Text>
          {languages.map((language) => {
            const selected = selectedLanguages.includes(language.id);
            return (
              <TouchableOpacity
                key={language.id}
                style={styles.language}
                onPress={() => setSelectedLanguages((current) =>
                  selected ? current.filter((id) => id !== language.id) : [...current, language.id],
                )}
              >
                <Text style={styles.cardTitle}>{selected ? '✓ ' : ''}{language.nombre}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={subscribe}
            disabled={loading || selectedLanguages.length === 0}
          >
            <Text style={styles.buttonText}>
              Suscribirse
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#f0f9ff', flexGrow: 1 },
  title: { fontSize: 26, fontWeight: '700', color: '#1e3a8a', marginVertical: 20 },
  heading: { fontSize: 19, fontWeight: '700', color: '#1e3a8a', marginVertical: 16 },
  link: { color: '#0ea5e9', fontWeight: '600', marginTop: 12 },
  input: { height: 50, backgroundColor: 'white', borderRadius: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: '#cbd5e1', marginBottom: 12 },
  primaryButton: { minHeight: 48, backgroundColor: '#0ea5e9', borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  buttonText: { color: 'white', fontWeight: '700' },
  card: { backgroundColor: 'white', padding: 16, borderRadius: 10, marginBottom: 12 },
  selected: { borderWidth: 2, borderColor: '#0ea5e9' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  muted: { color: '#64748b', marginTop: 6 },
  language: { backgroundColor: 'white', padding: 14, borderRadius: 8, marginBottom: 8 },
});
