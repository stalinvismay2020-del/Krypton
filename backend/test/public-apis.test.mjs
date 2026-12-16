import test from "node:test";
import assert from "node:assert/strict";
import { normalizeWeatherResponse, parseWeatherIntent } from "../public-apis.mjs";

test("detects a city in a weather question", () => {
  assert.equal(parseWeatherIntent("What's the weather in Bengaluru today?"), "Bengaluru");
  assert.equal(parseWeatherIntent("temperature in New Delhi"), "New Delhi");
  assert.equal(parseWeatherIntent("forecast for São Paulo, Brazil"), "São Paulo, Brazil");
});

test("does not treat unrelated chat as a weather request", () => {
  assert.equal(parseWeatherIntent("Help me build a weather app"), null);
  assert.equal(parseWeatherIntent("Tell me about Bengaluru"), null);
});

test("normalizes a weather response without losing attribution", () => {
  const result = normalizeWeatherResponse({
    name: "Bengaluru",
    sys: { country: "IN" },
    weather: [{ description: "light rain" }],
    main: { temp: 24.26, feels_like: 25.1, humidity: 72 },
    wind: { speed: 3.4 },
    dt: 1_800_000_000,
  });
  assert.equal(result.location, "Bengaluru, IN");
  assert.equal(result.temperatureC, 24.3);
  assert.equal(result.condition, "light rain");
  assert.equal(result.sourceUrl, "https://openweathermap.org/");
});
