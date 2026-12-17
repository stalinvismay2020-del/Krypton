import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

type KryptonMascotProps = {
  state?: "idle" | "thinking" | "speaking" | "listening";
};

/** KRYPTON's gold holographic companion. Built from native views so it works on web and Android. */
export default function KryptonMascot({ state = "idle" }: KryptonMascotProps) {
  const pulse = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const speed = state === "thinking" ? 420 : state === "speaking" ? 260 : 1150;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: speed, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: speed, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, state]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(2600),
        Animated.timing(blink, { toValue: 0.12, duration: 90, useNativeDriver: true }),
        Animated.delay(90),
        Animated.timing(blink, { toValue: 1, duration: 110, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [blink]);

  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.24, state === "speaking" ? 0.72 : 0.48] });
  const floatScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.985, state === "speaking" ? 1.035 : 1.015] });
  const label = state === "thinking" ? "THINKING" : state === "speaking" ? "SPEAKING" : state === "listening" ? "LISTENING" : "KRYPTON ONLINE";
  const eyeHeight = state === "thinking" ? 5 : state === "listening" ? 10 : 8;

  return (
    <View style={styles.wrap} accessibilityLabel={`KRYPTON holographic companion, ${label.toLowerCase()}`}>
      <View style={styles.stage}>
        <Animated.View style={[styles.ambientGlow, { opacity: glowOpacity, transform: [{ scale: floatScale }] }]} />
        <View style={styles.halo} />
        <View style={styles.haloHighlight} />
        <Animated.View style={[styles.head, { transform: [{ scale: floatScale }] }]}>
          <View style={styles.topPanel}>
            <View style={styles.topLight} />
            <View style={styles.topLightShort} />
          </View>
          <View style={styles.facePlate}>
            <View style={styles.browRow}>
              <View style={[styles.brow, state === "thinking" && styles.thinkingBrow]} />
              <View style={[styles.brow, state === "thinking" && styles.thinkingBrow]} />
            </View>
            <View style={styles.eyeRow}>
              <Animated.View style={[styles.eyeSocket, { opacity: blink }]}>
                <View style={[styles.eye, { height: eyeHeight }, state === "listening" && styles.listeningEye]} />
              </Animated.View>
              <Animated.View style={[styles.eyeSocket, { opacity: blink }]}>
                <View style={[styles.eye, { height: eyeHeight }, state === "listening" && styles.listeningEye]} />
              </Animated.View>
            </View>
            <View style={styles.noseBridge} />
            <View style={[
              styles.mouth,
              state === "speaking" && styles.speakingMouth,
              state === "thinking" && styles.thinkingMouth,
              state === "listening" && styles.listeningMouth,
            ]} />
            <View style={styles.cheekLeft} />
            <View style={styles.cheekRight} />
          </View>
          <View style={styles.chinPanel}>
            <View style={styles.chinLine} />
            <View style={styles.chinLight} />
          </View>
          <View style={styles.sideLeft}><View style={styles.sideLight} /></View>
          <View style={styles.sideRight}><View style={styles.sideLight} /></View>
        </Animated.View>
        <View style={styles.sparkTop} />
        <View style={styles.sparkBottom} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.subLabel}>PERSONAL AI COMPANION</Text>
    </View>
  );
}

const GOLD = "#F4CD78";
const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingTop: 8, paddingBottom: 14 },
  stage: { width: 174, height: 158, alignItems: "center", justifyContent: "center" },
  ambientGlow: { position: "absolute", width: 142, height: 132, borderRadius: 48, backgroundColor: "#C58B27", shadowColor: "#F3C96B", shadowOpacity: 0.9, shadowRadius: 26, elevation: 14 },
  halo: { position: "absolute", width: 132, height: 132, borderRadius: 44, borderWidth: 1, borderColor: "rgba(244,205,120,0.34)", transform: [{ rotate: "45deg" }] },
  haloHighlight: { position: "absolute", width: 116, height: 116, borderRadius: 38, borderWidth: 1, borderColor: "rgba(255,235,183,0.18)", transform: [{ rotate: "45deg" }] },
  head: { width: 112, height: 126, borderRadius: 34, backgroundColor: "#A97620", borderWidth: 1.5, borderColor: "#F6D58E", alignItems: "center", justifyContent: "center", shadowColor: "#E9B84F", shadowOpacity: 0.55, shadowRadius: 16, elevation: 12, overflow: "hidden" },
  topPanel: { position: "absolute", top: 0, left: 18, right: 18, height: 18, borderBottomLeftRadius: 12, borderBottomRightRadius: 12, backgroundColor: "#D7A746", alignItems: "center", justifyContent: "center", gap: 3 },
  topLight: { width: 34, height: 2, borderRadius: 2, backgroundColor: "#FFF1C9" },
  topLightShort: { width: 16, height: 1, borderRadius: 2, backgroundColor: "rgba(255,241,201,0.62)" },
  facePlate: { width: 82, height: 76, borderRadius: 27, borderWidth: 1, borderColor: "rgba(255,230,169,0.9)", backgroundColor: "#241B0D", alignItems: "center", justifyContent: "center", marginTop: 7, shadowColor: "#FFDA8C", shadowOpacity: 0.22, shadowRadius: 9, elevation: 4 },
  browRow: { flexDirection: "row", width: 44, justifyContent: "space-between", marginBottom: 7 },
  brow: { width: 14, height: 2, borderRadius: 2, backgroundColor: "#D8AD58" },
  thinkingBrow: { transform: [{ rotate: "-12deg" }], backgroundColor: "#FFF0C7" },
  eyeRow: { flexDirection: "row", gap: 18, alignItems: "center" },
  eyeSocket: { width: 12, height: 14, alignItems: "center", justifyContent: "center" },
  eye: { width: 7, height: 8, borderRadius: 6, backgroundColor: "#FFF0C7", shadowColor: "#FFD978", shadowOpacity: 1, shadowRadius: 8, elevation: 5 },
  listeningEye: { width: 8, backgroundColor: "#FFFFFF" },
  noseBridge: { width: 2, height: 5, borderRadius: 2, backgroundColor: "#C9973B", marginTop: 2 },
  mouth: { width: 18, height: 3, borderRadius: 3, backgroundColor: GOLD, marginTop: 4 },
  speakingMouth: { width: 12, height: 9, borderRadius: 7, backgroundColor: "#FFF0C7", marginTop: 3 },
  thinkingMouth: { width: 10, height: 2, backgroundColor: "#C9973B" },
  listeningMouth: { width: 9, height: 6, borderRadius: 5, backgroundColor: "#FFF0C7", marginTop: 3 },
  cheekLeft: { position: "absolute", left: 8, top: 43, width: 5, height: 2, borderRadius: 2, backgroundColor: "rgba(239,184,82,0.55)" },
  cheekRight: { position: "absolute", right: 8, top: 43, width: 5, height: 2, borderRadius: 2, backgroundColor: "rgba(239,184,82,0.55)" },
  chinPanel: { position: "absolute", bottom: 0, left: 25, right: 25, height: 17, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: "#8D611B", alignItems: "center", justifyContent: "center", gap: 3 },
  chinLine: { width: 30, height: 2, borderRadius: 2, backgroundColor: "rgba(255,226,166,0.85)" },
  chinLight: { width: 10, height: 2, borderRadius: 2, backgroundColor: "#F4CD78" },
  sideLeft: { position: "absolute", left: -1, top: 45, width: 9, height: 34, borderTopRightRadius: 6, borderBottomRightRadius: 6, backgroundColor: "#E2B451", alignItems: "center", justifyContent: "center" },
  sideRight: { position: "absolute", right: -1, top: 45, width: 9, height: 34, borderTopLeftRadius: 6, borderBottomLeftRadius: 6, backgroundColor: "#E2B451", alignItems: "center", justifyContent: "center" },
  sideLight: { width: 2, height: 15, borderRadius: 2, backgroundColor: "#FFF0C7" },
  sparkTop: { position: "absolute", top: 10, right: 18, width: 5, height: 5, borderRadius: 3, backgroundColor: "#FFF0C7", shadowColor: "#F4CD78", shadowOpacity: 1, shadowRadius: 7, elevation: 4 },
  sparkBottom: { position: "absolute", bottom: 10, left: 20, width: 4, height: 4, borderRadius: 3, backgroundColor: "#D9A94A" },
  label: { color: "#F0C66C", fontSize: 9, fontWeight: "800", letterSpacing: 2.2, marginTop: 1 },
  subLabel: { color: "#9D895D", fontSize: 7, letterSpacing: 1.5, marginTop: 4 },
});
