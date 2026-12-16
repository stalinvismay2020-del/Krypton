import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

type KryptonMascotProps = {
  state?: "idle" | "thinking" | "speaking" | "listening";
};

export default function KryptonMascot({ state = "idle" }: KryptonMascotProps) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const duration = state === "thinking" ? 520 : state === "speaking" ? 360 : 1450;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse, state]);

  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, state === "speaking" ? 1.12 : 1.07] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.32, 0.82] });
  const label =
    state === "thinking" ? "THINKING" :
    state === "speaking" ? "SPEAKING" :
    state === "listening" ? "LISTENING" : "KRYPTON ONLINE";

  return (
    <View style={styles.wrap} accessibilityLabel={`KRYPTON gold holographic face, ${label.toLowerCase()}`}>
      <View style={styles.stage}>
        <Animated.View style={[styles.outerGlow, { opacity: glowOpacity, transform: [{ scale: glowScale }] }]} />
        <View style={styles.outerRing} />
        <View style={styles.innerRing} />
        <View style={styles.core}>
          <View style={[styles.face, state === "listening" && styles.listeningFace]}>
            <View style={[styles.brow, state === "thinking" && styles.thinkingBrow, state === "speaking" && styles.speakingBrow]} />
            <View style={styles.eyes}>
              <View style={[styles.eye, state === "thinking" && styles.thinkingEye, state === "listening" && styles.listeningEye]} />
              <View style={[styles.eye, state === "thinking" && styles.thinkingEye, state === "listening" && styles.listeningEye]} />
            </View>
            <View style={[
              styles.mouth,
              state === "speaking" && styles.speakingMouth,
              state === "thinking" && styles.thinkingMouth,
              state === "listening" && styles.listeningMouth,
            ]} />
          </View>
          <View style={styles.coreShine} />
        </View>
        <View style={styles.orbitDot} />
        <View style={styles.orbitDotBottom} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.subLabel}>GOLD HOLOGRAPHIC INTELLIGENCE</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingTop: 8, paddingBottom: 14 },
  stage: { width: 142, height: 142, alignItems: "center", justifyContent: "center" },
  outerGlow: { position: "absolute", width: 128, height: 128, borderRadius: 64, backgroundColor: "#C89532" },
  outerRing: { position: "absolute", width: 124, height: 124, borderRadius: 62, borderWidth: 1, borderColor: "rgba(225,178,73,0.78)" },
  innerRing: { position: "absolute", width: 104, height: 104, borderRadius: 52, borderWidth: 1, borderColor: "rgba(225,178,73,0.48)" },
  core: { width: 82, height: 82, borderRadius: 41, borderWidth: 1.5, borderColor: "#E6B64C", backgroundColor: "#211A0B", alignItems: "center", justifyContent: "center", overflow: "hidden", shadowColor: "#E6B64C", shadowOpacity: 0.85, shadowRadius: 18, elevation: 12 },
  face: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: "rgba(255,224,157,0.9)", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(37,28,11,0.96)" },
  listeningFace: { borderColor: "#FFE6A6", backgroundColor: "#33250D" },
  brow: { width: 28, height: 2, borderRadius: 2, backgroundColor: "#E8C36F", marginBottom: 7 },
  thinkingBrow: { width: 25, transform: [{ rotate: "-10deg" }], backgroundColor: "#FFF0C2" },
  speakingBrow: { width: 30, backgroundColor: "#FFF0C2" },
  eyes: { flexDirection: "row", gap: 13, alignItems: "center" },
  eye: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFF0C2", shadowColor: "#F2CF78", shadowOpacity: 1, shadowRadius: 7, elevation: 5 },
  thinkingEye: { height: 4, borderRadius: 2 },
  listeningEye: { width: 7, height: 8, borderRadius: 4 },
  mouth: { width: 15, height: 2, borderRadius: 2, backgroundColor: "#EBC56B", marginTop: 8 },
  speakingMouth: { width: 11, height: 7, borderRadius: 6, backgroundColor: "#FFF0C2", marginTop: 6 },
  thinkingMouth: { width: 10, height: 2, backgroundColor: "#D9A943" },
  listeningMouth: { width: 8, height: 4, borderRadius: 5, backgroundColor: "#FFF0C2", marginTop: 7 },
  coreShine: { position: "absolute", top: 7, left: 17, width: 30, height: 1, backgroundColor: "rgba(255,244,216,0.7)" },
  orbitDot: { position: "absolute", top: 13, right: 22, width: 5, height: 5, borderRadius: 3, backgroundColor: "#FFF0C2" },
  orbitDotBottom: { position: "absolute", bottom: 15, left: 20, width: 4, height: 4, borderRadius: 2, backgroundColor: "#E6B64C" },
  label: { color: "#E8BD5B", fontSize: 9, fontWeight: "800", letterSpacing: 2.2, marginTop: 2 },
  subLabel: { color: "#A08A5A", fontSize: 7, letterSpacing: 1.5, marginTop: 4 },
});
