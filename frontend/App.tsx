
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Alert,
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

  // Styrer om formularen til en ny lejr skal vises.
  const [showCampForm, setShowCampForm] = useState(false);

  // Gemmer navnet på den lejr, brugeren er ved at oprette.
  const [campName, setCampName] = useState('');

  // Gemmer lejrens startdato og slutdato som tekst.
  const [campStartDate, setCampStartDate] = useState('');

  // Gemmer lejrens slutdato som tekst.
  const [campEndDate, setCampEndDate] = useState('');
  
  // Gemmer alle oprettede lejre i en liste.
  const [camps, setCamps] = useState<
    {id: number; name: string; startDate: string; endDate: string}[]>
  ([]);

  // Gemmer ID'et på den lejr, der redigeres.
  // null betyder, at vi ikke er i gang med at redigere.
  const [editingCampId, setEditingCampId] = useState<number | null>(null);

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
    // Åbner formularen med oplysningerne fra den valgte lejr.
  function editCamp(camp: {
    id: number;
    name: string;
    startDate: string;
    endDate: string;
  }) {
    // Husker hvilken lejr der skal ændres.
    setEditingCampId(camp.id);

    // Indsætter lejrens nuværende oplysninger i formularen.
    setCampName(camp.name);
    setCampStartDate(camp.startDate);
    setCampEndDate(camp.endDate);

    // Åbner formularen.
    setShowCampForm(true);
  }
  // Spørger brugeren, før en lejr slettes.
function deleteCamp(campId: number) {
  Alert.alert(
    'Slet lejr',
    'Er du sikker på, at du vil slette denne lejr?',
    [
      {
        // Brugeren kan fortryde sletningen.
        text: 'Annuller',
        style: 'cancel',
      },
      {
        // Sletter lejren, hvis brugeren bekræfter.
        text: 'Slet',
        style: 'destructive',
        onPress: () => {
          setCamps((currentCamps) =>
            currentCamps.filter((camp) => camp.id !== campId)
          );

          // Giver besked, hvis den slettede lejr var under redigering.
          if (editingCampId === campId) {
            setEditingCampId(null);
            setShowCampForm(false);
            setCampName('');
            setCampStartDate('');
            setCampEndDate('');
          }
        },
      },
    ]
  );
}
  // Kontrollerer oplysningerne og gemmer en ny lejr.
// Gemmer en ny lejr eller opdaterer en eksisterende lejr.
  function saveCamp() {
    // Kontrollerer at alle felter er udfyldt.
    if (
      campName.trim() === '' ||
      campStartDate.trim() === '' ||
      campEndDate.trim() === ''
    ) {
      alert('Udfyld venligst lejrens navn, startdato og slutdato.');
      return;
    }

    if (editingCampId !== null) {
      // Opdaterer den lejr, som brugeren er i gang med at redigere.
      setCamps((currentCamps) =>
        currentCamps.map((camp) =>
          camp.id === editingCampId
            ? {
                ...camp,
                name: campName.trim(),
                startDate: campStartDate.trim(),
                endDate: campEndDate.trim(),
              }
            : camp
        )
      );

      alert('Lejren er blevet opdateret!');
    } else {
      // Opretter en helt ny lejr.
      setCamps((currentCamps) => [
        ...currentCamps,
        {
          id: Date.now(),
          name: campName.trim(),
          startDate: campStartDate.trim(),
          endDate: campEndDate.trim(),
        },
      ]);

      alert('Lejren er blevet oprettet!');
    }

    // Rydder formularens felter.
    setCampName('');
    setCampStartDate('');
    setCampEndDate('');

    // Nulstiller redigeringstilstanden.
    setEditingCampId(null);

    // Lukker formularen.
    setShowCampForm(false);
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

           {/* Viser en besked, hvis der endnu ikke er oprettet lejre. */}
            {camps.length === 0 ? (
              <Text style={styles.emptyText}>
                Du har endnu ikke oprettet nogen lejre.
              </Text>
            ) : (
              // Gennemløber listen og viser hvert oprettet lejrkort.
              camps.map((camp) => (
                <View key={camp.id} style={styles.campCard}>
                  <Text style={styles.campName}>{camp.name}</Text>

                  <Text style={styles.campDate}>
                    Fra: {camp.startDate}
                  </Text>

                  {/* Åbner formularen med den valgte lejrs oplysninger. */}
                  <TouchableOpacity
                    style={styles.createButton}
                    onPress={() => deleteCamp(camp.id)}
                  >
                    <Text style={styles.createButtonText}>Slet lejr</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}


            {/* Formularen vises kun, når brugeren trykker på Opret ny lejr. */}
            {showCampForm && (
              <View style={styles.campForm}>
                <Text style={styles.selectedHeading}>
                  {editingCampId  !==null ? 'Rediger lejr' : 'Opret ny lejr'}
                </Text>

                {/* Felt til lejrens navn. */}
                <Text style={styles.formLabel}>Lejrens navn</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Skriv lejrens navn"
                  value={campName}
                  onChangeText={setCampName}
                />

                {/* Felt til lejrens startdato. */}
                <Text style={styles.formLabel}>Startdato</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="DD-MM-ÅÅÅÅ"
                  value={campStartDate}
                  onChangeText={setCampStartDate}
                />

                {/* Felt til lejrens slutdato. */}
                <Text style={styles.formLabel}>Slutdato</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="DD-MM-ÅÅÅÅ"
                  value={campEndDate}
                  onChangeText={setCampEndDate}
                />

                <TouchableOpacity
                  style={styles.createButton}
                  onPress={saveCamp}
                >
                  <Text style={styles.createButtonText}>
                    {editingCampId !== null ? 'Opdater lejr' : 'Gem lejr'}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setShowCampForm(false)}
                >
                  <Text style={styles.cancelButtonText}>Annuller</Text>
                </TouchableOpacity>
              </View>
            )}

          </View>
          {/* Knap til at starte oprettelsen af en ny lejr. */}
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => setShowCampForm(true)}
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
    // Design af formularen til oprettelse af lejre.
  campForm: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#F4F6F4',
    borderRadius: 12,
  },

  // Overskrifter over formularens felter.
  formLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#173D2A',
    marginTop: 15,
    marginBottom: 6,
  },

  // Udseende af tekstfelterne.
  formInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D5DED7',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
  },

  // Knappen til at annullere oprettelsen.
  cancelButton: {
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },

  cancelButtonText: {
    color: '#65736A',
    fontSize: 15,
    fontWeight: '600',
  },
  // Udseendet af hvert oprettet lejrkort.
  campCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 15,
    marginTop: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#176B3A',
  },

  // Lejrens navn.
  campName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#173D2A',
    marginBottom: 8,
  },

  // Lejrens start- og slutdato.
  campDate: {
    fontSize: 14,
    color: '#65736A',
    marginTop: 3,
  },
  // Udseendet af sletteknappen.
  deleteButton: {
    backgroundColor: '#FCE8E8',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },

  // Teksten på sletteknappen.
  deleteButtonText: {
    color: '#B42318',
    fontSize: 16,
    fontWeight: 'bold',
  }
});
