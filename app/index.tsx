import { useEffect, useRef, useState } from "react";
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
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "../lib/supabase";
import { sendChat, type ChatMessage } from "../lib/api";
import KryptonMascot from "../KryptonMascot";

type Message = ChatMessage & { id: string; created_at?: string };

export default function HomeScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");

  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [mascotState, setMascotState] = useState<"idle" | "thinking" | "speaking">("idle");
  const [error, setError] = useState("");
  const [providerLabel, setProviderLabel] = useState("");
  const [historyReady, setHistoryReady] = useState(false);
  const conversationId = useRef<string | null>(null);
  const userRef = useRef<User | null>(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) setAuthError(sessionError.message);
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) setIsGuest(false);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadHistory() {
      const user = session?.user;
      userRef.current = user || null;
      conversationId.current = null;
      setHistoryReady(false);
      if (!user && !isGuest) {
        setMessages([]);
        setHistoryReady(true);
        return;
      }

      const localKey = user ? `krypton:messages:${user.id}` : "krypton:messages:guest";
      let localMessages: Message[] = [];
      try {
        const stored = await AsyncStorage.getItem(localKey);
        if (stored) localMessages = JSON.parse(stored);
      } catch {
        localMessages = [];
      }

      try {
        const { data: conversation, error: conversationError } = await supabase
          .from("krypton_conversations")
          .select("id")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (conversationError) throw conversationError;

        if (conversation?.id) {
          conversationId.current = conversation.id;
          const { data: rows, error: messagesError } = await supabase
            .from("krypton_messages")
            .select("id, role, content, created_at")
            .eq("conversation_id", conversation.id)
            .eq("user_id", user.id)
            .order("created_at", { ascending: true })
            .limit(100);
          if (messagesError) throw messagesError;
          if (!cancelled && rows?.length) {
            setMessages(rows.map((row) => ({
              id: row.id,
              role: row.role as Message["role"],
              content: row.content,
              created_at: row.created_at,
            })));
            setHistoryReady(true);
            return;
          }
        }
      } catch {
        // The local copy remains usable while the owner applies the SQL schema.
      }

      if (!cancelled) setMessages(localMessages.length ? localMessages : [{
        id: "welcome",
        role: "assistant",
        content: "KRYPTON online. What would you like to work on?",
      }]);
      setHistoryReady(true);
    }
    loadHistory();
    return () => { cancelled = true; };
  }, [session?.user.id, isGuest]);

  useEffect(() => {
    if ((!session?.user && !isGuest) || !historyReady) return;
    const localKey = session?.user ? `krypton:messages:${session.user.id}` : "krypton:messages:guest";
    AsyncStorage.setItem(localKey, JSON.stringify(messages.slice(-100)))
      .catch(() => setError("This device could not save the latest local chat history."));
  }, [messages, session?.user.id, isGuest, historyReady]);

  async function ensureConversation(user: User): Promise<string> {
    if (conversationId.current) return conversationId.current;
    const { data, error: createError } = await supabase
      .from("krypton_conversations")
      .insert({ user_id: user.id, title: "KRYPTON conversation" })
      .select("id")
      .single();
    if (createError || !data?.id) throw createError || new Error("Could not create a conversation.");
    conversationId.current = data.id;
    return data.id;
  }

  async function saveCloudMessage(user: User, role: Message["role"], content: string) {
    const id = await ensureConversation(user);
    const { error: saveError } = await supabase.from("krypton_messages").insert({
      conversation_id: id,
      user_id: user.id,
      role,
      content,
    });
    if (saveError) throw saveError;
    await supabase.from("krypton_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);
  }

  async function submitAuth() {
    if (!supabaseConfigured) {
      setAuthError("Add the Supabase project URL and publishable key to the app environment before signing in.");
      return;
    }
    if (!email.trim() || !password) {
      setAuthError("Enter your email and password.");
      return;
    }
    if (authMode === "signup" && password.length < 8) {
      setAuthError("Use a password with at least 8 characters.");
      return;
    }
    setAuthBusy(true);
    setAuthError("");
    setAuthNotice("");
    try {
      if (authMode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setAuthNotice("Account created. Check your email for confirmation, then return here and sign in.");
          setAuthMode("signin");
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
      }
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function submit() {
    const text = draft.trim();
    const currentSession = session;
    if (!text || busy || (!currentSession && !isGuest)) return;

    const userMessage: Message = { id: `local-${Date.now()}`, role: "user", content: text };
    const next = [...messages, userMessage];
    setMessages(next);
    setDraft("");
    setError("");
    setProviderLabel("");
    setBusy(true);
    setMascotState("thinking");

    try {
      if (currentSession) {
        try {
          await saveCloudMessage(currentSession.user, "user", text);
        } catch {
          setError("Cloud history is not connected yet. This chat is still saved on this device.");
        }
      }
      const result = await sendChat(
        next.map(({ role, content }) => ({ role, content })),
        currentSession?.access_token || null,
      );
      const answer: Message = { id: `local-${Date.now() + 1}`, role: "assistant", content: result.answer };
      setMessages((current) => [...current, answer]);
      setProviderLabel(result.provider ? `${result.provider.toUpperCase()} · ${result.model || ""}` : "");
      if (currentSession) {
        try {
          await saveCloudMessage(currentSession.user, "assistant", result.answer);
          setError("");
        } catch {
          setError("Reply received. Cloud history is not connected; this chat is saved locally.");
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
      setMascotState("idle");
    }
  }

  async function signOut() {
    Speech.stop();
    if (session) await supabase.auth.signOut();
    setIsGuest(false);
    conversationId.current = null;
    setMessages([]);
  }

  function speak(text: string) {
    Speech.stop();
    setMascotState("speaking");
    Speech.speak(text, {
      language: "en-IN",
      rate: 0.96,
      onDone: () => setMascotState("idle"),
      onStopped: () => setMascotState("idle"),
      onError: () => setMascotState("idle"),
    });
  }

  if (!authReady) {
    return <SafeAreaView style={styles.safe}><View style={styles.center}><ActivityIndicator color="#E7B84B" /><Text style={styles.muted}>Starting KRYPTON…</Text></View></SafeAreaView>;
  }

  if (!session && !isGuest) {
    return (
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView style={styles.authPage} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.logo}><Text style={styles.logoText}>K</Text></View>
          <Text style={styles.brandLarge}>KRYPTON</Text>
          <KryptonMascot state="idle" />
          <Text style={styles.authTitle}>{authMode === "signin" ? "Welcome back" : "Create your account"}</Text>
          <Text style={styles.authSubtitle}>Your personal AI workspace.</Text>
          <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor="#95876B" autoCapitalize="none" keyboardType="email-address" autoCorrect={false} style={styles.authInput} />
          <TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor="#95876B" secureTextEntry autoCapitalize="none" style={styles.authInput} />
          {authError ? <Text style={styles.error}>{authError}</Text> : null}
          {authNotice ? <Text style={styles.notice}>{authNotice}</Text> : null}
          <Pressable onPress={submitAuth} disabled={authBusy} style={[styles.authButton, authBusy && styles.sendDisabled]}>
            {authBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.authButtonText}>{authMode === "signin" ? "SIGN IN" : "CREATE ACCOUNT"}</Text>}
          </Pressable>
          <Pressable onPress={() => { setIsGuest(true); setAuthError(""); setAuthNotice(""); }} style={styles.guestButton}>
            <Text style={styles.guestButtonText}>CONTINUE AS GUEST  →</Text>
          </Pressable>
          <Text style={styles.guestHint}>No account needed · Guest chats stay on this device</Text>
          <Pressable onPress={() => { setAuthMode(authMode === "signin" ? "signup" : "signin"); setAuthError(""); setAuthNotice(""); }} style={styles.switchAuth}>
            <Text style={styles.switchAuthText}>{authMode === "signin" ? "New to KRYPTON? Create an account" : "Already have an account? Sign in"}</Text>
          </Pressable>
          <Text style={styles.footer}>Your provider keys are never stored in this app.</Text>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logoSmall}><Text style={styles.logoText}>K</Text></View>
            <View><Text style={styles.brand}>KRYPTON</Text><Text style={styles.status}>PERSONAL AI · V1</Text></View>
          </View>
          <Pressable onPress={signOut} style={styles.signOut}><Text style={styles.signOutText}>{isGuest ? "EXIT GUEST" : "SIGN OUT"}</Text></Pressable>
        </View>

        {messages.length <= 1 ? (
          <View style={styles.hero}>
            <View style={styles.heroStatus}>
              <View style={styles.onlineDot} />
              <Text style={styles.eyebrow}>KRYPTON AI WORKSPACE</Text>
              <Text style={styles.versionPill}>BETA</Text>
            </View>
            <Text style={styles.title}>What are we building today?</Text>
            <Text style={styles.subtitle}>Ask anything. Turn ideas into action.</Text>
            <View style={styles.promptRow}>
              <Pressable onPress={() => setDraft("Help me build an app")} style={styles.promptChip}><Text style={styles.promptText}>＋  Build an app</Text></Pressable>
              <Pressable onPress={() => setDraft("Explain this topic simply")} style={styles.promptChip}><Text style={styles.promptText}>✦  Learn something</Text></Pressable>
            </View>
          </View>
        ) : null}

        {!historyReady ? <View style={styles.loadingRow}><ActivityIndicator color="#E7B84B" /><Text style={styles.muted}>Loading your conversations…</Text></View> : null}
        <FlatList
          style={styles.list}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.messages}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.aiBubble]}>
              <Text style={styles.role}>{item.role === "user" ? "YOU" : "KRYPTON"}</Text>
              <Text style={styles.message}>{item.content}</Text>
              {item.role === "assistant" && item.id !== "welcome" ? (
                <Pressable onPress={() => speak(item.content)} style={styles.speak}><Text style={styles.speakText}>▶  SPEAK</Text></Pressable>
              ) : null}
            </View>
          )}
        />
        {providerLabel ? <Text style={styles.provider}>{providerLabel}</Text> : null}
        {error ? (
          <View style={styles.errorBanner}>
            <View style={styles.errorDot} />
            <Text style={styles.errorBannerText} numberOfLines={2}>{error}</Text>
          </View>
        ) : null}
        <View style={styles.composer}>
          <TextInput value={draft} onChangeText={setDraft} placeholder="Message KRYPTON…" placeholderTextColor="#95876B" multiline maxLength={8000} style={styles.input} editable={!busy} />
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
  safe: { flex: 1, backgroundColor: "#090806" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  authPage: { flex: 1, justifyContent: "center", paddingHorizontal: 26 },
  logo: { width: 54, height: 54, borderRadius: 18, backgroundColor: "#8B641D", alignItems: "center", justifyContent: "center", alignSelf: "center", marginBottom: 12 },
  logoSmall: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#8B641D", alignItems: "center", justifyContent: "center" },
  logoText: { color: "#FFFFFF", fontSize: 25, fontWeight: "900" },
  brandLarge: { color: "#FFFFFF", fontSize: 20, fontWeight: "900", letterSpacing: 4, textAlign: "center" },
  authTitle: { color: "#FFFFFF", fontSize: 25, fontWeight: "800", textAlign: "center", marginTop: 42 },
  authSubtitle: { color: "#B9AD91", fontSize: 13, textAlign: "center", marginTop: 8, marginBottom: 26 },
  authInput: { color: "#FFFFFF", backgroundColor: "#15130E", borderColor: "#554321", borderWidth: 1, borderRadius: 14, padding: 15, fontSize: 14, marginTop: 12 },
  authButton: { height: 52, borderRadius: 15, backgroundColor: "#B8892E", alignItems: "center", justifyContent: "center", marginTop: 18 },
  authButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900", letterSpacing: 1.5 },
  switchAuth: { padding: 16, alignItems: "center" },
  guestButton: { height: 50, borderRadius: 15, borderWidth: 1, borderColor: "#B8892E", backgroundColor: "#17130B", alignItems: "center", justifyContent: "center", marginTop: 12 },
  guestButtonText: { color: "#F2D58A", fontSize: 12, fontWeight: "900", letterSpacing: 1.3 },
  guestHint: { color: "#82765F", fontSize: 10, textAlign: "center", marginTop: 7 },
  switchAuthText: { color: "#F2D58A", fontSize: 12 },
  container: { flex: 1, paddingHorizontal: 18, paddingBottom: 4 },
  header: { height: 68, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "#332A18" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  brand: { color: "#FFFFFF", fontSize: 16, fontWeight: "900", letterSpacing: 2 },
  status: { color: "#A99B7D", fontSize: 9, letterSpacing: 1.6, marginTop: 3 },
  signOut: { padding: 9 },
  signOutText: { color: "#E7B84B", fontSize: 9, letterSpacing: 1, fontWeight: "800" },
  hero: { paddingTop: 18, paddingBottom: 14 },
  heroStatus: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 9 },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#A8D6A0", shadowColor: "#A8D6A0", shadowOpacity: 0.8, shadowRadius: 5 },
  eyebrow: { color: "#D5B46D", fontSize: 9, letterSpacing: 1.8, fontWeight: "800" },
  versionPill: { color: "#A99B7D", fontSize: 8, letterSpacing: 1, borderWidth: 1, borderColor: "#40351F", borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  title: { color: "#FFF8E8", fontSize: 25, fontWeight: "800", lineHeight: 31, marginTop: 2 },
  subtitle: { color: "#A99D86", fontSize: 12, marginTop: 6 },
  promptRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  promptChip: { borderWidth: 1, borderColor: "#40351F", backgroundColor: "#12100C", paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12 },
  promptText: { color: "#D8C69F", fontSize: 10, fontWeight: "700" },
  list: { flex: 1 },
  messages: { gap: 12, paddingVertical: 12, flexGrow: 1 },
  bubble: { borderRadius: 17, padding: 14, maxWidth: "94%" },
  aiBubble: { alignSelf: "flex-start", backgroundColor: "#15130E", borderWidth: 1, borderColor: "#3B321F" },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#3B2B12" },
  role: { color: "#F2D58A", fontSize: 9, letterSpacing: 1.5, fontWeight: "800", marginBottom: 7 },
  message: { color: "#FFF4D6", fontSize: 14, lineHeight: 21 },
  speak: { alignSelf: "flex-start", marginTop: 10, paddingVertical: 5 },
  speakText: { color: "#F2D58A", fontSize: 10, letterSpacing: 1, fontWeight: "700" },
  composer: { minHeight: 58, maxHeight: 130, flexDirection: "row", alignItems: "center", backgroundColor: "#14120E", borderColor: "#5B4828", borderWidth: 1, borderRadius: 18, paddingLeft: 15, paddingRight: 7, marginTop: 8, marginBottom: 2 },
  input: { flex: 1, color: "#FFFFFF", fontSize: 14, paddingTop: 12, paddingBottom: 12, maxHeight: 110 },
  send: { width: 43, height: 43, borderRadius: 14, backgroundColor: "#B8892E", alignItems: "center", justifyContent: "center" },
  sendDisabled: { opacity: 0.4 },
  sendText: { color: "#FFFFFF", fontSize: 25, fontWeight: "700", marginTop: -3 },
  error: { color: "#FF9B83", fontSize: 12, marginTop: 8 },
  errorBanner: { minHeight: 34, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#21150F", borderWidth: 1, borderColor: "#543025", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, marginTop: 6 },
  errorDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#F09A7E" },
  errorBannerText: { flex: 1, color: "#E7A18A", fontSize: 10, lineHeight: 14 },
  notice: { color: "#B9D99A", fontSize: 12, marginTop: 12, textAlign: "center" },
  provider: { color: "#A99B7D", fontSize: 9, marginTop: 4, letterSpacing: 1 },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
  muted: { color: "#B9AD91", fontSize: 12 },
  footer: { color: "#82765F", fontSize: 9, textAlign: "center", paddingVertical: 10 },
});
