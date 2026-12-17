import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

type KryptonMascotProps = { state?: "idle" | "thinking" | "speaking" | "listening" };

/**
 * Original KRYPTON mascot — a small sentient-looking obsidian core
 * surrounded by a kinetic gold gyroscope. Drawn entirely with native
 * React Native shapes; no borrowed character art or external image.
 */
export default function KryptonMascot({ state = "idle" }: KryptonMascotProps) {
  const bob = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const speed = state === "speaking" ? 360 : state === "thinking" ? 760 : 1500;
    const bobLoop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    const pulseLoop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: state === "listening" ? 420 : 1200, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: state === "listening" ? 420 : 1200, useNativeDriver: true }),
    ]));
    bobLoop.start();
    pulseLoop.start();
    return () => { bobLoop.stop(); pulseLoop.stop(); };
  }, [bob, pulse, state]);

  useEffect(() => {
    const blinkLoop = Animated.loop(Animated.sequence([
      Animated.delay(2700),
      Animated.timing(blink, { toValue: 0.08, duration: 85, useNativeDriver: true }),
      Animated.delay(100),
      Animated.timing(blink, { toValue: 1, duration: 130, useNativeDriver: true }),
    ]));
    blinkLoop.start();
    return () => blinkLoop.stop();
  }, [blink]);

  const lift = bob.interpolate({ inputRange: [0, 1], outputRange: [5, state === "speaking" ? -11 : -7] });
  const tilt = bob.interpolate({ inputRange: [0, 1], outputRange: state === "thinking" ? ["-7deg", "7deg"] : ["-2deg", "2deg"] });
  const breathe = bob.interpolate({ inputRange: [0, 1], outputRange: [0.98, state === "speaking" ? 1.045 : 1.018] });
  const auraOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.14, state === "listening" ? 0.56 : 0.3] });
  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.08] });
  const label = state === "thinking" ? "THINKING" : state === "speaking" ? "SPEAKING" : state === "listening" ? "LISTENING" : "KRYPTON ONLINE";

  return (
    <View style={styles.wrap} accessibilityLabel={`Original KRYPTON core mascot, ${label.toLowerCase()}`}>
      <View style={styles.stage}>
        <Animated.View style={[styles.aura, { opacity: auraOpacity, transform: [{ scale: ringScale }] }]} />
        <Animated.View style={[styles.orbit, styles.orbitOne, { transform: [{ rotate: "26deg" }, { scale: ringScale }] }]} />
        <Animated.View style={[styles.orbit, styles.orbitTwo, { transform: [{ rotate: "-34deg" }] }]} />
        <Animated.View style={[styles.orbit, styles.orbitThree, { transform: [{ rotate: "82deg" }] }]} />
        <Animated.View style={[styles.coreFloat, { transform: [{ translateY: lift }, { rotate: tilt }, { scale: breathe }] }]}>
          <View style={styles.shellOuter}>
            <View style={styles.shellInner}>
              <View style={styles.foreheadLine} />
              <View style={styles.browRow}>
                <View style={[styles.brow, state === "thinking" && styles.browThinking]} />
                <View style={[styles.brow, state === "thinking" && styles.browThinking]} />
              </View>
              <Animated.View style={[styles.eyeRow, { opacity: blink }]}>
                <View style={[styles.eyeSocket, state === "listening" && styles.eyeListening]}>
                  <View style={styles.eyeGlow} />
                </View>
                <View style={[styles.eyeSocket, state === "listening" && styles.eyeListening]}>
                  <View style={styles.eyeGlow} />
                </View>
              </Animated.View>
              <View style={[styles.mouth, state === "speaking" && styles.mouthSpeaking, state === "thinking" && styles.mouthThinking, state === "listening" && styles.mouthListening]} />
              <View style={styles.cheekLeft} />
              <View style={styles.cheekRight} />
            </View>
            <View style={styles.crest}><View style={styles.crestLight} /></View>
            <View style={styles.jawLight} />
          </View>
        </Animated.View>
        <View style={[styles.spark, styles.sparkTop]} />
        <View style={[styles.spark, styles.sparkLeft]} />
        <View style={[styles.spark, styles.sparkRight]} />
        <View style={styles.platform}>
          <View style={styles.platformLine} />
          <View style={styles.platformCore} />
        </View>
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.subLabel}>THE KRYPTON INTELLIGENCE CORE</Text>
    </View>
  );
}

const GOLD = "#F3C96B";
const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingTop: 8, paddingBottom: 14 },
  stage: { width: 310, height: 286, alignItems: "center", justifyContent: "center" },
  aura: { position: "absolute", width: 174, height: 174, borderRadius: 100, backgroundColor: "#B98128", shadowColor: GOLD, shadowOpacity: 1, shadowRadius: 44, elevation: 20 },
  orbit: { position: "absolute", borderWidth: 1, borderColor: "rgba(242,197,103,0.54)", borderRadius: 200 },
  orbitOne: { width: 248, height: 174 },
  orbitTwo: { width: 224, height: 202, borderColor: "rgba(255,226,164,0.28)" },
  orbitThree: { width: 272, height: 142, borderColor: "rgba(184,129,40,0.5)" },
  coreFloat: { width: 166, height: 166, alignItems: "center", justifyContent: "center" },
  shellOuter: { width: 150, height: 150, borderRadius: 54, backgroundColor: "#A87525", borderWidth: 1.5, borderColor: "#F8D990", alignItems: "center", justifyContent: "center", shadowColor: GOLD, shadowOpacity: 0.65, shadowRadius: 24, elevation: 18, transform: [{ rotate: "45deg" }] },
  shellInner: { width: 116, height: 116, borderRadius: 42, backgroundColor: "#17130D", borderWidth: 1, borderColor: "rgba(255,225,165,0.72)", alignItems: "center", justifyContent: "center", transform: [{ rotate: "-45deg" }] },
  foreheadLine: { position: "absolute", top: 16, width: 35, height: 2, borderRadius: 2, backgroundColor: "rgba(255,224,164,0.8)" },
  browRow: { flexDirection: "row", width: 58, justifyContent: "space-between", marginTop: 4, marginBottom: 7 },
  brow: { width: 18, height: 2, borderRadius: 2, backgroundColor: "#C99A49" },
  browThinking: { backgroundColor: "#FFE3A2", transform: [{ rotate: "-12deg" }] },
  eyeRow: { flexDirection: "row", gap: 19, alignItems: "center" },
  eyeSocket: { width: 18, height: 22, borderRadius: 12, backgroundColor: "#8D641F", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#F6D88E" },
  eyeListening: { backgroundColor: "#D69E3E", transform: [{ scale: 1.12 }] },
  eyeGlow: { width: 9, height: 12, borderRadius: 8, backgroundColor: "#FFF2C9", shadowColor: "#FFD56E", shadowOpacity: 1, shadowRadius: 9, elevation: 6 },
  mouth: { width: 22, height: 3, borderRadius: 4, backgroundColor: GOLD, marginTop: 8 },
  mouthSpeaking: { width: 13, height: 10, borderRadius: 8, backgroundColor: "#FFE7B1", marginTop: 5 },
  mouthThinking: { width: 12, height: 2, backgroundColor: "#B88A3E", transform: [{ rotate: "-8deg" }] },
  mouthListening: { width: 10, height: 7, borderRadius: 6, backgroundColor: "#FFE7B1", marginTop: 5 },
  cheekLeft: { position: "absolute", left: 12, top: 67, width: 7, height: 2, borderRadius: 2, backgroundColor: "rgba(239,184,82,0.5)" },
  cheekRight: { position: "absolute", right: 12, top: 67, width: 7, height: 2, borderRadius: 2, backgroundColor: "rgba(239,184,82,0.5)" },
  crest: { position: "absolute", top: -7, width: 24, height: 24, backgroundColor: "#D7A84D", borderWidth: 1, borderColor: "#FFE4A6", borderRadius: 8, alignItems: "center", justifyContent: "center", transform: [{ rotate: "45deg" }] },
  crestLight: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#FFF6D9", shadowColor: "#FFF0C4", shadowOpacity: 1, shadowRadius: 6 },
  jawLight: { position: "absolute", bottom: 8, width: 30, height: 3, borderRadius: 3, backgroundColor: "#F0C66C", transform: [{ rotate: "-45deg" }] },
  spark: { position: "absolute", width: 6, height: 6, borderRadius: 4, backgroundColor: "#FFE9B4", shadowColor: GOLD, shadowOpacity: 1, shadowRadius: 8, elevation: 5 },
  sparkTop: { top: 28, right: 58 },
  sparkLeft: { top: 112, left: 20, width: 4, height: 4 },
  sparkRight: { top: 172, right: 23, width: 4, height: 4 },
  platform: { position: "absolute", bottom: 6, width: 220, height: 25, borderWidth: 1, borderColor: "rgba(239,190,87,0.6)", borderRadius: 100, alignItems: "center", justifyContent: "center", transform: [{ perspective: 100 }, { rotateX: "62deg" }] },
  platformLine: { width: 148, height: 7, borderWidth: 1, borderColor: "rgba(255,220,148,0.75)", borderRadius: 100 },
  platformCore: { position: "absolute", width: 5, height: 5, borderRadius: 3, backgroundColor: "#FFF0C5", shadowColor: GOLD, shadowOpacity: 1, shadowRadius: 8 },
  label: { color: "#EAC777", fontSize: 10, fontWeight: "900", letterSpacing: 2.5, marginTop: 0 },
  subLabel: { color: "#93866E", fontSize: 8, letterSpacing: 1.7, marginTop: 5 },
});
