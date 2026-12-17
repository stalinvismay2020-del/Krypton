import { useEffect, useRef } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";

type KryptonMascotProps = {
  state?: "idle" | "thinking" | "speaking" | "listening";
};

/** The user's original pale-fur, blue-eyed KRYPTON mascot, animated without recolouring it. */
export default function KryptonMascot({ state = "idle" }: KryptonMascotProps) {
  const motion = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    motion.setValue(0);
    const duration = state === "speaking" ? 260 : state === "thinking" ? 520 : state === "listening" ? 700 : 1250;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(motion, { toValue: 1, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(motion, { toValue: 0, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [motion, state]);

  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(2500),
      Animated.timing(blink, { toValue: 0.15, duration: 85, useNativeDriver: true }),
      Animated.delay(90),
      Animated.timing(blink, { toValue: 1, duration: 110, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [blink]);

  const translateY = motion.interpolate({ inputRange: [0, 1], outputRange: [3, state === "speaking" ? -9 : -5] });
  const rotate = motion.interpolate({
    inputRange: [0, 1],
    outputRange: state === "thinking" ? ["-5deg", "5deg"] : state === "listening" ? ["-2deg", "2deg"] : ["-1deg", "1deg"],
  });
  const scale = motion.interpolate({ inputRange: [0, 1], outputRange: [1, state === "speaking" ? 1.055 : 1.025] });
  const glowOpacity = motion.interpolate({ inputRange: [0, 1], outputRange: [0.12, state === "listening" ? 0.38 : 0.25] });
  const label = state === "thinking" ? "THINKING" : state === "speaking" ? "SPEAKING" : state === "listening" ? "LISTENING" : "KRYPTON ONLINE";

  return (
    <View style={styles.wrap} accessibilityLabel={`KRYPTON mascot, ${label.toLowerCase()}`}>
      <View style={styles.stage}>
        <Animated.View style={[styles.eyeGlow, { opacity: glowOpacity, transform: [{ scale }] }]} />
        <Animated.View style={{ transform: [{ translateY }, { rotate }, { scale }] }}>
          <Animated.View style={{ opacity: blink }}>
            <Image source={require("./assets/krypton-mascot.webp")} style={styles.mascot} resizeMode="contain" />
          </Animated.View>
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
  wrap: { alignItems: "center", paddingTop: 6, paddingBottom: 12 },
  stage: { width: 190, height: 176, alignItems: "center", justifyContent: "center" },
  eyeGlow: { position: "absolute", width: 130, height: 120, borderRadius: 65, backgroundColor: "#69CFFF", shadowColor: "#62CFFF", shadowOpacity: 0.75, shadowRadius: 26, elevation: 10 },
  mascot: { width: 164, height: 164 },
  sparkOne: { position: "absolute", top: 22, right: 26, width: 5, height: 5, borderRadius: 3, backgroundColor: "#BDEEFF" },
  sparkTwo: { position: "absolute", bottom: 26, left: 24, width: 4, height: 4, borderRadius: 2, backgroundColor: "#EADCCB" },
  label: { color: "#D8C8B5", fontSize: 9, fontWeight: "800", letterSpacing: 2.2, marginTop: 0 },
  subLabel: { color: "#8C8177", fontSize: 7, letterSpacing: 1.5, marginTop: 4 },
});
