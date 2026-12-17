import { useEffect, useRef } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";

type KryptonMascotProps = { state?: "idle" | "thinking" | "speaking" | "listening" };

/** Original fluffy blue-eyed companion. The artwork itself is never tinted or recoloured. */
export default function KryptonMascot({ state = "idle" }: KryptonMascotProps) {
  const float = useRef(new Animated.Value(0)).current;
  const aura = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const duration = state === "speaking" ? 420 : state === "thinking" ? 950 : 1800;
    const floating = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(float, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    const breathing = Animated.loop(Animated.sequence([
      Animated.timing(aura, { toValue: 1, duration: state === "listening" ? 650 : 1500, useNativeDriver: true }),
      Animated.timing(aura, { toValue: 0, duration: state === "listening" ? 650 : 1500, useNativeDriver: true }),
    ]));
    floating.start();
    breathing.start();
    return () => { floating.stop(); breathing.stop(); };
  }, [float, aura, state]);

  useEffect(() => {
    const blinkLoop = Animated.loop(Animated.sequence([
      Animated.delay(3200),
      Animated.timing(blink, { toValue: 0.78, duration: 90, useNativeDriver: true }),
      Animated.delay(100),
      Animated.timing(blink, { toValue: 1, duration: 140, useNativeDriver: true }),
    ]));
    blinkLoop.start();
    return () => blinkLoop.stop();
  }, [blink]);

  const y = float.interpolate({ inputRange: [0, 1], outputRange: [7, state === "speaking" ? -13 : -10] });
  const tilt = float.interpolate({ inputRange: [0, 1], outputRange: state === "thinking" ? ["-4deg", "5deg"] : ["-1.5deg", "1.5deg"] });
  const size = float.interpolate({ inputRange: [0, 1], outputRange: [1, state === "speaking" ? 1.045 : 1.025] });
  const glow = aura.interpolate({ inputRange: [0, 1], outputRange: [0.22, state === "listening" ? 0.7 : 0.48] });
  const ringScale = aura.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.08] });
  const label = state === "thinking" ? "THINKING" : state === "speaking" ? "SPEAKING" : state === "listening" ? "LISTENING" : "KRYPTON ONLINE";

  return (
    <View style={styles.wrap} accessibilityLabel={`KRYPTON companion, ${label.toLowerCase()}`}>
      <View style={styles.stage}>
        <Animated.View style={[styles.aura, { opacity: glow, transform: [{ scale: ringScale }] }]} />
        <Animated.View style={[styles.orbitOuter, { transform: [{ rotate: "18deg" }, { scale: ringScale }] }]} />
        <Animated.View style={[styles.orbitInner, { transform: [{ rotate: "-24deg" }] }]} />
        <Animated.View style={[styles.creature, { transform: [{ translateY: y }, { rotate: tilt }, { scale: size }] }]}>
          <Animated.View style={{ opacity: blink }}>
            <Image source={require("./assets/krypton-mascot.webp")} style={styles.image} resizeMode="contain" />
          </Animated.View>
        </Animated.View>
        <View style={styles.starA} />
        <View style={styles.starB} />
        <View style={styles.starC} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.subLabel}>YOUR KRYPTON COMPANION</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingTop: 5, paddingBottom: 16 },
  stage: { width: 300, height: 250, alignItems: "center", justifyContent: "center" },
  aura: { position: "absolute", width: 194, height: 176, borderRadius: 100, backgroundColor: "#75CFFF", shadowColor: "#7BD6FF", shadowOpacity: 0.95, shadowRadius: 48, elevation: 18 },
  orbitOuter: { position: "absolute", width: 252, height: 198, borderRadius: 130, borderWidth: 1, borderColor: "rgba(171,222,255,0.22)" },
  orbitInner: { position: "absolute", width: 218, height: 164, borderRadius: 110, borderWidth: 1, borderColor: "rgba(255,232,198,0.16)" },
  creature: { width: 260, height: 230, alignItems: "center", justifyContent: "center" },
  image: { width: 258, height: 228 },
  starA: { position: "absolute", top: 24, right: 42, width: 7, height: 7, borderRadius: 4, backgroundColor: "#BDEEFF", shadowColor: "#83D9FF", shadowOpacity: 1, shadowRadius: 9, elevation: 5 },
  starB: { position: "absolute", bottom: 32, left: 42, width: 5, height: 5, borderRadius: 3, backgroundColor: "#F1D9B6" },
  starC: { position: "absolute", top: 66, left: 22, width: 3, height: 3, borderRadius: 2, backgroundColor: "#A9E5FF" },
  label: { color: "#D9EFFF", fontSize: 10, fontWeight: "800", letterSpacing: 2.4, marginTop: 1 },
  subLabel: { color: "#938D83", fontSize: 8, letterSpacing: 1.8, marginTop: 5 },
});
