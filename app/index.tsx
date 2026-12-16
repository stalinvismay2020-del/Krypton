import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Speech from "expo-speech";
import { sendChat, type ChatMessage } from "../lib/api";

type Message = ChatMessage & { id: string };

export default function HomeScreen() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "KRYPTON online. What would you like to work on?",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    const text = draft.trim();
    if (!text || busy) return;

    const next: Message[] = [...messages, { id: String(Date.now()), role: "user", content: text }];
    setMessages(next);
    setDraft("");
    setError("");
    setBusy(true);

    try {
      const answer = await sendChat(next.map(({ role, content }) => ({ role, content })));
      setMessages([...next, { id: String(Date.now() + 1), role: "assistant", content: answer }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function speak(text: string) {
    Speech.stop();
    Speech.speak(text, { language: "en-IN", rate: 0.96 });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logo}><Text style={styles.logoText}>K</Text></View>
            <View>
              <Text style={styles.brand}>KRYPTON</Text>
              <Text style={styles.status}>PERSONAL AI · V1</Text>
            </View>
          </View>
          <View style={styles.online}><View style={styles.dot} /><Text style={styles.onlineText}>READY</Text></View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>YOUR INTELLIGENCE, YOUR CONTROL</Text>
          <Text style={styles.title}>What can I help{ "\n" }you build today?</Text>
          <Text style={styles.subtitle}>Ask a question, explore an idea, or solve a problem.</Text>
        </View>

        <FlatList
          style={styles.list}
          contentContainerStyle={styles.messages}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.aiBubble]}>
              <Text style={styles.role}>{item.role === "user" ? "YOU" : "KRYPTON"}</Text>
              <Text style={styles.message}>{item.content}</Text>
              {item.role === "assistant" && item.id !== "welcome" ? (
                <Pressable onPress={() => speak(item.content)} style={styles.speak}>
                  <Text style={styles.speakText}>▶  SPEAK</Text>
                </Pressable>
              ) : null}
            </View>
          )}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message KRYPTON..."
            placeholderTextColor="#777B89"
            multiline
            maxLength={8000}
            style={styles.input}
            editable={!busy}
            onSubmitEditing={submit}
          />
          <Pressable onPress={submit} disabled={busy || !draft.trim()} style={[styles.send, (busy || !draft.trim()) && styles.sendDisabled]}>
            {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.sendText}>↑</Text>}
          </Pressable>
        </View>
        <Text style={styles.footer}>AI responses may be inaccurate. Verify important information.</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#08090D" },
  container: { flex: 1, paddingHorizontal: 18 },
  header: { height: 68, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "#20222B" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  logo: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#6D3CF5", alignItems: "center", justifyContent: "center" },
  logoText: { color: "#FFFFFF", fontSize: 23, fontWeight: "900" },
  brand: { color: "#FFFFFF", fontSize: 16, fontWeight: "900", letterSpacing: 2 },
  status: { color: "#85899A", fontSize: 9, letterSpacing: 1.6, marginTop: 3 },
  online: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 5, backgroundColor: "#63D7A0" },
  onlineText: { color: "#A6ACBA", fontSize: 10, letterSpacing: 1 },
  hero: { paddingTop: 27, paddingBottom: 16 },
  eyebrow: { color: "#A88BFF", fontSize: 9, letterSpacing: 2, fontWeight: "700" },
  title: { color: "#F6F5FA", fontSize: 31, fontWeight: "800", lineHeight: 38, marginTop: 10 },
  subtitle: { color: "#9699A8", fontSize: 13, marginTop: 8 },
  list: { flex: 1 },
  messages: { gap: 12, paddingVertical: 12 },
  bubble: { borderRadius: 17, padding: 14, maxWidth: "94%" },
  aiBubble: { alignSelf: "flex-start", backgroundColor: "#151720", borderWidth: 1, borderColor: "#282B38" },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#35216B" },
  role: { color: "#B7A2FF", fontSize: 9, letterSpacing: 1.5, fontWeight: "800", marginBottom: 7 },
  message: { color: "#F3F2F8", fontSize: 14, lineHeight: 21 },
  speak: { alignSelf: "flex-start", marginTop: 10, paddingVertical: 5 },
  speakText: { color: "#B7A2FF", fontSize: 10, letterSpacing: 1, fontWeight: "700" },
  composer: { minHeight: 58, maxHeight: 130, flexDirection: "row", alignItems: "center", backgroundColor: "#151720", borderColor: "#343746", borderWidth: 1, borderRadius: 18, paddingLeft: 14, paddingRight: 7, marginTop: 8 },
  input: { flex: 1, color: "#FFFFFF", fontSize: 14, paddingTop: 12, paddingBottom: 12, maxHeight: 110 },
  send: { width: 43, height: 43, borderRadius: 14, backgroundColor: "#754BFA", alignItems: "center", justifyContent: "center" },
  sendDisabled: { opacity: 0.4 },
  sendText: { color: "#FFFFFF", fontSize: 25, fontWeight: "700", marginTop: -3 },
  error: { color: "#FF9292", fontSize: 12, marginTop: 8 },
  footer: { color: "#686D7C", fontSize: 9, textAlign: "center", paddingVertical: 10 },
});
