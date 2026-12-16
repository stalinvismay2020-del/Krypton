import React from "react";
import { StyleSheet, Text, View } from "react-native";

type KryptonMascotProps = {
  size?: number;
  state?: "idle" | "thinking" | "listening" | "speaking";
};

export function KryptonMascot({ size = 156, state = "idle" }: KryptonMascotProps) {
  const scale = size / 156;
  const label = state === "thinking" ? "PROCESSING" : state === "listening" ? "LISTENING" : state === "speaking" ? "RESPONDING" : "KRYPTON CORE";
  return (
    <View style={[styles.wrap, { width: size, height: size + 25 }]}>
      <View style={[styles.outer, { width: size, height: size, borderRadius: size / 2, borderWidth: 1.5 * scale }]}>
        <View style={[styles.ring, { width: size * .78, height: size * .78, borderRadius: size, borderWidth: 1.2 * scale }]}>
          <View style={[styles.innerRing, { width: size * .61, height: size * .61, borderRadius: size, borderWidth: 1 * scale }]}>
            <View style={[styles.face, { width: size * .43, height: size * .43, borderRadius: size * .22 }]}>
              <View style={styles.brow} />
              <View style={styles.eyes}>
                <View style={styles.eye} />
                <View style={styles.eye} />
              </View>
              <View style={styles.bridge} />
              <View style={styles.mouth} />
            </View>
          </View>
        </View>
        <View style={[styles.orbitDot, { top: size * .12, right: size * .18 }]} />
        <View style={[styles.orbitDot, styles.dotTwo, { bottom: size * .17, left: size * .13 }]} />
      </View>
      <Text style={[styles.label, { fontSize: 8 * scale }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  outer: { alignItems: "center", justifyContent: "center", borderColor: "rgba(69,220,255,0.65)", backgroundColor: "rgba(9,36,58,0.28)", shadowColor: "#32DFFF", shadowOpacity: 0.45, shadowRadius: 18, elevation: 8 },
  ring: { alignItems: "center", justifyContent: "center", borderColor: "rgba(70,211,255,0.55)" },
  innerRing: { alignItems: "center", justifyContent: "center", borderColor: "rgba(112,232,255,0.72)", backgroundColor: "rgba(19,92,125,0.20)" },
  face: { alignItems: "center", justifyContent: "center", backgroundColor: "rgba(34,160,202,0.18)", borderWidth: 1.2, borderColor: "#72E9FF" },
  brow: { width: "55%", height: 2, backgroundColor: "#9CF4FF", marginBottom: 9 },
  eyes: { flexDirection: "row", gap: 15, alignItems: "center" },
  eye: { width: 7, height: 12, borderRadius: 8, backgroundColor: "#8FF5FF", shadowColor: "#38DFFF", shadowOpacity: 1, shadowRadius: 8, elevation: 5 },
  bridge: { width: 2, height: 9, backgroundColor: "rgba(137,241,255,0.8)", marginTop: 2 },
  mouth: { width: 19, height: 2, backgroundColor: "#8FF5FF", marginTop: 5, borderRadius: 2 },
  orbitDot: { position: "absolute", width: 6, height: 6, borderRadius: 4, backgroundColor: "#A8F7FF", shadowColor: "#39DFFF", shadowOpacity: 1, shadowRadius: 7, elevation: 4 },
  dotTwo: { width: 4, height: 4, opacity: .75 },
  label: { color: "#79E9FF", letterSpacing: 2, fontWeight: "800", marginTop: 5 },
});