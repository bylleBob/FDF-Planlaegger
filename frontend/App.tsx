
import { StatusBar } from 'expo-status-bar';
import { useState, useEffect } from 'react';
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
import DateTimePicker from '@react-native-community/datetimepicker';

// Menuens punkter på appens forside.
const menuItems = [
  { icon: '📅', title: 'Kalender', description: 'Se lejre og aktiviteter' },
  { icon: '🏕️', title: 'Lejre', description: 'Opret og planlæg lejre' },
  { icon: '🎯', title: 'Aktiviteter', description: 'Planlæg dagens program' },
  { icon: '👥', title: 'Ledere', description: 'Se ledere og grupper' },
  { icon: '🕒', title: 'Vagtplan', description: 'Opret og planlæg vagter' },
  { icon: '⚙️', title: 'Indstillinger', description: 'App og brugerindstillinger' },
];

// Danske navne på årets måneder.
const monthNames = [
  'Januar', 'Februar', 'Marts', 'April', 'Maj', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'December',
];



// Ugedagene vises med mandag som første dag.
const weekdays = ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn'];

// Alle hold, som kan have deltagere på en lejr.
const participantGroups = [
  '1. Puslinge',
  '2. Puslinge',
  '1. Tumlinge',
  '2. Tumlinge',
  '1. Pilte',
  '2. Pilte',
  '1. Væbnere',
  '2. Væbnere',
  '1. Seniorvæbnere',
  '2. Seniorvæbnere',
  'Tambourkorps',
  'Numlinge',
  'Seniorer',
  'K nørden',
  'K Krea',
] as const;

// Definerer, hvordan deltagerantallet gemmes for hvert hold.
type ParticipantGroup = (typeof participantGroups)[number];
type ParticipantCounts = Record<ParticipantGroup, string>;

// Starter med nul deltagere på alle hold.
const emptyParticipantCounts: ParticipantCounts = {
  '1. Puslinge': '0',
  '2. Puslinge': '0',
  '1. Tumlinge': '0',
  '2. Tumlinge': '0',
  '1. Pilte': '0',
  '2. Pilte': '0',
  '1. Væbnere': '0',
  '2. Væbnere': '0',
  '1. Seniorvæbnere': '0',
  '2. Seniorvæbnere': '0',
  Tambourkorps: '0',
  Numlinge: '0',
  Seniorer: '0',
  'K nørden': '0',
  'K Krea': '0',
};

// Omdanner en dato til eksempelvis "12. November 2026".
function formatDate(date: Date) {
  return `${date.getDate()}. ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
}

// Omdanner en dato til eksempelvis "12-11-2026".
export default function App() {

  // Adressen til backend-serveren
  const API_URL = 'http://192.168.1.131:3000';

  // Gemmer grupperne fra databasen.
  const [groups, setGroups] = useState<any[]>([]);

  // Gemmer den gruppe, brugeren har valgt.
  const [selectedGroup, setSelectedGroup] = useState('');

  // Gemmer ID'et på den valgte gruppe.
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);


  // Gemmer lederne fra den valgte gruppe.
  const [leaders, setLeaders] = useState<any[]>([]);

  // Gemmer alle ledere fra databasen.
  const [allLeaders, setAllLeaders] = useState<any[]>([]);

  // Gemmer den leder, der vises i lederoversigten.
  const [selectedLeader, setSelectedLeader] = useState<any>(null);

  // Gemmer navnet på den nye leder, brugeren er ved at oprette.
  const [newLeaderName, setNewLeaderName] = useState('');

// Henter grupperne fra databasen.
useEffect(() => {
  const hentGrupper = async () => {
    try {
      const response = await fetch(`${API_URL}/groups`);
      const data = await response.json();

      console.log('Data fra backend:', data);

      setGroups(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Fejl ved hentning af grupper:', error);
    }
  };

  hentGrupper();
}, []);

  // Henter lederne fra den valgte gruppe.
  useEffect(() => {
    const hentLedere = async () => {
      if (!selectedGroup) return;

      try {
        const gruppe = groups.find(g => g.Name === selectedGroup);

        if (!gruppe) return;

        const response = await fetch(
          `${API_URL}/groups/${gruppe.GroupId}/leaders`
        );

        const data = await response.json();

        console.log('Ledere fra backend:', data);

        setLeaders(Array.isArray(data) ? data : []);

      } catch (error) {
        console.error('Fejl ved hentning af ledere:', error);
      }
    };

    hentLedere();
  }, [selectedGroup, groups]);

  // Henter alle aktive ledere fra databasen.
  useEffect(() => {
    const hentAlleLedere = async () => {
      try {
        const response = await fetch(`${API_URL}/leaders`);
        const data = await response.json();
        console.log('ALLE LEDERE:', data);
        setAllLeaders(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Fejl ved hentning af alle ledere:', error);
      }
    };

    hentAlleLedere();
  }, []);

  // Henter alle lejre fra databasen.
  useEffect(() => {
    const hentLejre = async () => {
      try {
        const response = await fetch(`${API_URL}/camps`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.details || data.error || 'Kunne ikke hente lejre');
        }

        console.log('Lejre fra databasen:', data);

        setCamps(Array.isArray(data) ? data : []);

      } catch (error) {
        console.error('Fejl ved hentning af lejre:', error);
      }
    };

    hentLejre();
  }, []);

  // Henter alle aktiviteter fra databasen.
  useEffect(() => {
    const hentAktiviteter = async () => {
      try {
        const response = await fetch(`${API_URL}/activities`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.details || data.error || 'Kunne ikke hente aktiviteter');
        }

        console.log('Aktiviteter fra databasen:', data);

        console.log('Hold på aktiviteterne:', data.map((activity: any) => ({
          id: activity.id,
          name: activity.name,
          groups: activity.groups
        })));

        console.log('TEST HOLD PÅ AKTIVITETER:', 
          data.map((activity: any) => ({
            id: activity.id,
            name: activity.name,
            groups: activity.groups
          }))
        );

        setActivities(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Fejl ved hentning af aktiviteter:', error);
      }
    };
    hentAktiviteter();

  }, []);
// Henter alle vagter fra databasen.
useEffect(() => {
  const hentVagter = async () => {
    try {
      const response = await fetch(`${API_URL}/duties`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.details || data.error || 'Kunne ikke hente vagter');
      }

      console.log('Vagter fra databasen:', data);

      setDuties(Array.isArray(data) ? data : []);

    } catch (error) {
      console.error('Fejl ved hentning af vagter:', error);
    }
  };

  hentVagter();
}, []);

  // Henter dags dato fra telefonen.
  const today = new Date();

  // Holder styr på hvilken side brugeren har åbnet.
  // Mulige værdier er 'home', 'calendar' og 'camps'.
  const [screen, setScreen] = useState('home');
  
  // Styrer om listen med grupper skal vises.
  const [showGroups, setShowGroups] = useState(false);

  // Holder styr på, om en aktivitet varer én eller flere dage.
  // Én dag er valgt som standard.
  const [activityDuration, setActivityDuration] = useState('one');

  // Gemmer aktivitetens startdato.
  const [activityStartDate, setActivityStartDate] = useState('');

  // Gemmer aktivitetens slutdato.
  const [activityEndDate, setActivityEndDate] = useState('');

  // Styrer hvilken dato brugeren har valgt i datovælgeren for aktiviteter.
  const [activityTimePickerTarget, setActivityTimePickerTarget] =
  useState<'start' | 'end' | null>(null);

  // Styrer hvilken dato brugeren har valgt i datovælgeren for aktiviteter.
  const [activityDatePickerTarget, setActivityDatePickerTarget] = useState<'start' | 'end' | null>(null);

  // Styrer kalenderen til vagterne.
  const [dutyDatePickerTarget, setDutyDatePickerTarget] = useState<'start' | null>(null);
  const [dutyDatePickerMonth, setDutyDatePickerMonth] = useState(new Date());

  // Styrer tidsvælgeren til vagterne.
  const [dutyTimePickerTarget, setDutyTimePickerTarget] = useState<'start' | 'end' | null>(null);

  // Gemmer den måned, der vises i datovælgeren for aktiviteter.
  const [activityDatePickerMonth, setActivityDatePickerMonth] = useState(new Date());

  // Skifter måned i aktivitetens datovælger.
  const changeActivityDatePickerMonth = (direction: number) => {
    setActivityDatePickerMonth((current: Date) =>
      new Date(
        current.getFullYear(),
        current.getMonth() + direction,
        1
      )
    );
  };

  // Finder antal dage i den viste måned.
  const activityDatePickerDays = new Date(
    activityDatePickerMonth.getFullYear(),
    activityDatePickerMonth.getMonth() + 1,
    0
  ).getDate();

  // Finder antal dage i den viste måned for vagtens kalender.
  const dutyDatePickerDays = new Date(
    dutyDatePickerMonth.getFullYear(),
    dutyDatePickerMonth.getMonth() + 1,
    0
  ).getDate();

  // Finder hvilken ugedag måneden starter på.
  const activityDatePickerStartDay =
    (new Date(
      activityDatePickerMonth.getFullYear(),
      activityDatePickerMonth.getMonth(),
      1
    ).getDay() + 6) % 7;

  // Gemmer navnet på aktiviteten.
  const [activityName, setActivityName] = useState('');

  // Gemmer aktivitetens starttidspunkt.
  const [activityStartTime, setActivityStartTime] = useState('');

  // Gemmer aktivitetens sluttidspunkt.
  const [activityEndTime, setActivityEndTime] = useState('');

  // Gemmer stedet, hvor aktiviteten foregår.
  const [activityLocation, setActivityLocation] = useState('');

  // Gemmer beskrivelsen af aktiviteten.
  const [activityDescription, setActivityDescription] = useState('');

  // Gemmer de FDF-hold, der er valgt til aktiviteten.
  const [activityGroups, setActivityGroups] = useState<string[]>([]);

  // Gemmer de ledere, der er valgt til aktiviteten.
  const [activityLeaderIds, setActivityLeaderIds] = useState<number[]>([]);

  // Gemmer alle aktiviteter, der er oprettet.
  const [activities, setActivities] = useState<any[]>([]);

  // Gemmer alle vagter fra databasen.
  const [duties, setDuties] = useState<any[]>([]);

  // Felter til oprettelse af en vagt.
  const [dutyType, setDutyType] = useState('Siestavagt');
  const [dutyStartDate, setDutyStartDate] = useState('');
  const [dutyEndDate, setDutyEndDate] = useState('');
  const [dutyStartTime, setDutyStartTime] = useState('');
  const [dutyEndTime, setDutyEndTime] = useState('');
  const [dutyLeaderIds, setDutyLeaderIds] = useState<number[]>([]);
  const [dutyGroupIds, setDutyGroupIds] = useState<number[]>([]);
  const [dutyLocation, setDutyLocation] = useState('');
  const [leaderSearch, setLeaderSearch] = useState('');

  // Gemmer ID'et på den aktivitet, der redigeres.
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);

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

  // Gemmer hvilken dato brugeren har valgt i datovælgeren.
  const [datePickerTarget, setDatePickerTarget] = useState<'start' | 'end' | null>(null);

  // Gemmer den måned, der vises i datovælgeren.
  const [datePickerMonth, setDatePickerMonth] = useState(new Date());

  // Skifter måned i datovælgeren.
const changeDatePickerMonth = (direction: number) => {
  setDatePickerMonth((current: Date) =>
    new Date(
      current.getFullYear(),
      current.getMonth() + direction,
      1
    )
  );
};

// Finder antal dage i den viste måned.
const datePickerDays = new Date(
  datePickerMonth.getFullYear(),
  datePickerMonth.getMonth() + 1,
  0
).getDate();

// Finder hvilken ugedag måneden starter på.
const datePickerStartDay =
  (new Date(
    datePickerMonth.getFullYear(),
    datePickerMonth.getMonth(),
    1
  ).getDay() + 6) % 7;

  // Gemmer deltagerantallet for hvert hold i lejrformularen.
  const [campParticipants, setCampParticipants] = 
  useState<ParticipantCounts>({ ...emptyParticipantCounts });
  
  // Gemmer alle oprettede lejre og deltagerantallet for hvert hold.
  const [camps, setCamps] = useState<
    {
      id: number;
      name: string;
      startDate: string;
      endDate: string;
      participants: ParticipantCounts;
    }[]
  >([]);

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

  // Skifter til forrige eller næste måned.r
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
  // Omregner en dato fra DD-MM-ÅÅÅÅ til et Date-objekt.
  function parseCampDate(dateString: string): Date | null {
    const parts = dateString.split('-');

    // Kontrollerer, at datoen har dag, måned og år.
    if (parts.length !== 3) {
      return null;
    }

    const day = Number(parts[0]);
    const month = Number(parts[1]);
    const year = Number(parts[2]);

    // Kontrollerer, at alle tre dele er gyldige tal.
    if (!day || !month || !year) {
      return null;
    }

    const date = new Date(year, month - 1, day);

    // Afviser datoer, som ikke findes i kalenderen.
    if (
      date.getDate() !== day ||
      date.getMonth() !== month - 1 ||
      date.getFullYear() !== year
    ) {
      return null;
    }

    return date;
  }
    // Åbner formularen med oplysningerne fra den valgte lejr.
  function editCamp(camp: {
    id: number;
    name: string;
    startDate: string;
    endDate: string;
    participants: ParticipantCounts;
  }) {
    // Husker hvilken lejr der skal ændres.
    setEditingCampId(camp.id);

    // Indsætter lejrens nuværende oplysninger i formularen.
    setCampName(camp.name);
    setCampStartDate(camp.startDate);
    setCampEndDate(camp.endDate);

    // Henter lejrens gemte deltagerantal ind i formularen.
    setCampParticipants({ ...camp.participants });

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

// Gemmer en ny aktivitet eller opdaterer en eksisterende aktivitet.
const saveActivity = async () => {
  // Kontrollerer, at aktiviteten har et navn.
  if (!activityName.trim()) {
    Alert.alert('Mangler navn', 'Du skal give aktiviteten et navn.');
    return;
  }

  // Samler aktivitetens oplysninger.
  const activityData = {
    name: activityName,
    duration: activityDuration,
    startDate: activityStartDate,
    endDate: activityDuration === 'multiple'
      ? activityEndDate
      : activityStartDate,
    startTime: activityStartTime,
    endTime: activityEndTime,
    location: activityLocation,
    description: activityDescription,
    groups: activityGroups,
    leaderIds: activityLeaderIds,
  };

  try {
    // Vælger POST ved oprettelse og PUT ved redigering.
    const isEditing = editingActivityId !== null;

    const url = isEditing
      ? `${API_URL}/activities/${editingActivityId}`
      : `${API_URL}/activities`;

    const response = await fetch(url, {
      method: isEditing ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(activityData),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.details || result.error || 'Kunne ikke gemme aktiviteten.'
      );
    }

    // Henter aktiviteternes opdaterede liste fra databasen.
    const activitiesResponse = await fetch(`${API_URL}/activities`);

    if (!activitiesResponse.ok) {
      throw new Error('Aktiviteten blev gemt, men listen kunne ikke hentes.');
    }

    const savedActivities = await activitiesResponse.json();

    // Opdaterer listen med aktiviteter fra databasen.
    setActivities(savedActivities);

    // Nulstiller formularen.
    setEditingActivityId(null);
    setScreen('activities');

   Alert.alert(
      'Gemt',
      isEditing
        ? 'Aktiviteten er blevet opdateret.'
        : 'Aktiviteten er oprettet.'
    );

  } catch (error: any) {
    console.error('Fejl ved gemning af aktivitet:', error);
    Alert.alert(
      'Fejl',
      error.message || 'Aktiviteten kunne ikke gemmes.'
    );
  }
};



// Spørger brugeren, før en aktivitet slettes.
function deleteActivity(activityId: string) {
  Alert.alert(
    'Slet aktivitet',
    'Er du sikker på, at du vil slette denne aktivitet?',
    [
      // Brugeren kan fortryde sletningen.
      {
        text: 'Annuller',
        style: 'cancel',
      },
      // Sletter aktiviteten, hvis brugeren bekræfter.
      {
        text: 'Slet',
        style: 'destructive',
        onPress: async () => {
          try {
            console.log('ID der forsøges slettet:', activityId);
            const response = await fetch(
              `${API_URL}/activities/${activityId}`,
              {
                method: 'DELETE',
              }
            );
            
            const responseText = await response.text();

            console.log('HTTP-status:', response.status);
            console.log('Backend-svar:', responseText);

            let data;

            try {
                data = JSON.parse(responseText);
            } catch {
                throw new Error('Backend returnerede ikke JSON. Se svaret i Expo-terminalen.');
            }

            // Tjekker om sletningen lykkedes.
            if (!response.ok) {
              throw new Error(
                data.details || data.error || 'Aktiviteten kunne ikke slettes'
              );
            }
          
            // Henter den opdaterede liste fra databasen.
            const activitiesResponse = await fetch(`${API_URL}/activities`);
            const savedActivities = await activitiesResponse.json();

            if (!activitiesResponse.ok) {
              throw new Error('Aktiviteten blev slettet, men listen kunne ikke opdateres.');
            }
            // Opdaterer appens liste med de gemte aktiviteter.
            setActivities(savedActivities);
          } catch (error: any) {
            console.error('Fejl ved sletning af aktivitet:', error);
            Alert.alert('Fejl', error.message || 'Aktiviteten kunne ikke slettes.');
          }
        },
      },
    ]
  );
}

// Åbner en eksisterende aktivitet, så den kan redigeres.
function editActivity(activity: any) {
  // Gemmer det rigtige ID fra databasen.
  setEditingActivityId(String(activity.id));
  console.log('Aktivitet der redigeres:', activity.id);
  // Indsætter aktivitetens oplysninger i formularen.
  setActivityName(activity.name);
  setActivityDuration(activity.duration || 'one');
  setActivityStartDate(activity.startDate);
  setActivityEndDate(activity.endDate);
  setActivityStartTime(activity.startTime);
  setActivityEndTime(activity.endTime);
  setActivityLocation(activity.location);
  setActivityDescription(activity.description);
  setActivityGroups(activity.groups || []);

  setActivityLeaderIds(
    activity.leaders
      ? activity.leaders.map((leader: any) => leader.id)
      : []
  );
    
  setScreen('activityForm');
}

// Kontrollerer oplysningerne og gemmer en ny lejr.
// Gemmer en ny lejr eller opdaterer en eksisterende lejr.

async function saveCamp() {
  // Kontrollerer at alle felter er udfyldt.
  if (
    campName.trim() === '' ||
    campStartDate.trim() === '' ||
    campEndDate.trim() === ''
  ) {
    alert('Udfyld venligst lejrens navn, startdato og slutdato.');
    return;
  }

  const isEditing = editingCampId !== null;

  // Samler lejrens oplysninger.
  const campData = {
    name: campName.trim(),
    startDate: campStartDate.trim(),
    endDate: campEndDate.trim(),
    participants: { ...campParticipants },
    isAnnualRecurring: false,
  };

  try {
    // Gemmer eller opdaterer lejren i SQL Server.
    const response = await fetch(
      isEditing
        ? `${API_URL}/camps/${editingCampId}`
        : `${API_URL}/camps`,
      {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(campData),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.details || result.error || 'Kunne ikke gemme lejren');
    }

    // Henter alle lejre fra databasen igen.
    const campsResponse = await fetch(`${API_URL}/camps`);

    if (!campsResponse.ok) {
      throw new Error('Lejren blev gemt, men kunne ikke hente lejrlisten.');
    }

    const savedCamps = await campsResponse.json();

    // Opdaterer appens liste med de gemte lejre.
    setCamps(savedCamps);

    alert(isEditing
      ? 'Lejren er blevet opdateret!'
      : 'Lejren er blevet oprettet!'
    );

    // Rydder formularens felter.
    setCampName('');
    // Rydder startdatoen.
    setCampStartDate('');
    // Rydder slutdatoen.
    setCampEndDate('');
    // Nulstiller deltagerantallet for alle hold.
    setCampParticipants({ ...emptyParticipantCounts });

    // Nulstiller redigeringstilstanden.
    setEditingCampId(null);

    // Lukker formularen.
    setShowCampForm(false);

  } catch (error) {
    console.error('Fejl ved gemning af lejr:', error);
    // Viser en fejlbesked til brugeren.
    alert(
      error instanceof Error
        ? error.message
        : 'Der opstod en fejl ved gemning af lejren.'
    );
  }
}


    // Opretter en ny leder i databasen.
    async function addLeader() {
      if (newLeaderName.trim() === '') {
        Alert.alert('Mangler navn', 'Skriv lederens navn.');
        return;
      }

      try {
        const response = await fetch(`${API_URL}/leaders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name: newLeaderName.trim() }),
        });

        if (!response.ok) {
          throw new Error('Kunne ikke oprette lederen.');
        }

        const newLeader = await response.json();

        setAllLeaders((currentLeaders) => [
          ...currentLeaders,
          newLeader,
        ]);

        setNewLeaderName('');
        Alert.alert('Gemt', 'Den nye leder er oprettet.');
      } catch (error) {
        console.error('Fejl ved oprettelse af leder:', error);
        Alert.alert('Fejl', 'Lederen kunne ikke oprettes.');
      }
    }

      // Sletter en leder fra databasen.
async function deleteLeader(leaderId: number, leaderName: string) {
    Alert.alert(
      'Slet leder',
      `Er du sikker på, at du vil slette ${leaderName}?`,
      [
        {
          text: 'Annuller',
          style: 'cancel',
        },
        {
          text: 'Slet',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(
                `${API_URL}/leaders/${leaderId}`,
                { method: 'DELETE' }
              );

              if (!response.ok) {
                throw new Error('Kunne ikke slette lederen.');
              }

              setAllLeaders((currentLeaders) =>
                currentLeaders.filter(
                  (leader) => leader.LeaderId !== leaderId
                )
              );

              Alert.alert('Slettet', `${leaderName} er slettet.`);
            } catch (error) {
              console.error('Fejl ved sletning af leder:', error);
              Alert.alert('Fejl', 'Lederen kunne ikke slettes.');
            }
          },
        },
      ]
    );
}
// Skifter måned i vagtens kalender.
function changeDutyDatePickerMonth(direction: number) {
  setDutyDatePickerMonth((currentMonth) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(newMonth.getMonth() + direction);
    return newMonth;
  });
}


async function fetchDuties() {
  try {
    const response = await fetch(`${API_URL}/duties`);

    if (!response.ok) {
      throw new Error('Kunne ikke hente vagter.');
    }

    const data = await response.json();

    setDuties(Array.isArray(data) ? data : []);

    console.log('Hentede vagter:', data);
  } catch (error) {
    console.error('Fejl ved hentning af vagter:', error);
    Alert.alert('Fejl', 'Vagterne kunne ikke hentes.');
  }
}

// Beregner vagtens slutdato.
function getDutyEndDate(startDate: string, type: string) {
  const [day, month, year] = startDate.split('-').map(Number);
  const endDate = new Date(year, month - 1, day);

  if (type === 'Nattevagt') {
    endDate.setDate(endDate.getDate() + 1);
  }

  return [
    String(endDate.getDate()).padStart(2, '0'),
    String(endDate.getMonth() + 1).padStart(2, '0'),
    endDate.getFullYear(),
  ].join('-');
}

// Tilføjer eller fjerner en gruppe fra vagtens valgte grupper.
function toggleDutyGroup(groupId: number) {
  setDutyGroupIds((currentGroups) => {
    if (currentGroups.includes(groupId)) {
      return currentGroups.filter((id) => id !== groupId);
    }

    return [...currentGroups, groupId];
  });

  
}

// Tilføjer eller fjerner en leder fra vagtens valgte ledere.
function toggleDutyLeader(leaderId: number) {
  setDutyLeaderIds((currentLeaders) => {
    if (currentLeaders.includes(leaderId)) {
      return currentLeaders.filter((id) => id !== leaderId);
    }

    return [...currentLeaders, leaderId];
  });
}

// Opretter en ny vagt i databasen.
async function addDuty() {
  if (
    !dutyStartDate ||
    !dutyEndDate ||
    !dutyStartTime ||
    !dutyEndTime ||
    dutyLeaderIds.length === 0 ||  
    dutyGroupIds.length === 0 ||  
    !dutyLocation.trim()
  ) {
    Alert.alert('Mangler oplysninger', 'Udfyld alle felter.');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/duties`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dutyType,
        startDate: dutyStartDate,
        endDate: dutyEndDate,
        startTime: dutyStartTime,
        endTime: dutyEndTime,
        leaderIds: dutyLeaderIds,
        groupIds: dutyGroupIds,
        location: dutyLocation.trim(),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.details || data.error || 'Kunne ikke oprette vagten.');
    }

    await fetchDuties();

    if (!response.ok) {
      throw new Error(data.details || data.error || 'Kunne ikke oprette vagten.');
    }

    setDutyType('Siestavagt');
    setDutyStartDate('');
    setDutyEndDate('');
    setDutyStartTime('');
    setDutyEndTime('');
    setDutyLeaderIds([]);
    setDutyGroupIds([]);
    setDutyLocation('');
    setLeaderSearch('');

    Alert.alert('Gemt', 'Vagten er oprettet.');

  } catch (error) {
    console.error('Fejl ved oprettelse af vagt:', error);
    Alert.alert('Fejl', 'Vagten kunne ikke oprettes.');
  }
}

  // Henter lederne, der er tilknyttet den valgte gruppe.
async function loadGroupLeaders(groupId: number) {
  try {
    const response = await fetch(
      `${API_URL}/groups/${groupId}/leaders`
    );

    if (!response.ok) {
      throw new Error('Kunne ikke hente gruppens ledere.');
    }

    const data = await response.json();
    setLeaders(data);
  } catch (error) {
    console.error('Fejl ved hentning af gruppens ledere:', error);
    Alert.alert('Fejl', 'Kunne ikke hente gruppens ledere.');
  }
}

// Tilføjer en leder til den valgte gruppe.
async function addLeaderToGroup(leaderId: number) {
  if (selectedGroupId === null) return;

  try {
    const response = await fetch(
      `${API_URL}/groups/${selectedGroupId}/leaders`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ leaderId }),
      }
    );

    if (!response.ok) {
      const fejl = await response.text();
      console.log('Backend fejl ved tilføjelse:', response.status, fejl);
      throw new Error(fejl);
    }

    await loadGroupLeaders(selectedGroupId);
    Alert.alert('Gemt', 'Lederen er tilføjet til gruppen.');
  } catch (error) {
    console.error('Fejl ved tilføjelse af leder:', error);
    Alert.alert('Fejl', 'Lederen kunne ikke tilføjes.');
  }
}

// Fjerner en leder fra den valgte gruppe.
async function removeLeaderFromGroup(leaderId: number) {
  if (selectedGroupId === null) return;

  Alert.alert(
    'Fjern leder',
    'Vil du fjerne lederen fra denne gruppe?',
    [
      { text: 'Annuller', style: 'cancel' },
      {
        text: 'Fjern',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(
              `${API_URL}/groups/${selectedGroupId}/leaders/${leaderId}`,
              { method: 'DELETE' }
            );

            if (!response.ok) {
              throw new Error('Kunne ikke fjerne lederen.');
            }

            await loadGroupLeaders(selectedGroupId);
          } catch (error) {
            console.error('Fejl ved fjernelse af leder:', error);
            Alert.alert('Fejl', 'Lederen kunne ikke fjernes.');
          }
        },
      },
    ]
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

                // Åbner aktivitetssiden.
                else if (item.title === 'Aktiviteter') {
                  setScreen('activities');
                }

                // Åbner lederadministrationen.
                else if (item.title === 'Ledere') {
                  setScreen('leaders');
                }

                else if (item.title === 'Vagtplan') {
                  setScreen('dutyPlan');
                }

                // Åbner indstillingerne.
                else if (item.title === 'Indstillinger') {
                  setScreen('settings');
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
                        camps.some((camp) => {
                          const startDate = parseCampDate(camp.startDate);
                          const endDate = parseCampDate(camp.endDate);

                          if (!startDate || !endDate) return false;

                          const currentDate = new Date(year, month, day);

                          return currentDate >= startDate && currentDate <= endDate;
                        }) && styles.campDayButton,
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
                          camps.some((camp) => {
                            const startDate = parseCampDate(camp.startDate);
                            const endDate = parseCampDate(camp.endDate);

                            if (!startDate || !endDate) return false;

                            const currentDate = new Date(year, month, day);

                            return currentDate >= startDate && currentDate <= endDate;
                          }) && styles.campDayText,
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

            {/* Finder de lejre, som foregår på den valgte dato. */}
            {camps.filter((camp) => {
              const startDate = parseCampDate(camp.startDate);
              const endDate = parseCampDate(camp.endDate);

              // Springer lejre over, hvis datoerne ikke er gyldige.
              if (!startDate || !endDate) {
                return false;
              }

              // Kontrollerer, om den valgte dato ligger i lejrperioden.
              const selected = new Date(
                selectedDate.getFullYear(),
                selectedDate.getMonth(),
                selectedDate.getDate()
              );

              return selected >= startDate && selected <= endDate;
            }).length === 0 ? (
              <Text style={styles.emptyText}>
                Der er ingen lejre på denne dato.
              </Text>
            ) : (
              camps
                .filter((camp) => {
                  const startDate = parseCampDate(camp.startDate);
                  const endDate = parseCampDate(camp.endDate);

                  if (!startDate || !endDate) {
                    return false;
                  }

                  const selected = new Date(
                    selectedDate.getFullYear(),
                    selectedDate.getMonth(),
                    selectedDate.getDate()
                  );

                  return selected >= startDate && selected <= endDate;
                })
                .map((camp) => (
                  <View key={camp.id} style={styles.campCard}>
                    <Text style={styles.campName}>{camp.name}</Text>

                    <Text style={styles.campDate}>
                      Fra: {camp.startDate}
                    </Text>

                    <Text style={styles.campDate}>
                      Til: {camp.endDate}
                    </Text>
                  </View>
                ))
            )}
            {/* Kalenderens hvide kort med måned og datoer. */}
            <View style={styles.calendarCard}></View>
          </View>
        </ScrollView>

        ) : screen === 'settings' ? (

          // Viser appens indstillinger.
          <ScrollView contentContainerStyle={styles.content}>
            <TouchableOpacity onPress={() => setScreen('home')}>
              <Text style={styles.backButton}>‹ Tilbage til hovedmenu</Text>
            </TouchableOpacity>

            <Text style={styles.welcome}>Indstillinger</Text>

            <Text style={styles.subtitle}>
              Vælg hvad du vil administrere.
            </Text>

            <TouchableOpacity
              style={styles.groupCard}
              onPress={() => setScreen('groups')}
            >
              <Text style={styles.groupName}>Grupper</Text>
              <Text style={styles.subtitle}>
                Administrer grupper og tilknyt ledere.
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.groupCard}
              onPress={() => setScreen('leaders')}
            >
              <Text style={styles.groupName}>Ledere</Text>
              <Text style={styles.subtitle}>
                Opret og administrer ledere.
              </Text>
            </TouchableOpacity>

            <View style={styles.groupCard}>
              <Text style={styles.groupName}>Generelle indstillinger</Text>
              <Text style={styles.subtitle}>
                Flere indstillinger kommer senere.
              </Text>
            </View>
          </ScrollView>

        ) : screen === 'groups' ? (

        // Viser grupperne fra databasen.
        <ScrollView contentContainerStyle={styles.content}>
          <TouchableOpacity onPress={() => setScreen('home')}>
            <Text style={styles.backButton}>‹ Tilbage til hovedmenu</Text>
          </TouchableOpacity>

          <Text style={styles.welcome}>Grupper</Text>

           {participantGroups.map((group) => {
              const groupId = [
                '1. Puslinge',
                '2. Puslinge',
                '1. Tumlinge',
                '2. Tumlinge',
                '1. Pilte',
                '2. Pilte',
                '1. Væbnere',
                '2. Væbnere',
                '1. Seniorvæbnere',
                '2. Seniorvæbnere',
                'Tambourkorps',
                'Numlinge',
                'Seniorer',
                'K nørden',
                'K Krea',
              ].indexOf(group) + 1;

              return (
                <TouchableOpacity
                  key={group}
                  style={styles.groupCard}
                  onPress={() => {
                    setSelectedGroup(group);
                    setSelectedGroupId(groupId);
                    setLeaders([]);
                    setScreen('groupDetails');
                    loadGroupLeaders(groupId);
                  }}
                >
                  <Text style={styles.groupName}>{group}</Text>
                </TouchableOpacity>
              );
            })}

          <View style={styles.groupCard}>
            <Text style={styles.groupName}>Ledere</Text>
          </View>
        </ScrollView>

        ) : screen === 'leaders' ? (

        // Viser administrationen af alle ledere.
        <ScrollView contentContainerStyle={styles.content}>
          <TouchableOpacity onPress={() => setScreen('home')}>
            <Text style={styles.backButton}>‹ Tilbage til hovedmenu</Text>
          </TouchableOpacity>

          <Text style={styles.welcome}>Ledere</Text>

          <TextInput
            style={styles.formInput}
            placeholder="Skriv lederens navn"
            value={newLeaderName}
            onChangeText={setNewLeaderName}
          />

          <TouchableOpacity
            style={styles.createButton}
            onPress={addLeader}
          >
            <Text style={styles.createButtonText}>Opret leder</Text>
          </TouchableOpacity>

          {allLeaders.map((leader) => (
          <View key={leader.LeaderId} style={styles.groupCard}>

            <TouchableOpacity
              onPress={() => {
                setSelectedLeader(leader);
                setScreen('leaderOverview');
              }}
            >
              <Text style={styles.groupName}>{leader.Name}</Text>
              <Text style={styles.campDate}>Se lederoversigt ›</Text>
            </TouchableOpacity>

              <TouchableOpacity
                onPress={() => deleteLeader(leader.LeaderId, leader.Name)}
              >
                <Text style={{ color: 'red', marginTop: 8 }}>
                  Slet leder
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
        
        ) : screen === 'leaderOverview' ? (

          // Viser den valgte leders oversigt.
          <ScrollView contentContainerStyle={styles.content}>

            <TouchableOpacity onPress={() => setScreen('leaders')}>
              <Text style={styles.backButton}>‹ Tilbage til ledere</Text>
            </TouchableOpacity>

            <Text style={styles.welcome}>
              {selectedLeader?.Name}
            </Text>

            <Text style={styles.subtitle}>
              Her kan du se lederens aktiviteter og vagter.
            </Text>

            <Text style={styles.sectionTitle}>
              Mine aktiviteter
            </Text>

            {activities.filter((activity) =>
              Array.isArray(activity.leaders) &&
              activity.leaders.some(
                (leader: any) =>
                  Number(leader.id) === Number(selectedLeader?.LeaderId)
              )
            ).length > 0 ? (

              activities
                .filter((activity) =>
                  Array.isArray(activity.leaders) &&
                  activity.leaders.some(
                    (leader: any) =>
                      Number(leader.id) === Number(selectedLeader?.LeaderId)
                  )
                )
                .map((activity) => (
                  <View key={activity.id} style={styles.campCard}>
                    <Text style={styles.campName}>
                      {activity.name}
                    </Text>

                    <Text style={styles.campDate}>
                      Dato: {activity.startDate}
                    </Text>

                    <Text style={styles.campDate}>
                      Tid: {activity.startTime} - {activity.endTime}
                    </Text>

                    <Text style={styles.campDate}>
                      Sted: {activity.location || 'Ikke angivet'}
                    </Text>
                  </View>
                ))

            ) : (
              <Text style={styles.emptyText}>
                Lederen er ikke tilknyttet nogen aktiviteter endnu.
              </Text>
            )}

            <Text style={styles.sectionTitle}>
              Mine vagter
            </Text>

            {duties.filter((duty) =>
              Array.isArray(duty.leaderIds) &&
              duty.leaderIds.some(
                (id: number) => Number(id) === Number(selectedLeader?.LeaderId)
              )
            ).length > 0 ? (
              duties
                .filter((duty) =>
                  Array.isArray(duty.leaderIds) &&
                  duty.leaderIds.some(
                    (id: number) => Number(id) === Number(selectedLeader?.LeaderId)
                  )
                )
                .map((duty) => (
                  <View key={duty.id} style={styles.campCard}>
                    <Text style={styles.campName}>{duty.dutyType}</Text>

                    <Text style={styles.campDate}>
                      Dato: {duty.startDate}
                      {duty.endDate !== duty.startDate ? ` - ${duty.endDate}` : ''}
                    </Text>

                    <Text style={styles.campDate}>
                      Tid: {duty.startTime} - {duty.endTime}
                    </Text>

                    <Text style={styles.campDate}>
                      Grupper: {duty.groups?.map((group: any) => group.name).join(', ') || 'Ingen grupper'}
                    </Text>

                    <Text style={styles.campDate}>
                      Sted: {duty.location || 'Ikke angivet'}
                    </Text>
                   <TouchableOpacity
                    style={{
                      backgroundColor: '#c62828',
                      padding: 14,
                      borderRadius: 8,
                      marginTop: 15,
                      alignItems: 'center',
                    }}
                    onPress={() => {
                      Alert.alert(
                        'Meld fra vagt',
                        'Er du sikker på, at du vil melde dig fra denne vagt?',
                        [
                          { text: 'Annuller', style: 'cancel' },
                          {
                            text: 'Meld mig fra',
                            style: 'destructive',
                            onPress: async () => {
                              try {
                                const response = await fetch(
                                  `${API_URL}/duties/${duty.id}/leaders/${selectedLeader?.LeaderId}`,
                                  { method: 'DELETE' }
                                );

                               const responseText = await response.text();

                                console.log('Svar fra framelding:', response.status, responseText);

                                let data;

                                try {
                                  data = JSON.parse(responseText);
                                } catch {
                                  throw new Error(
                                    `Backend svarede med HTTP ${response.status}: ${responseText}`
                                  );
                                }

                                if (!response.ok) {
                                  throw new Error(data.error || 'Kunne ikke melde fra.');
                                }

                                await fetchDuties();
                                Alert.alert('Gennemført', data.message);
                              } catch (error) {
                                console.error('Framelding fejlede:', error);
                                Alert.alert('Fejl', 'Du kunne ikke meldes fra vagten.');
                              }
                            }
                          }
                        ]
                      );
                    }}
                  >
                    <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 16 }}>
                      Meld mig fra vagten
                    </Text>
                  </TouchableOpacity>
                  </View>
                ))
            ) : (
              <Text style={styles.emptyText}>
                Lederen er ikke tilknyttet nogen vagter endnu.
              </Text>
            )}

          </ScrollView>

          ) : screen === 'dutyPlan' ? (

          // Viser vagtplanen og formularen til oprettelse af vagter.
          <ScrollView contentContainerStyle={styles.content}>

            <TouchableOpacity onPress={() => setScreen('home')}>
              <Text style={styles.backButton}>‹ Tilbage til hovedmenu</Text>
            </TouchableOpacity>

            <Text style={styles.welcome}>Vagtplan</Text>

            <Text style={styles.subtitle}>Opret en ny vagt</Text>

            <Text style={styles.sectionTitle}>Vælg vagttype</Text>

            {['Siestavagt', 'Nattevagt', 'TUT-vagt'].map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.groupCard,
                  dutyType === type && { borderWidth: 2, borderColor: '#4CAF50' }
                ]}
                onPress={() => {
                  setDutyType(type);

                  if (dutyStartDate) {
                    setDutyEndDate(getDutyEndDate(dutyStartDate, type));
                  }
                }}
              >
                <Text style={styles.groupName}>
                  {dutyType === type ? '✓ ' : ''}{type}
                </Text>
              </TouchableOpacity>
            ))}

        <Text style={styles.sectionTitle}>Dato</Text>

        <Text style={styles.formLabel}>Startdato</Text>

        <TouchableOpacity
          style={styles.formInput}
          onPress={() => {
            setDutyDatePickerTarget('start');
            setDutyDatePickerMonth(new Date());
          }}
        >
          <Text>{dutyStartDate || 'Vælg startdato'}</Text>
        </TouchableOpacity>

        {dutyType === 'Nattevagt' && (
          <>
            <Text style={styles.formLabel}>Slutdato</Text>
            <View style={styles.formInput}>
              <Text>{dutyEndDate || 'Vælg startdato først'}</Text>
            </View>
          </>
        )}

        {dutyDatePickerTarget !== null && (
          <View style={styles.datePickerContainer}>
            <View style={styles.datePickerHeader}>
              <TouchableOpacity
                onPress={() => changeDutyDatePickerMonth(-1)}
              >
                <Text style={styles.datePickerArrow}>‹</Text>
              </TouchableOpacity>

              <Text style={styles.datePickerTitle}>
                {dutyDatePickerMonth.toLocaleDateString('da-DK', {
                  month: 'long',
                  year: 'numeric',
                })}
              </Text>

              <TouchableOpacity
                onPress={() => changeDutyDatePickerMonth(1)}
              >
                <Text style={styles.datePickerArrow}>›</Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {Array.from(
                { length: dutyDatePickerDays },
                (_, index) => {
                  const day = index + 1;

                  return (
                    <TouchableOpacity
                      key={day}
                      style={styles.datePickerDay}
                      onPress={() => {
                        const selectedDate =
                          `${String(day).padStart(2, '0')}-` +
                          `${String(dutyDatePickerMonth.getMonth() + 1).padStart(2, '0')}-` +
                          `${dutyDatePickerMonth.getFullYear()}`;

                        setDutyStartDate(selectedDate);
                        setDutyEndDate(
                          getDutyEndDate(selectedDate, dutyType)
                        );

                        setDutyDatePickerTarget(null);
                      }}
                    >
                      <Text style={styles.datePickerDayText}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                }
              )}
            </View>
          </View>
        )}
            

            <Text style={styles.sectionTitle}>Tidspunkter</Text>

            <Text style={styles.formLabel}>Starttidspunkt</Text>

            <TouchableOpacity
              style={styles.formInput}
              onPress={() => setDutyTimePickerTarget('start')}
            >
              <Text>{dutyStartTime || 'Vælg starttidspunkt'}</Text>
            </TouchableOpacity>

            <Text style={styles.formLabel}>Sluttidspunkt</Text>

            <TouchableOpacity
              style={styles.formInput}
              onPress={() => setDutyTimePickerTarget('end')}
            >
              <Text>{dutyEndTime || 'Vælg sluttidspunkt'}</Text>
            </TouchableOpacity>

            {dutyTimePickerTarget !== null && (
              <DateTimePicker
                value={(() => {
                  const time =
                    dutyTimePickerTarget === 'start'
                      ? dutyStartTime || '10:00'
                      : dutyEndTime || '12:00';

                  const [hours, minutes] = time.split(':').map(Number);
                  const pickerTime = new Date();
                  pickerTime.setHours(hours, minutes, 0, 0);
                  return pickerTime;
                })()}
                mode="time"
                display="clock"
                is24Hour={true}
                onChange={(event, selectedTime) => {
                  if (event.type === 'set' && selectedTime) {
                    const hours = String(selectedTime.getHours()).padStart(2, '0');
                    const minutes = String(selectedTime.getMinutes()).padStart(2, '0');
                    const time = `${hours}:${minutes}`;

                    if (dutyTimePickerTarget === 'start') {
                      setDutyStartTime(time);
                    } else {
                      setDutyEndTime(time);
                    }
                  }

                  setDutyTimePickerTarget(null);
                }}
              />
            )}
            

            <Text style={styles.sectionTitle}>Vælg leder</Text>

          <TextInput
            style={styles.formInput}
            placeholder="Søg efter leder"
            value={leaderSearch}
            onChangeText={setLeaderSearch}
          />

          {leaderSearch.trim().length > 0 && allLeaders
            .filter((leader) =>
              leader.Name.toLowerCase().includes(leaderSearch.toLowerCase())
            )
            .map((leader) => (
              <TouchableOpacity
                key={leader.LeaderId}
                style={[
                  styles.groupCard,
                  dutyLeaderIds.includes(Number(leader.LeaderId)) &&
                    { borderWidth: 2, borderColor: '#4CAF50' }
                ]}
                onPress={() => toggleDutyLeader(Number(leader.LeaderId))}
              >
                <Text style={styles.groupName}>
                  {dutyLeaderIds.includes(Number(leader.LeaderId)) ? '✓ ' : ''}
                  {leader.Name}
                </Text>
              </TouchableOpacity>
            ))}

            <Text style={styles.campDate}>
              Valgte ledere: {dutyLeaderIds.length}
            </Text>

            <Text style={styles.sectionTitle}>Vælg grupper</Text>

            {groups
              .filter((group) => group.IsParticipantGroup)
              .map((group) => (
                <TouchableOpacity
                  key={group.GroupId}
                  style={[
                    styles.groupCard,
                    dutyGroupIds.includes(Number(group.GroupId)) &&
                      { borderWidth: 2, borderColor: '#4CAF50' }
                  ]}
                  onPress={() => toggleDutyGroup(Number(group.GroupId))}
                >
                  <Text style={styles.groupName}>
                    {dutyGroupIds.includes(Number(group.GroupId)) ? '✓ ' : ''}
                    {group.Name}
                  </Text>
                </TouchableOpacity>
              ))}

            <Text style={styles.sectionTitle}>Sted</Text>

            <TextInput
              style={styles.formInput}
              placeholder="Skriv hvor vagten foregår"
              value={dutyLocation}
              onChangeText={setDutyLocation}
            />

            <TouchableOpacity
              style={styles.createButton}
              onPress={addDuty}
            >
              <Text style={styles.createButtonText}>Opret vagt</Text>
            </TouchableOpacity>
            

          </ScrollView>
        
        ) : screen === 'groupDetails' ? (

          // Viser oplysninger og lederadministration for gruppen.
          <ScrollView contentContainerStyle={styles.content}>
            <TouchableOpacity onPress={() => setScreen('groups')}>
              <Text style={styles.backButton}>‹ Tilbage til grupper</Text>
            </TouchableOpacity>

            <Text style={styles.welcome}>{selectedGroup}</Text>

            <Text style={styles.subtitle}>
              Ledere tilknyttet gruppen
            </Text>

            {leaders.length > 0 ? (
              leaders.map((leader) => (
                <View key={leader.LeaderId} style={styles.groupCard}>
                  <Text style={styles.groupName}>{leader.Name}</Text>

                  <TouchableOpacity
                    onPress={() => removeLeaderFromGroup(leader.LeaderId)}
                  >
                    <Text style={{ color: 'red', marginTop: 8 }}>
                      Fjern fra gruppen
                    </Text>
                  </TouchableOpacity>
                </View>
              ))
            ) : (
              <Text style={styles.subtitle}>
                Der er endnu ingen ledere tilknyttet denne gruppe.
              </Text>
            )}

            <Text style={styles.subtitle}>
              Tilføj leder til gruppen
            </Text>

            {leaderSearch.trim().length > 0 ? (
              allLeaders
                .filter((leader) =>
                  leader.Name.toLowerCase().includes(leaderSearch.toLowerCase())
                )
            ) : (
              allLeaders
            ).filter(
              (leader) =>
                !leaders.some(
                  (groupLeader) =>
                    groupLeader.LeaderId === leader.LeaderId
                  )
              )
              .map((leader) => (
                <TouchableOpacity
                  key={leader.LeaderId}
                  style={styles.groupCard}
                  onPress={() => addLeaderToGroup(leader.LeaderId)}
                >
                  <Text style={styles.groupName}>
                    + {leader.Name}
                  </Text>
                </TouchableOpacity>
              ))}
          </ScrollView>

        ) : screen === 'camps' ? (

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

                  {/* Viser lejrens slutdato. */}
                  <Text style={styles.campDate}>
                    Til: {camp.endDate}
                  </Text>

                  {/* Beregner og viser det samlede antal deltagere på lejren. */}
                  <Text style={styles.participantHeading}>
                    Samlet deltagerantal: {
                      participantGroups.reduce(
                        (total, group) =>
                          total + Number(camp.participants?.[group] ?? 0),
                        0
                      )
                    } deltagere
                  </Text>


                 

                  {/* Viser deltagerantallet for hvert hold på lejren. */}
                  <View style={{ marginTop: 10 }}>
                    {participantGroups.map((group) => (
                      <Text key={group} style={styles.campDate}>
                        {group}: {camp.participants?.[group] ?? '0'} deltagere
                      </Text>
                    ))}
                    
                  </View>

                  {/* Åbner formularen med den valgte lejrs oplysninger. */}
                  <TouchableOpacity
                    style={styles.createButton}
                    onPress={() => editCamp(camp)}
                  >
                    <Text style={styles.createButtonText}>Rediger lejr</Text>
                  </TouchableOpacity>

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
                <TouchableOpacity
                  style={styles.formInput}
                  onPress={() => {
                    setDatePickerTarget('start');
                    setDatePickerMonth(new Date());
                  }}
                >
                  <Text>
                    {campStartDate || 'Vælg startdato'}
                  </Text>
                </TouchableOpacity>

                {/* Felt til lejrens slutdato. */}
                <Text style={styles.formLabel}>Slutdato</Text>
                <TouchableOpacity
                  style={styles.formInput}
                  onPress={() => {
                    setDatePickerTarget('end');
                    setDatePickerMonth(new Date());
                  }}
                >
                  <Text>
                    {campEndDate || 'Vælg slutdato'}
                  </Text>
                </TouchableOpacity>

                  {/* Kalender til valg af start- eller slutdato. */}
                  {datePickerTarget !== null && (
                    <View style={styles.calendarCard}>
                      <View style={styles.monthHeader}>
                        <TouchableOpacity
                          onPress={() => changeDatePickerMonth(-1)}
                        >
                          <Text style={styles.monthArrow}>‹</Text>
                        </TouchableOpacity>
                        {/* Viser den valgte måned og år. */}
                        <Text style={styles.monthTitle}>
                          {monthNames[datePickerMonth.getMonth()]} {datePickerMonth.getFullYear()}
                        </Text>
                        { /* Går en måned frem i kalenderen. */}
                        <TouchableOpacity
                          onPress={() => changeDatePickerMonth(1)}
                        >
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
                        {Array.from(
                          { length: datePickerStartDay + datePickerDays },
                          (_, index) => {
                            const day = index - datePickerStartDay + 1;
                            {/* Viser kun datoer, der er inden for den valgte måneds dage. */}
                            return (
                              <View key={index} style={styles.dayCell}>
                                {day > 0 && day <= datePickerDays && (
                                  <TouchableOpacity
                                    style={styles.dateButton}
                                    onPress={() => {
                                      const selected = new Date(
                                        datePickerMonth.getFullYear(),
                                        datePickerMonth.getMonth(),
                                        day
                                      );
                                      {/* Formaterer datoen som DD-MM-YYYY. */}
                                      const formattedDate = [
                                        String(selected.getDate()).padStart(2, '0'),
                                        String(selected.getMonth() + 1).padStart(2, '0'),
                                        selected.getFullYear(),
                                      ].join('-');
                                      {/* Opdaterer start- eller slutdatoen afhængigt af, hvilken knap brugeren trykkede på. */}
                                      if (datePickerTarget === 'start') {
                                        setCampStartDate(formattedDate);
                                      } else {
                                        setCampEndDate(formattedDate);
                                      }

                                      setDatePickerTarget(null);
                                    }}
                                  >
                                    <Text style={styles.dateText}>{day}</Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                            );
                          }
                        )}
                      </View>
                      {/* Knap til at lukke kalenderen uden at vælge en dato. */}
                      <TouchableOpacity
                        onPress={() => setDatePickerTarget(null)}
                      >
                        <Text style={styles.backButton}>Luk kalender</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                {/* Overskrift til deltagerantallet. */}
                <Text style={styles.participantHeading}>
                  Deltagerantal pr. hold
                </Text>

                {/* Viser et indtastningsfelt for hvert FDF-hold. */}
                {participantGroups.map((group) => (
                  <View key={group} style={styles.participantRow}>
                    <Text style={styles.participantLabel}>{group}</Text>

                    <TextInput
                      style={styles.participantInput}
                      keyboardType="number-pad"
                      value={campParticipants[group]}
                      onChangeText={(value) => {
                        // Opdaterer kun deltagerantallet for det valgte hold.
                        setCampParticipants((current) => ({
                          ...current,
                          [group]: value.replace(/[^0-9]/g, ''),
                        }));
                      }}
                    />
                  </View>
                ))}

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
            // Starter en ny lejr med tomme felter og nul deltagere.
            onPress={() => {
              setEditingCampId(null);
              setCampName('');
              setCampStartDate('');
              setCampEndDate('');
              setCampParticipants({ ...emptyParticipantCounts });
              setShowCampForm(true);
            }}
          >
            <Text style={styles.createButtonText}>Opret ny lejr</Text>
          </TouchableOpacity>
        </ScrollView>

      ) : screen === 'activities' ? (
        //Aktiviteter start
        // Aktiviteternes side vises, når brugeren vælger Aktiviteter.
        <ScrollView contentContainerStyle={styles.content}>

          {/* Tilbage-knap til hovedmenuen. */}
          <TouchableOpacity onPress={() => setScreen('home')}>
            <Text style={styles.backButton}>‹ Tilbage til hovedmenu</Text>
          </TouchableOpacity>

          {/* Overskrift på aktivitetssiden. */}
          <Text style={styles.welcome}>Aktiviteter</Text>

          {/* Overskrift til listen med gemte aktiviteter. */}
          <Text style={styles.sectionTitle}>Dine oprettede aktiviteter</Text>

          {/* Knap til at starte oprettelsen af en ny aktivitet. */}
          <TouchableOpacity
          style={styles.createButton}
          onPress={() => {
            setEditingActivityId(null);
            setActivityName('');
            setActivityLocation('');
            setActivityGroups([]);
            setActivityLeaderIds([]);
            setActivityStartTime('');
            setActivityEndTime('');
            setActivityStartDate('');
            setActivityEndDate('');
            setActivityDescription('');
            setActivityDuration('one');
            console.log('ÅBNER REDIGERINGSFORMULAR');
            setScreen('activityForm');
          }}
          
        >
          <Text style={styles.createButtonText}>Opret aktivitet</Text>
        </TouchableOpacity>

          {/* Viser en besked, hvis der endnu ikke er gemt aktiviteter. */}
          {activities.length === 0 ? (
            <Text style={styles.emptyText}>
              Du har endnu ikke oprettet nogen aktiviteter.
            </Text>
          ) : (
            
            /* Viser alle aktiviteter, der er gemt. */
            activities.map((activity) => (
            
              <View key={activity.id} style={styles.campCard}>
                <Text style={styles.campName}>{activity.name}</Text>
                <Text style={styles.campDate}>
                  Dato: {activity.startDate}
                </Text>
                <Text style={styles.campDate}>
                  Tid: {activity.startTime} - {activity.endTime}
                </Text>
                <Text style={styles.campDate}>
                  Sted: {activity.location}
                </Text>

                {/* Viser hvilke FDF-hold der deltager i aktiviteten. */}
                <Text style={styles.campDate}>
                  Hold: {Array.isArray(activity.groups) && activity.groups.length > 0
                    ? activity.groups.join(', ')
                    : 'Ingen hold valgt'}
                </Text>

                {/* Viser de ledere, der hjælper med aktiviteten. */}
                <Text style={styles.campDate}>
                  Ledere: {Array.isArray(activity.leaders) && activity.leaders.length > 0
                    ? activity.leaders.map((leader: any) => leader.name).join(', ')
                    : 'Ingen ledere valgt'}
                </Text>

                {/* Viser beskrivelsen af aktiviteten. */}
                <Text style={styles.campDate}>
                  Beskrivelse: {activity.description || 'Ingen beskrivelse'}
                </Text>

                {/* Knap til at redigere aktiviteten. */}
                <TouchableOpacity
                  style={styles.createButton}
                  onPress={() => {
                    console.log('ÅBNER REDIGERINGSFORMULAR for aktivitet:', activity.id);
                    editActivity(activity);
                  }}
                >
                  <Text style={styles.createButtonText}>Rediger aktivitet</Text>
                </TouchableOpacity>

                {/* Knap til at slette aktiviteten. */}
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => {
                    console.log('SLETTER aktivitet:', activity.id);
                    deleteActivity(activity.id);
                  }}
                >
                  <Text style={styles.deleteButtonText}>Slet aktivitet</Text>
                </TouchableOpacity>
                
              </View>
            ))
            )}
            </ScrollView>
      ) : screen === 'activityForm' ? (
        <ScrollView contentContainerStyle={styles.content}>
          <TouchableOpacity onPress={() => setScreen('activities')}>
            <Text style={styles.backButton}>‹ Tilbage til aktiviteter</Text>
          </TouchableOpacity>

          <Text style={styles.welcome}>
            {editingActivityId !== null ? 'Rediger aktivitet' : 'Opret aktivitet'}
          </Text>

          {/* Knap til aktiviteter på én dag. */}
          <TouchableOpacity
            style={[
              styles.activityDurationButton,
              activityDuration === 'one' && { backgroundColor: '#d6eadf' },
            ]}
            onPress={() => setActivityDuration('one')}
          >
            <Text style={styles.activityDurationButtonText}>Én dag</Text>
          </TouchableOpacity>

          {/* Knap til aktiviteter over flere dage. */}
          <TouchableOpacity
            style={[
              styles.activityDurationButton,
              activityDuration === 'multiple' && { backgroundColor: '#d6eadf' },
            ]}
            onPress={() => setActivityDuration('multiple')}
          >
            <Text style={styles.activityDurationButtonText}>Flere dage</Text>
          </TouchableOpacity>
          {/* Felt til aktivitetens navn. */}
          <Text style={styles.formLabel}>Aktivitetens navn</Text>
          <TextInput
            style={styles.formInput}
            placeholder="F.eks. Bål og snobrød"
            value={activityName}
            onChangeText={setActivityName}
          />
        

          {/* Felt til stedet, hvor aktiviteten foregår. */}
          <Text style={styles.formLabel}>Sted</Text>
          <TextInput
            style={styles.formInput}
            placeholder="F.eks. kredshuset eller skoven"
            value={activityLocation}
            onChangeText={setActivityLocation}
          />

          {/* Overskrift til valg af deltagende FDF-hold. */}
          <Text style={styles.formLabel}>Hvem skal deltage?</Text>

          {/* Gennemgår alle FDF-hold og viser dem som valgbare knapper. */}
          {participantGroups.map((group) => (
            <TouchableOpacity
              key={group}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 10,
                marginBottom: 5,
                backgroundColor: activityGroups.includes(group)
                  ? '#d6eadf'
                  : '#f2f2f2',
                borderRadius: 8,
              }}
              onPress={() => {
                // Fjerner holdet, hvis det allerede er valgt, ellers tilføjes det.
                setActivityGroups((currentGroups) =>
                  currentGroups.includes(group)
                    ? currentGroups.filter((item) => item !== group)
                    : [...currentGroups, group]
                );
              }}
            >
              <Text style={{ fontSize: 16 }}>
                {activityGroups.includes(group) ? '☑' : '☐'} {group}
              </Text>
            </TouchableOpacity>
          ))}

          {/* Overskrift til valg af ledere. */}
          <Text style={styles.formLabel}>Aktivitetsledere</Text>

          {/* Viser alle aktive ledere, som kan vælges til aktiviteten. */}
          {allLeaders.map((leader) => (
            <TouchableOpacity
              key={leader.LeaderId}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 10,
                marginBottom: 5,
                backgroundColor: activityLeaderIds.includes(leader.LeaderId)
                  ? '#d6eadf'
                  : '#f2f2f2',
                borderRadius: 8,
              }}
              onPress={() => {
                setActivityLeaderIds((currentLeaders) =>
                  currentLeaders.includes(leader.LeaderId)
                    ? currentLeaders.filter((id) => id !== leader.LeaderId)
                    : [...currentLeaders, leader.LeaderId]
                );
              }}
            >
              <Text style={{ fontSize: 16 }}>
                {activityLeaderIds.includes(leader.LeaderId) ? '☑' : '☐'} {leader.Name}
              </Text>
            </TouchableOpacity>
          ))}

          {/* Felt til aktivitetens starttidspunkt. */}
          <Text style={styles.formLabel}>Starttidspunkt</Text>
          <TouchableOpacity
            style={styles.formInput}
            onPress={() => setActivityTimePickerTarget('start')}
          >
            <Text>{activityStartTime || 'Vælg starttidspunkt'}</Text>
          </TouchableOpacity>

          {/* Felt til aktivitetens sluttidspunkt. */}
          <Text style={styles.formLabel}>Sluttidspunkt</Text>
          <TouchableOpacity
            style={styles.formInput}
            onPress={() => setActivityTimePickerTarget('end')}
          >
            <Text>{activityEndTime || 'Vælg sluttidspunkt'}</Text>
          </TouchableOpacity>

          {/* Tidsvælger til valg af timer og minutter. */}
          {activityTimePickerTarget !== null && (
            <DateTimePicker
              value={(() => {
                const time =
                  activityTimePickerTarget === 'start'
                    ? activityStartTime || '10:00'
                    : activityEndTime || '12:00';

                const [hours, minutes] = time.split(':').map(Number);
                const pickerTime = new Date();
                pickerTime.setHours(hours, minutes, 0, 0);
                return pickerTime;
              })()}
              mode="time"
              display="clock"
              is24Hour={true}
              onChange={(event, selectedTime) => {
                if (event.type === 'set' && selectedTime) {
                  const hours = String(selectedTime.getHours()).padStart(2, '0');
                  const minutes = String(selectedTime.getMinutes()).padStart(2, '0');
                  const time = `${hours}:${minutes}`;

                  if (activityTimePickerTarget === 'start') {
                    setActivityStartTime(time);
                  } else {
                    setActivityEndTime(time);
                  }
                }

                setActivityTimePickerTarget(null);
              }}
            />
          )}

          {/* Felt til aktivitetens startdato. */}
          <Text style={styles.formLabel}>Startdato</Text>
          <TouchableOpacity
            style={styles.formInput}
            onPress={() => {
              setActivityDatePickerTarget('start');
              setActivityDatePickerMonth(new Date());
            }}
          >
            <Text>
              {activityStartDate || 'Vælg startdato'}
            </Text>
          </TouchableOpacity>

          {/* Slutdato vises kun, hvis flere dage er valgt. */}
          {activityDuration === 'multiple' && (
            <>
              <Text style={styles.formLabel}>Slutdato</Text>
              <TouchableOpacity
                style={styles.formInput}
                onPress={() => {
                  setActivityDatePickerTarget('end');
                  setActivityDatePickerMonth(new Date());
                }}
              >
                <Text>
                  {activityEndDate || 'Vælg slutdato'}
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* Kalender til valg af aktivitetens dato. */}
          {activityDatePickerTarget !== null && (
            <View style={styles.datePickerContainer}>
              <View style={styles.datePickerHeader}>
                <TouchableOpacity
                  onPress={() => changeActivityDatePickerMonth(-1)}
                >
                  <Text style={styles.datePickerArrow}>‹</Text>
                </TouchableOpacity>

                <Text style={styles.datePickerTitle}>
                  {activityDatePickerMonth.toLocaleDateString('da-DK', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </Text>

                <TouchableOpacity
                  onPress={() => changeActivityDatePickerMonth(1)}
                >
                  <Text style={styles.datePickerArrow}>›</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.datePickerGrid}>
                {weekdays.map((day) => (
                  <Text key={day} style={styles.datePickerWeekday}>
                    {day}
                  </Text>
                ))}

                {Array.from(
                  { length: activityDatePickerStartDay },
                  (_, index) => (
                    <View key={`empty-${index}`} style={styles.datePickerDay} />
                  )
                )}

                {Array.from(
                  { length: activityDatePickerDays },
                  (_, index) => {
                    const day = index + 1;

                    return (
                      <TouchableOpacity
                        key={day}
                        style={styles.datePickerDay}
                        onPress={() => {
                          const selectedDate =
                            `${String(day).padStart(2, '0')}-` +
                            `${String(activityDatePickerMonth.getMonth() + 1).padStart(2, '0')}-` +
                            `${activityDatePickerMonth.getFullYear()}`;

                          if (activityDatePickerTarget === 'start') {
                            setActivityStartDate(selectedDate);
                          } else {
                            setActivityEndDate(selectedDate);
                          }

                          setActivityDatePickerTarget(null);
                        }}
                      >
                        <Text style={styles.datePickerDayText}>
                          {day}
                        </Text>
                      </TouchableOpacity>
                    );
                  }
                )}
              </View>

              <TouchableOpacity
                onPress={() => setActivityDatePickerTarget(null)}
              >
                <Text style={styles.datePickerClose}>Luk kalender</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Felt til beskrivelse af aktiviteten. */}
          <Text style={styles.formLabel}>Beskrivelse</Text>
          <TextInput
            style={[styles.formInput, { height: 110, textAlignVertical: 'top' }]}
            placeholder="Beskriv hvad aktiviteten går ud på..."
            value={activityDescription}
            onChangeText={setActivityDescription}
            multiline
          />
          {/* Knap til at gemme den nye aktivitet. */}
          <TouchableOpacity
            style={{
              backgroundColor: '#176B3A',
              padding: 15,
              borderRadius: 10,
              alignItems: 'center',
              marginTop: 20,
              marginBottom: 30,
            }}
            onPress={saveActivity}
          >
            {/* Viser den rigtige tekst, afhængigt af om vi opretter eller redigerer. */}
            <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>
              {editingActivityId !== null ? 'Gem ændringer' : 'Gem aktivitet'}
            </Text>
          </TouchableOpacity>

          

        </ScrollView>
      ) : (
        <View>
          <Text>Side ikke fundet</Text>
        </View>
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
  campDayButton: {
  backgroundColor: '#0055A4',
  borderRadius: 20,
  },
  campDayText: {
  color: '#FFFFFF',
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
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    elevation: 2,
  },
  menuIcon: { fontSize: 29, marginRight: 16 },
  menuText: { flex: 1 },
  menuTitle: { fontSize: 17, fontWeight: 'bold', color: '#173D2A' },

  groupName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#173D2A',
  },

  menuDescription: { fontSize: 13, color: '#718078', marginTop: 4 },
  activityDurationButton: {
    backgroundColor: '#D5DED7',
    borderRadius: 20,
    padding: 12,
    marginRight: 10,
  },
   // Udseendet af pilen på hovedmenuens kort.
  arrow: {
    fontSize: 26,
    color: '#176B3A',
    marginLeft: 10,
  },
  activityDurationButtonText: {
    color: '#26382D',
    fontSize: 14,
    fontWeight: 'bold',
  },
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
  },

  // Overskriften over deltagerantallene.
  participantHeading: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#173D2A',
    marginTop: 25,
    marginBottom: 10,
  },

  // Række med holdnavn og deltagerantal.
  participantRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },

  // Holdets navn.
  participantLabel: {
    flex: 1,
    fontSize: 14,
    color: '#173D2A',
  },

  // Feltet til deltagerantal.
  participantInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D5DED7',
    borderRadius: 8,
    padding: 8,
    width: 75,
    textAlign: 'center',
  },
  // Styles til datovælgeren.
  datePickerContainer: {
    backgroundColor: '#f2f2f2',
    padding: 12,
    borderRadius: 10,
    marginTop: 10,
    marginBottom: 15,
  },
  // Headeren i datovælgeren med måned og år samt pile til at skifte måned.
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  // Pile til at skifte måned i datovælgeren.
  datePickerArrow: {
    fontSize: 28,
    color: '#0055A4',
    paddingHorizontal: 12,
  },
  // Overskriften med den valgte måned og år i datovælgeren.
  datePickerTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  // Gitteret med ugedage og datoer i datovælgeren.
  datePickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  // Ugedagene øverst i datovælgeren.
  datePickerWeekday: {
    width: '14.28%',
    textAlign: 'center',
    fontWeight: 'bold',
    paddingVertical: 8,
  },
  // Hver enkelt dag i datovælgeren.
  datePickerDay: {
    width: '14.28%',
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Teksten for hver dag i datovælgeren.
  datePickerDayText: {
    fontSize: 15,
  },
  // Knap til at lukke datovælgeren uden at vælge en dato.
  datePickerClose: {
    color: '#0055A4',
    textAlign: 'center',
    fontWeight: 'bold',
    marginTop: 12,
  },
});
