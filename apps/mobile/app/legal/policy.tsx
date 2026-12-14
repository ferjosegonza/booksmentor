import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';

export default function UsagePolicyScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Link href="/auth/register" style={styles.link}>← Volver al registro</Link>
      <Text style={styles.title}>Política de Uso de BookMentor</Text>
      <Text style={styles.muted}>Versión 1.0</Text>
      <View style={styles.section}>
        <Text style={styles.heading}>Contenido generado por IA</Text>
        <Text style={styles.body}>
          Las enseñanzas y traducciones pueden contener errores o interpretaciones inexactas.
          El contenido generado queda sujeto a revisión antes de estar disponible. BookMentor
          no reproduce ni almacena texto protegido de los libros.
        </Text>
        <Text style={styles.heading}>Uso responsable</Text>
        <Text style={styles.body}>
          El contenido es informativo y educativo; no sustituye asesoramiento médico,
          psicológico, financiero, legal ni profesional. Verifica la información importante
          y consulta a profesionales calificados cuando sea necesario.
        </Text>
        <Text style={styles.heading}>Propiedad intelectual y datos</Text>
        <Text style={styles.body}>
          Utiliza el contenido para fines personales y educativos y respeta los derechos de
          autor. BookMentor procesa los datos necesarios para prestar el servicio; no
          introduzcas información sensible en solicitudes de IA.
        </Text>
        <Text style={styles.heading}>Disponibilidad</Text>
        <Text style={styles.body}>
          Los límites y funciones pueden cambiar. En esta versión, los pagos y los envíos
          por correo están deshabilitados. Este texto no reemplaza una revisión legal
          profesional.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 22, backgroundColor: '#f0f9ff', flexGrow: 1 },
  link: { color: '#0ea5e9', fontWeight: '600', marginTop: 10 },
  title: { color: '#1e3a8a', fontSize: 26, fontWeight: '700', marginTop: 28 },
  muted: { color: '#64748b', marginTop: 8 },
  section: { backgroundColor: 'white', borderRadius: 10, padding: 18, marginTop: 24 },
  heading: { color: '#1e293b', fontSize: 18, fontWeight: '700', marginTop: 18 },
  body: { color: '#334155', fontSize: 15, lineHeight: 23, marginTop: 8 },
});
