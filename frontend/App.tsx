
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';

// Menuens punkter på appens forside.
const menuItems = [
  { icon: '📅', title: 'Kalender', description: 'Se lejre og aktiviteter' },
  { icon: '🏕️', title: 'Lejre', description: 'Opret og planlæg lejre' },
  { icon: '🎯', title: 'Aktiviteter', description: 'Planlæg dagens program' },
  { icon: '👥', title: 'Ledere', description: 'Se ledere og grupper' },
  { icon: '⚙️', title: 'Indstillinger', description: 'App og brugerindstillinger' },
];

// Danske navne på årets måneder.
const monthNames = [
  'Januar', 'Februar', 'Marts', 'April', 'Maj', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'December',
];

// Ugedagene vises med mandag som første dag.
const weekdays = ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn'];

// Omdanner en dato til eksempelvis "12. November 2026".
function formatDate(date: Date) {
  return `${date.getDate()}. ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
}

export default function App() {
  // Henter dags dato fra telefonen.
  const today = new Date();

  // Holder styr på hvilken side brugeren har åbnet.
  // Mulige værdier er 'home', 'calendar' og 'camps'.
  const [screen, setScreen] = useState('home');

  // Gemmer den måned og det år, kalenderen viser.
  const [month, setMonth] = useState(today.getMonth());
  const [year, setYear] = useState(today.getFullYear());

  // Gemmer den dato, brugeren har valgt i kalenderen.
  const [selectedDate, setSelectedDate] = useState(today);

  // Beregner hvilken ugedag månedens første dag falder på.
  // JavaScript bruger søndag som dag 0, så vi tilpasser til mandag.
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;

  // Beregner hvor mange dage der er i den viste måned.
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Opretter kalenderens felter, inklusive tomme felter før månedens første dag.
  const calendarCells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  // Skifter til forrige eller næste måned.
  function changeMonth(direction: number) {
    const next = new Date(year, month + direction, 1);
    setMonth(next.getMonth());
    setYear(next.getFullYear());
  }

  // Undersøger om en dag er dags dato.
  function isToday(day: number) {
    return (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    );
  }

  // Undersøger om en dag er den dato, brugeren har valgt.
  function isSelected(day: number) {
    return (
      day === selectedDate.getDate() &&
      month === selectedDate.getMonth() &&
      year === selectedDate.getFullYear()
    );
  }

  // Appens visuelle indhold begynder her.
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      {/* Appens grønne top med logo og undertitel. */}
      <View style={styles.header}>
        <Text style={styles.logo}>FDF</Text>
        <Text style={styles.headerSubtitle}>PLANLÆGGER</Text>
      </View>

      {/* Viser forsiden, hvis brugeren har valgt home. */}
      {screen === 'home' ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.welcome}>Velkommen!</Text>

          <Text style={styles.subtitle}>
            Her kan du planlægge og holde styr på FDF's lejre og aktiviteter.
          </Text>

          <Text style={styles.sectionTitle}>HOVEDMENU</Text>

          {/* Gennemløber menuen og opretter et kort for hvert menupunkt. */}
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.title}
              style={styles.menuCard}
              onPress={() => {
                // Åbner kalenderen.
                if (item.title === 'Kalender') {
                  setScreen('calendar');
                }
                // Åbner lejrsiden.
                else if (item.title === 'Lejre') {
                  setScreen('camps');
                }
                // De øvrige sider bygges senere.
                else {
                  alert(`${item.title} bygger vi i næste trin.`);
                }
              }}
            >
              <Text style={styles.menuIcon}>{item.icon}</Text>

              <View style={styles.menuText}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuDescription}>{item.description}</Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

      ) : screen === 'calendar' ? (

        // Kalenderens side.
        <ScrollView contentContainerStyle={styles.content}>
          <TouchableOpacity onPress={() => setScreen('home')}>
            <Text style={styles.backButton}>‹ Tilbage til hovedmenu</Text>
          </TouchableOpacity>

          <Text style={styles.welcome}>Kalender</Text>

          <Text style={styles.subtitle}>
            Vælg en dato for at se dagens planlægning.
          </Text>

          {/* Kalenderens hvide kort med måned og datoer. */}
          <View style={styles.calendarCard}>
            <View style={styles.monthHeader}>
              {/* Går en måned tilbage. */}
              <TouchableOpacity onPress={() => changeMonth(-1)}>
                <Text style={styles.monthArrow}>‹</Text>
              </TouchableOpacity>

              <Text style={styles.monthTitle}>
                {monthNames[month]} {year}
              </Text>

              {/* Går en måned frem. */}
              <TouchableOpacity onPress={() => changeMonth(1)}>
                <Text style={styles.monthArrow}>›</Text>
              </TouchableOpacity>
            </View>

            {/* Viser ugedagene øverst i kalenderen. */}
            <View style={styles.calendarGrid}>
              {weekdays.map((day) => (
                <View key={day} style={styles.dayCell}>
                  <Text style={styles.weekday}>{day}</Text>
                </View>
              ))}

              {/* Viser alle datoerne i den valgte måned. */}
              {calendarCells.map((day, index) => (
                <View key={index} style={styles.dayCell}>
                  {day === null ? null : (
                    <TouchableOpacity
                      style={[
                        styles.dateButton,
                        isToday(day) && styles.todayButton,
                        isSelected(day) && styles.selectedButton,
                      ]}
                      onPress={() =>
                        setSelectedDate(new Date(year, month, day))
                      }
                    >
                      <Text
                        style={[
                          styles.dateText,
                          isToday(day) && styles.todayText,
                          isSelected(day) && styles.selectedText,
                        ]}
                      >
                        {day}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </View>

          {/* Viser oplysninger om den valgte dato. */}
          <View style={styles.selectedCard}>
            <Text style={styles.selectedHeading}>Valgt dato</Text>

            <Text style={styles.selectedDate}>
              {formatDate(selectedDate)}
            </Text>

            <Text style={styles.emptyText}>
              Der er endnu ikke oprettet aktiviteter eller lejre på denne dato.
            </Text>
          </View>
        </ScrollView>

      ) : (

        // Lejrens side vises, når brugeren vælger Lejre.
        <ScrollView contentContainerStyle={styles.content}>
          <TouchableOpacity onPress={() => setScreen('home')}>
            <Text style={styles.backButton}>‹ Tilbage til hovedmenu</Text>
          </TouchableOpacity>

          <Text style={styles.welcome}>Lejre</Text>

          <Text style={styles.subtitle}>
            Her kan du oprette og planlægge FDF-lejre.
          </Text>

          <View style={styles.selectedCard}>
            <Text style={styles.selectedHeading}>Dine lejre</Text>

            <Text style={styles.emptyText}>
              Du har endnu ikke oprettet nogen lejre.
            </Text>
          </View>
          {/* Knap til at starte oprettelsen af en ny lejr. */}
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => alert('Her åbner vi formularen til en ny lejr.')}
          >
            <Text style={styles.createButtonText}>+ Opret ny lejr</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F6F4' },
  header: {
    backgroundColor: '#0871b8',
    paddingTop: 25,
    paddingBottom: 22,
    alignItems: 'center',
  },
  logo: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: 'bold',
    letterSpacing: 5,
  },
  headerSubtitle: {
    color: '#FFFFFF',
    fontSize: 12,
    letterSpacing: 3,
    marginTop: 4,
  },
  content: { padding: 20, paddingBottom: 40 },
  welcome: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#173D2A',
    marginTop: 10,
  },
  subtitle: {
    fontSize: 15,
    color: '#65736A',
    lineHeight: 23,
    marginTop: 8,
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#718078',
    letterSpacing: 2,
    marginBottom: 12,
  },
  menuCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
  },
  menuIcon: { fontSize: 29, marginRight: 16 },
  menuText: { flex: 1 },
  menuTitle: { fontSize: 17, fontWeight: 'bold', color: '#173D2A' },
  menuDescription: { fontSize: 13, color: '#718078', marginTop: 4 },
  arrow: { fontSize: 28, color: '#176B3A' },
  backButton: {
    fontSize: 16,
    color: '#176B3A',
    fontWeight: '600',
    marginBottom: 15,
  },
  calendarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    elevation: 2,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  monthTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#173D2A',
  },
  monthArrow: {
    fontSize: 32,
    color: '#176B3A',
    paddingHorizontal: 12,
  },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.2857%',
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weekday: { fontSize: 12, fontWeight: 'bold', color: '#718078' },
  dateButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateText: { fontSize: 15, color: '#26382D' },
  todayButton: { borderWidth: 1, borderColor: '#176B3A' },
  todayText: { color: '#176B3A', fontWeight: 'bold' },
  selectedButton: { backgroundColor: '#176B3A' },
  selectedText: { color: '#FFFFFF', fontWeight: 'bold' },
  selectedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginTop: 18,
  },
  selectedHeading: {
    fontSize: 13,
    color: '#718078',
    fontWeight: 'bold',
  },
  selectedDate: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#173D2A',
    marginTop: 6,
  },
  emptyText: {
    color: '#718078',
    fontSize: 14,
    marginTop: 12,
    lineHeight: 21,
  },
  createButton: {
    backgroundColor: '#176B3A',
    borderRadius: 20,
    padding: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
