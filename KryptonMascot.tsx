import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

type KryptonMascotProps = {
  state?: "idle" | "thinking" | "speaking";
};

export default function KryptonMascot({ state = "idle" }: KryptonMascotProps) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: state === "thinking" ? 650 : 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: state === "thinking" ? 650 : 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse, state]);

  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.08] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] });
  const label = state === "thinking" ? "PROCESSING" : state === "speaking" ? "RESPONDING" : "KRYPTON ONLINE";

  return (
    <View style={styles.wrap} accessibilityLabel={`KRYPTON holographic assistant, ${label.toLowerCase()}`}>
      <View style={styles.stage}>
        <Animated.View style={[styles.outerGlow, { opacity: glowOpacity, transform: [{ scale: glowScale }] }]} />
        <View style={styles.outerRing} />
        <View style={styles.innerRing} />
        <View style={styles.core}>
          <View style={styles.face}>
            <View style={styles.brow} />
            <View style={styles.eyes}>
              <View style={styles.eye} />
              <View style={styles.eye} />
            </View>
            <View style={styles.mouth} />
          </View>
          <View style={styles.coreShine} />
        </View>
        <View style={styles.orbitDot} />
        <View style={styles.orbitDotBottom} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.subLabel}>HOLOGRAPHIC INTELLIGENCE</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingTop: 8, paddingBottom: 14 },
  stage: { width: 142, height: 142, alignItems: "center", justifyContent: "center" },
  outerGlow: { position: "absolute", width: 128, height: 128, borderRadius: 64, backgroundColor: "#C89532" },
  outerRing: { position: "absolute", width: 124, height: 124, borderRadius: 62, borderWidth: 1, borderColor: "rgba(225,178,73,0.72)" },
  innerRing: { position: "absolute", width: 104, height: 104, borderRadius: 52, borderWidth: 1, borderColor: "rgba(225,178,73,0.4)" },
  core: { width: 82, height: 82, borderRadius: 41, borderWidth: 1.5, borderColor: "#E6B64C", backgroundColor: "#211A0B", alignItems: "center", justifyContent: "center", overflow: "hidden", shadowColor: "#00CFFF", shadowOpacity: 0.9, shadowRadius: 18, elevation: 12 },
  face: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: "rgba(255,224,157,0.8)", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(37,28,11,0.94)" },
  brow: { width: 28, height: 1, backgroundColor: "rgba(255,224,157,0.45)", marginBottom: 7 },
  eyes: { flexDirection: "row", gap: 13, alignItems: "center" },
  eye: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFF0C2", shadowColor: "#F2CF78", shadowOpacity: 1, shadowRadius: 7, elevation: 5 },
  mouth: { width: 15, height: 2, borderRadius: 2, backgroundColor: "#EBC56B", marginTop: 8 },
  coreShine: { position: "absolute", top: 7, left: 17, width: 30, height: 1, backgroundColor: "rgba(255,244,216,0.7)" },
  orbitDot: { position: "absolute", top: 13, right: 22, width: 5, height: 5, borderRadius: 3, backgroundColor: "#FFF0C2" },
  orbitDotBottom: { position: "absolute", bottom: 15, left: 20, width: 4, height: 4, borderRadius: 2, backgroundColor: "#52DFFF" },
  label: { color: "#E8BD5B", fontSize: 9, fontWeight: "800", letterSpacing: 2.2, marginTop: 2 },
  subLabel: { color: "#A08A5A", fontSize: 7, letterSpacing: 1.5, marginTop: 4 },
});
