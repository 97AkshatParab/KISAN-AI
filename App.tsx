import "react-native-gesture-handler";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import * as Speech from "expo-speech";
import i18n from "i18next";
import React, { useEffect, useMemo, useState } from "react";
import { I18nextProvider, useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { initReactI18next } from "react-i18next";

type TabKey = "home" | "detect" | "market" | "farm" | "community";
type LanguageCode = "en" | "mr" | "hi" | "ta" | "te" | "kn" | "gu" | "pa" | "ml" | "or" | "ur" | "bn";
type Issue = {
  id: string;
  crop: string;
  disease: string;
  confidence: number;
  symptoms: string[];
  dosage: string;
  remedy: string;
};
type MarketRate = {
  crop: string;
  mandi: string;
  modalPrice: number;
  updatedAt: string;
  trend: "up" | "down" | "flat";
};
type Weather = {
  district: string;
  temperatureC: number;
  humidity: number;
  rainfallMm: number;
  condition: string;
};
type Field = {
  id: string;
  name: string;
  crop: string;
  areaAcres: number;
  expectedYieldQuintal: number;
  healthScore: number;
};
type Post = {
  id: string;
  author: string;
  title: string;
  body: string;
  replies: number;
  flagged?: boolean;
};
type HistoryItem = {
  id: string;
  disease: string;
  crop: string;
  timestamp: string;
};

const palette = {
  background: "#F6F0D5",
  surface: "#FFF9E8",
  card: "#FFFDF5",
  primary: "#2F7D32",
  secondary: "#E2A72E",
  text: "#1F2A1F",
  muted: "#66756A",
  border: "#E7D7B1",
  alert: "#BA4028",
  sky: "#D6E8F6",
  soil: "#8A5133"
};

const storageKeys = {
  language: "kisanai/language",
  issues: "kisanai/issues",
  weather: "kisanai/weather",
  market: "kisanai/market",
  fields: "kisanai/fields",
  posts: "kisanai/posts",
  history: "kisanai/history"
};

const supportedLanguages: { code: LanguageCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "mr", label: "Marathi" },
  { code: "hi", label: "Hindi" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "kn", label: "Kannada" },
  { code: "gu", label: "Gujarati" },
  { code: "pa", label: "Punjabi" },
  { code: "ml", label: "Malayalam" },
  { code: "or", label: "Odia" },
  { code: "ur", label: "Urdu" },
  { code: "bn", label: "Bangla" }
];

const seedIssues: Issue[] = [
  {
    id: "1",
    crop: "Rice",
    disease: "Rice Blast",
    confidence: 0.95,
    symptoms: ["Diamond lesions", "Whitish center", "Leaf tip burn"],
    dosage: "Tricyclazole 0.6 g/L at tillering stage",
    remedy: "Reduce dense nitrogen application and improve drainage."
  },
  {
    id: "2",
    crop: "Rice",
    disease: "Bacterial Blight",
    confidence: 0.92,
    symptoms: ["Yellow leaf edge", "Wavy lesions", "Dry tips"],
    dosage: "Copper oxychloride 2.5 g/L with sticker",
    remedy: "Use clean seed and avoid standing water for long periods."
  },
  {
    id: "3",
    crop: "Chilli",
    disease: "Powdery Mildew",
    confidence: 0.9,
    symptoms: ["White powder", "Leaf curling", "Flower drop"],
    dosage: "Wettable sulphur 2 g/L",
    remedy: "Open the canopy and avoid late evening irrigation."
  }
];

const seedWeather: Weather[] = [
  { district: "Nashik", temperatureC: 31, humidity: 74, rainfallMm: 6, condition: "Cloudy with light showers" },
  { district: "Pune", temperatureC: 33, humidity: 61, rainfallMm: 2, condition: "Warm with patchy clouds" }
];

const seedMarket: MarketRate[] = [
  { crop: "Onion", mandi: "APMC Vashi", modalPrice: 1820, updatedAt: "2026-03-19 11:00", trend: "up" },
  { crop: "Tomato", mandi: "APMC Vashi", modalPrice: 1460, updatedAt: "2026-03-19 11:00", trend: "down" },
  { crop: "Rice", mandi: "e-NAM Mumbai", modalPrice: 2485, updatedAt: "2026-03-19 10:45", trend: "flat" }
];

const seedFields: Field[] = [
  { id: "field-1", name: "North Plot", crop: "Onion", areaAcres: 2.3, expectedYieldQuintal: 18.2, healthScore: 88 },
  { id: "field-2", name: "Canal Side", crop: "Rice", areaAcres: 1.6, expectedYieldQuintal: 12.8, healthScore: 82 }
];

const seedPosts: Post[] = [
  {
    id: "post-1",
    author: "Savita Patil",
    title: "How should I reduce thrips in onion?",
    body: "Leaves are curling under drip irrigation. Which spray is safest?",
    replies: 12
  },
  {
    id: "post-2",
    author: "Arvind Jadhav",
    title: "Early treatment for rice blight",
    body: "Leaf edges are turning yellow. Should I spray copper now?",
    replies: 7
  }
];

const resources = {
  en: {
    translation: {
      home: "Home",
      detect: "Detect",
      market: "Market",
      farm: "Farm",
      community: "Community",
      hero: "Precision agriculture for every field",
      quickScan: "Quick Scan",
      voice: "Voice Command",
      offline: "Offline first",
      alerts: "Outbreak alerts",
      marketPulse: "Market pulse",
      explain: "Explain in local language",
      treatments: "Treatments",
      history: "History",
      forum: "Forum"
    }
  },
  mr: {
    translation: {
      home: "Home",
      detect: "Detect",
      market: "Market",
      farm: "Farm",
      community: "Community",
      hero: "Precision agriculture for every field",
      quickScan: "Quick Scan",
      voice: "Voice Command",
      offline: "Offline first",
      alerts: "Outbreak alerts",
      marketPulse: "Market pulse",
      explain: "Explain in local language",
      treatments: "Treatments",
      history: "History",
      forum: "Forum"
    }
  },
  hi: {
    translation: {
      home: "Home",
      detect: "Detect",
      market: "Market",
      farm: "Farm",
      community: "Community",
      hero: "Precision agriculture for every field",
      quickScan: "Quick Scan",
      voice: "Voice Command",
      offline: "Offline first",
      alerts: "Outbreak alerts",
      marketPulse: "Market pulse",
      explain: "Explain in local language",
      treatments: "Treatments",
      history: "History",
      forum: "Forum"
    }
  }
} as const;

void i18n.use(initReactI18next).init({
  compatibilityJSON: "v4",
  resources,
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false }
});

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldShowAlert: true
  })
});

function AppContent() {
  const { t } = useTranslation();
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<TabKey>("home");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [weather, setWeather] = useState<Weather[]>([]);
  const [market, setMarket] = useState<MarketRate[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [voiceText, setVoiceText] = useState("Show rice blast medicines");
  const [llmText, setLlmText] = useState("");
  const [fertilizerAcre, setFertilizerAcre] = useState("1");
  const [cropName, setCropName] = useState("Rice");
  const [locationName, setLocationName] = useState("Checking location...");

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const languageValue = (await AsyncStorage.getItem(storageKeys.language)) as LanguageCode | null;
      const lang = languageValue ?? "en";
      await i18n.changeLanguage(lang);

      const entries = [
        [storageKeys.issues, seedIssues],
        [storageKeys.weather, seedWeather],
        [storageKeys.market, seedMarket],
        [storageKeys.fields, seedFields],
        [storageKeys.posts, seedPosts],
        [storageKeys.history, []]
      ] as const;

      for (const [key, fallback] of entries) {
        const cached = await AsyncStorage.getItem(key);
        if (!cached) {
          await AsyncStorage.setItem(key, JSON.stringify(fallback));
        }
      }

      const [issueValue, weatherValue, marketValue, fieldValue, postValue, historyValue] = await Promise.all([
        AsyncStorage.getItem(storageKeys.issues),
        AsyncStorage.getItem(storageKeys.weather),
        AsyncStorage.getItem(storageKeys.market),
        AsyncStorage.getItem(storageKeys.fields),
        AsyncStorage.getItem(storageKeys.posts),
        AsyncStorage.getItem(storageKeys.history)
      ]);

      await Location.requestForegroundPermissionsAsync();
      await Notifications.requestPermissionsAsync();

      const currentLocation = await Location.getCurrentPositionAsync({}).catch(() => null);
      if (currentLocation) {
        setLocationName(`${currentLocation.coords.latitude.toFixed(3)}, ${currentLocation.coords.longitude.toFixed(3)}`);
      } else {
        setLocationName("Mumbai region");
      }

      if (active) {
        setLanguage(lang);
        setIssues(JSON.parse(issueValue ?? "[]"));
        setWeather(JSON.parse(weatherValue ?? "[]"));
        setMarket(JSON.parse(marketValue ?? "[]"));
        setFields(JSON.parse(fieldValue ?? "[]"));
        setPosts(JSON.parse(postValue ?? "[]"));
        setHistory(JSON.parse(historyValue ?? "[]"));
        setSelectedIssue(JSON.parse(issueValue ?? "[]")[0] ?? null);
        setReady(true);
      }
    };

    bootstrap().catch(() => setReady(true));

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setMarket((current) => {
        const next = current.map((entry, index) => ({
          ...entry,
          modalPrice: entry.modalPrice + (index === 0 ? 15 : index === 1 ? -10 : 0),
          updatedAt: "2026-03-19 11:15"
        }));
        void AsyncStorage.setItem(storageKeys.market, JSON.stringify(next));
        return next;
      });
    }, 15 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  const fertilizerPlan = useMemo(() => {
    const acres = Number(fertilizerAcre) || 0;
    const presets: Record<string, { n: number; p: number; k: number }> = {
      Rice: { n: 50, p: 25, k: 25 },
      Onion: { n: 55, p: 30, k: 35 },
      Tomato: { n: 60, p: 30, k: 30 }
    };
    const preset = presets[cropName] ?? presets.Rice;
    return {
      n: Math.round(preset.n * acres),
      p: Math.round(preset.p * acres),
      k: Math.round(preset.k * acres)
    };
  }, [cropName, fertilizerAcre]);

  const explanation = useMemo(() => {
    if (!selectedIssue) {
      return "Run a scan to see disease explanations.";
    }
    return `${selectedIssue.disease} in ${selectedIssue.crop} is likely spreading due to field moisture and canopy stress. Spray ${selectedIssue.dosage}. ${selectedIssue.remedy}`;
  }, [selectedIssue]);

  const saveHistory = async (issue: Issue) => {
    const nextItem: HistoryItem = {
      id: `${Date.now()}`,
      disease: issue.disease,
      crop: issue.crop,
      timestamp: new Date().toISOString()
    };
    const next = [nextItem, ...history].slice(0, 20);
    setHistory(next);
    await AsyncStorage.setItem(storageKeys.history, JSON.stringify(next));
  };

  const runMockDetection = async () => {
    const next = issues[0] ?? seedIssues[0];
    setSelectedIssue(next);
    setLlmText(`${next.disease}: ${explanation}`);
    await saveHistory(next);
  };

  const speakExplanation = () => {
    Speech.speak(explanation, { language });
  };

  const switchLanguage = async (code: LanguageCode) => {
    setLanguage(code);
    await i18n.changeLanguage(code);
    await AsyncStorage.setItem(storageKeys.language, code);
  };

  const addPost = async () => {
    const nextPost: Post = {
      id: `${Date.now()}`,
      author: "You",
      title: `Field update from ${locationName}`,
      body: voiceText,
      replies: 0,
      flagged: voiceText.toLowerCase().includes("buy pesticide now cheap")
    };
    const next = [nextPost, ...posts];
    setPosts(next);
    await AsyncStorage.setItem(storageKeys.posts, JSON.stringify(next));
  };

  if (!ready) {
    return (
      <View style={styles.loading}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>KISAN AI</Text>
          <Text style={styles.heroTitle}>{t("hero")}</Text>
          <Text style={styles.heroSubtitle}>
            YOLOv8-ready detection, multilingual guidance, offline data cache, and a 5-tab farmer workflow.
          </Text>
          <View style={styles.languageRow}>
            {supportedLanguages.slice(0, 4).map((entry) => (
              <Pressable
                key={entry.code}
                onPress={() => void switchLanguage(entry.code)}
                style={[styles.languageChip, language === entry.code && styles.languageChipActive]}
              >
                <Text style={[styles.languageChipText, language === entry.code && styles.languageChipTextActive]}>
                  {entry.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.tabBar}>
          {(["home", "detect", "market", "farm", "community"] as TabKey[]).map((item) => (
            <Pressable
              key={item}
              onPress={() => setTab(item)}
              style={[styles.tabButton, tab === item && styles.tabButtonActive]}
            >
              <Text style={[styles.tabText, tab === item && styles.tabTextActive]}>{t(item)}</Text>
            </Pressable>
          ))}
        </View>

        {tab === "home" ? (
          <HomeTab
            weather={weather}
            market={market}
            fertilizerPlan={fertilizerPlan}
            fertilizerAcre={fertilizerAcre}
            setFertilizerAcre={setFertilizerAcre}
            cropName={cropName}
            setCropName={setCropName}
            onQuickScan={() => void runMockDetection()}
            locationName={locationName}
          />
        ) : null}

        {tab === "detect" ? (
          <DetectTab
            selectedIssue={selectedIssue}
            llmText={llmText || explanation}
            history={history}
            voiceText={voiceText}
            setVoiceText={setVoiceText}
            onRun={() => void runMockDetection()}
            onSpeak={speakExplanation}
          />
        ) : null}

        {tab === "market" ? <MarketTab market={market} /> : null}
        {tab === "farm" ? <FarmTab fields={fields} locationName={locationName} /> : null}
        {tab === "community" ? <CommunityTab posts={posts} voiceText={voiceText} setVoiceText={setVoiceText} onPost={addPost} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function HomeTab(props: {
  weather: Weather[];
  market: MarketRate[];
  fertilizerPlan: { n: number; p: number; k: number };
  fertilizerAcre: string;
  setFertilizerAcre: (value: string) => void;
  cropName: string;
  setCropName: (value: string) => void;
  onQuickScan: () => void;
  locationName: string;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Card title="Dashboard">
        <Text style={styles.metricLine}>Live GPS context: {props.locationName}</Text>
        <Text style={styles.metricLine}>Offline diagnosis cache: ready</Text>
        <Text style={styles.metricLine}>Voice languages configured: 12</Text>
      </Card>

      <Card title="Weather + Alerts">
        {props.weather.map((item) => (
          <View key={item.district} style={styles.rowBetween}>
            <View>
              <Text style={styles.cardHeadline}>{item.district}</Text>
              <Text style={styles.cardSubtle}>{item.condition}</Text>
            </View>
            <Text style={styles.metricValue}>{item.temperatureC}C</Text>
          </View>
        ))}
        <Text style={styles.alertText}>{t("alerts")}: High rice blast humidity risk in Nashik this week.</Text>
      </Card>

      <Card title="Quick Actions">
        <View style={styles.actionRow}>
          <ActionPill label={t("quickScan")} onPress={props.onQuickScan} />
          <ActionPill label={t("voice")} onPress={props.onQuickScan} />
          <ActionPill label={t("offline")} onPress={props.onQuickScan} />
        </View>
      </Card>

      <Card title="Fertilizer Calculator">
        <TextInput value={props.cropName} onChangeText={props.setCropName} style={styles.input} placeholder="Crop" />
        <TextInput
          value={props.fertilizerAcre}
          onChangeText={props.setFertilizerAcre}
          style={styles.input}
          keyboardType="numeric"
          placeholder="Acres"
        />
        <Text style={styles.metricLine}>Recommended N-P-K: {props.fertilizerPlan.n}-{props.fertilizerPlan.p}-{props.fertilizerPlan.k} kg</Text>
      </Card>

      <Card title="Market Pulse">
        {props.market.map((item) => (
          <Text key={item.crop} style={styles.metricLine}>
            {item.crop}: Rs {item.modalPrice}/q at {item.mandi}
          </Text>
        ))}
      </Card>
    </>
  );
}

function DetectTab(props: {
  selectedIssue: Issue | null;
  llmText: string;
  history: HistoryItem[];
  voiceText: string;
  setVoiceText: (value: string) => void;
  onRun: () => void;
  onSpeak: () => void;
}) {
  return (
    <>
      <Card title="YOLOv8 Detection Pipeline">
        <Text style={styles.metricLine}>CameraFrame -> resize 640x640 -> normalize -> TFLite -> NMS -> overlay -> LLM</Text>
        <View style={styles.actionRow}>
          <ActionPill label="Scan Photo" onPress={props.onRun} />
          <ActionPill label="Use Gallery" onPress={props.onRun} />
          <ActionPill label="Speak Result" onPress={props.onSpeak} />
        </View>
        <View style={styles.overlayBox}>
          <Text style={styles.overlayText}>Bounding box preview</Text>
          <View style={styles.boundingBox} />
        </View>
      </Card>

      <Card title="Diagnosis">
        <Text style={styles.cardHeadline}>{props.selectedIssue?.disease ?? "No issue selected"}</Text>
        <Text style={styles.cardSubtle}>Crop: {props.selectedIssue?.crop ?? "-"}</Text>
        <Text style={styles.metricLine}>Confidence: {Math.round((props.selectedIssue?.confidence ?? 0) * 100)}%</Text>
        <Text style={styles.metricLine}>Symptoms: {(props.selectedIssue?.symptoms ?? []).join(", ")}</Text>
      </Card>

      <Card title="LLM Explanation">
        <Text style={styles.metricLine}>{props.llmText}</Text>
      </Card>

      <Card title="Treatments">
        <Text style={styles.metricLine}>Dosage: {props.selectedIssue?.dosage ?? "-"}</Text>
        <Text style={styles.metricLine}>Advice: {props.selectedIssue?.remedy ?? "-"}</Text>
      </Card>

      <Card title="Voice Command">
        <TextInput value={props.voiceText} onChangeText={props.setVoiceText} style={styles.input} />
        <Text style={styles.cardSubtle}>Example: Show rice blast medicines in Marathi</Text>
      </Card>

      <Card title="Offline History">
        {props.history.length === 0 ? <Text style={styles.cardSubtle}>No scan history yet.</Text> : null}
        {props.history.map((item) => (
          <Text key={item.id} style={styles.metricLine}>
            {item.crop} - {item.disease} - {item.timestamp.slice(0, 16)}
          </Text>
        ))}
      </Card>
    </>
  );
}

function MarketTab({ market }: { market: MarketRate[] }) {
  return (
    <>
      <Card title="APMC + e-NAM Rates">
        {market.map((item) => (
          <View key={`${item.crop}-${item.mandi}`} style={styles.marketRow}>
            <View>
              <Text style={styles.cardHeadline}>{item.crop}</Text>
              <Text style={styles.cardSubtle}>{item.mandi}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.metricValue}>Rs {item.modalPrice}</Text>
              <Text style={styles.cardSubtle}>Updated {item.updatedAt}</Text>
            </View>
          </View>
        ))}
      </Card>

      <Card title="Sell Now">
        <Text style={styles.metricLine}>UPI checkout path ready for e-NAM direct marketplace integration.</Text>
        <Text style={styles.metricLine}>Best action: Hold onion for 24 hours based on current Vashi trend.</Text>
      </Card>

      <Card title="Price Prediction">
        <Text style={styles.metricLine}>Onion: +3.2% expected over next 2 days</Text>
        <Text style={styles.metricLine}>Tomato: -1.8% expected over next 2 days</Text>
      </Card>
    </>
  );
}

function FarmTab({ fields, locationName }: { fields: Field[]; locationName: string }) {
  return (
    <>
      <Card title="GPS Field Mapping">
        <Text style={styles.metricLine}>Current field cluster: {locationName}</Text>
        <Text style={styles.metricLine}>Variable rate prescription zone map is ready for GIS overlay hookup.</Text>
      </Card>

      <Card title="Yield Forecast">
        {fields.map((field) => (
          <View key={field.id} style={styles.marketRow}>
            <View>
              <Text style={styles.cardHeadline}>{field.name}</Text>
              <Text style={styles.cardSubtle}>
                {field.crop} · {field.areaAcres} acres
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.metricValue}>{field.expectedYieldQuintal} q</Text>
              <Text style={styles.cardSubtle}>Health {field.healthScore}/100</Text>
            </View>
          </View>
        ))}
      </Card>

      <Card title="Field History">
        <Text style={styles.metricLine}>Last irrigation: 18 Mar 2026</Text>
        <Text style={styles.metricLine}>Last fungicide spray: 16 Mar 2026</Text>
        <Text style={styles.metricLine}>PDF export can be attached through expo-file-system + expo-sharing next.</Text>
      </Card>
    </>
  );
}

function CommunityTab(props: {
  posts: Post[];
  voiceText: string;
  setVoiceText: (value: string) => void;
  onPost: () => void;
}) {
  return (
    <>
      <Card title="Community Forum">
        {props.posts.map((post) => (
          <View key={post.id} style={styles.postCard}>
            <Text style={styles.cardHeadline}>{post.title}</Text>
            <Text style={styles.cardSubtle}>By {post.author}</Text>
            <Text style={styles.metricLine}>{post.body}</Text>
            <Text style={styles.cardSubtle}>
              Replies: {post.replies} {post.flagged ? "· AI moderation review" : ""}
            </Text>
          </View>
        ))}
      </Card>

      <Card title="Ask Community or Experts">
        <TextInput
          value={props.voiceText}
          onChangeText={props.setVoiceText}
          style={[styles.input, styles.multilineInput]}
          multiline
          placeholder="Share your crop question"
        />
        <ActionPill label="Publish Update" onPress={props.onPost} />
      </Card>
    </>
  );
}

function Card(props: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{props.title}</Text>
      <View style={styles.cardBody}>{props.children}</View>
    </View>
  );
}

function ActionPill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.actionPill}>
      <Text style={styles.actionPillText}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <AppContent />
      </I18nextProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.background
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.background
  },
  container: {
    padding: 16,
    gap: 16
  },
  hero: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: palette.border
  },
  eyebrow: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.5,
    textTransform: "uppercase"
  },
  heroTitle: {
    marginTop: 8,
    color: palette.text,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800"
  },
  heroSubtitle: {
    marginTop: 8,
    color: palette.muted,
    fontSize: 15,
    lineHeight: 22
  },
  languageRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 16
  },
  languageChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: palette.background
  },
  languageChipActive: {
    backgroundColor: palette.primary
  },
  languageChipText: {
    color: palette.text,
    fontSize: 12,
    fontWeight: "700"
  },
  languageChipTextActive: {
    color: "#FFFFFF"
  },
  tabBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  tabButton: {
    flexGrow: 1,
    minWidth: "18%",
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: "center"
  },
  tabButtonActive: {
    backgroundColor: palette.primary
  },
  tabText: {
    color: palette.text,
    fontWeight: "700",
    fontSize: 13
  },
  tabTextActive: {
    color: "#FFFFFF"
  },
  card: {
    backgroundColor: palette.card,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.border
  },
  cardTitle: {
    color: palette.text,
    fontSize: 19,
    fontWeight: "800"
  },
  cardBody: {
    marginTop: 12,
    gap: 10
  },
  cardHeadline: {
    color: palette.text,
    fontSize: 16,
    fontWeight: "700"
  },
  cardSubtle: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 18
  },
  metricLine: {
    color: palette.text,
    fontSize: 14,
    lineHeight: 20
  },
  metricValue: {
    color: palette.primary,
    fontSize: 18,
    fontWeight: "800"
  },
  alertText: {
    color: palette.alert,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700"
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  actionPill: {
    backgroundColor: palette.secondary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999
  },
  actionPillText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: "800"
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: palette.text
  },
  multilineInput: {
    minHeight: 96,
    textAlignVertical: "top"
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  overlayBox: {
    height: 160,
    borderRadius: 18,
    backgroundColor: palette.sky,
    borderWidth: 1,
    borderColor: palette.border,
    justifyContent: "center",
    alignItems: "center"
  },
  overlayText: {
    position: "absolute",
    top: 12,
    left: 12,
    color: palette.muted,
    fontWeight: "700"
  },
  boundingBox: {
    width: 180,
    height: 90,
    borderColor: palette.alert,
    borderWidth: 3,
    borderRadius: 12
  },
  marketRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  postCard: {
    backgroundColor: palette.surface,
    borderRadius: 16,
    padding: 14,
    gap: 6
  }
});
