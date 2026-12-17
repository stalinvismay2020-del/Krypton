import { useEffect, useRef } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";

type KryptonMascotProps = { state?: "idle" | "thinking" | "speaking" | "listening" };

/**
 * KRYPTON's animated companion.
 * Uses the user's original animated GIF; its fur, eye and gold-orbit colours are untouched.
 */
const MASCOT_GIF = "https://d2ol7oe51mr4n9.cloudfront.net/user_3JgvEJJJ9rKXPLAg8SQhxB7ptXJ/4c00d3e1-b33a-4f8d-871d-46a48c370948.gif";

export default function KryptonMascot({ state = "idle" }: KryptonMascotProps) {
  const motion = useRef(new Animated.Value(0)).current;
  const aura = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const duration = state === "speaking" ? 420 : state === "thinking" ? 1000 : 1900;
    const move = Animated.loop(Animated.sequence([
      Animated.timing(motion, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(motion, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    const glow = Animated.loop(Animated.sequence([
      Animated.timing(aura, { toValue: 1, duration: state === "listening" ? 550 : 1600, useNativeDriver: true }),
      Animated.timing(aura, { toValue: 0, duration: state === "listening" ? 550 : 1600, useNativeDriver: true }),
    ]));
    move.start();
    glow.start();
    return () => { move.stop(); glow.stop(); };
  }, [motion, aura, state]);

  const translateY = motion.interpolate({ inputRange: [0, 1], outputRange: [5, state === "speaking" ? -12 : -8] });
  const rotate = motion.interpolate({ inputRange: [0, 1], outputRange: state === "thinking" ? ["-3deg", "4deg"] : ["-1deg", "1deg"] });
  const scale = motion.interpolate({ inputRange: [0, 1], outputRange: [0.985, state === "speaking" ? 1.025 : 1.012] });
  const glowOpacity = aura.interpolate({ inputRange: [0, 1], outputRange: [0.12, state === "listening" ? 0.42 : 0.25] });
  const glowScale = aura.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] });
  const label = state === "thinking" ? "THINKING" : state === "speaking" ? "SPEAKING" : state === "listening" ? "LISTENING" : "KRYPTON ONLINE";

  return (
    <View style={styles.wrap} accessibilityLabel={`KRYPTON animated companion, ${label.toLowerCase()}`}>
      <View style={styles.stage}>
        <Animated.View style={[styles.aura, { opacity: glowOpacity, transform: [{ scale: glowScale }] }]} />
        <Animated.View style={[styles.creature, { transform: [{ translateY }, { rotate }, { scale }] }]}>
          <Image source={{ uri: MASCOT_GIF }} style={styles.image} resizeMode="contain" />
        </Animated.View>
        <View style={styles.sparkOne} />
        <View style={styles.sparkTwo} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.subLabel}>YOUR KRYPTON COMPANION</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingTop: 4, paddingBottom: 12 },
  stage: { width: 320, height: 330, alignItems: "center", justifyContent: "center" },
  aura: { position: "absolute", width: 220, height: 220, borderRadius: 120, backgroundColor: "#D9A94A", shadowColor: "#F3C66B", shadowOpacity: 0.85, shadowRadius: 40, elevation: 16 },
  creature: { width: 310, height: 320, alignItems: "center", justifyContent: "center" },
  image: { width: 300, height: 320 },
  sparkOne: { position: "absolute", top: 26, right: 34, width: 6, height: 6, borderRadius: 3, backgroundColor: "#F5D58E", shadowColor: "#F5D58E", shadowOpacity: 1, shadowRadius: 8, elevation: 4 },
  sparkTwo: { position: "absolute", bottom: 30, left: 32, width: 5, height: 5, borderRadius: 3, backgroundColor: "#F5D58E" },
  label: { color: "#EAC777", fontSize: 10, fontWeight: "800", letterSpacing: 2.4, marginTop: 0 },
  subLabel: { color: "#93866E", fontSize: 8, letterSpacing: 1.8, marginTop: 5 },
});
