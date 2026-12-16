const WEATHER_SOURCE = "OpenWeatherMap";
const WEATHER_ENDPOINT = "https://api.openweathermap.org/data/2.5/weather";

export function parseWeatherIntent(text) {
  if (typeof text !== "string") return null;
  const match = text.match(
    /\\b(?:weather|temperature|forecast)(?:\\s+like)?\\s+(?:in|at|for)\\s+([^?!.]+?)(?:\\s+(?:today|now|right now|currently))?\\s*[?!.]*$/i,
  );
  if (!match) return null;

  const city = match[1]
    .trim()
    .replace(/\\s+(?:today|now|right now|currently)$/i, "")
    .replace(/\\s+/g, " ");

  if (!city || city.length > 80 || !/^[\\p{L}\\p{M}0-9 .,'-]+$/u.test(city)) {
    return null;
  }
  return city;
}

export function normalizeWeatherResponse(data) {
  const condition = data?.weather?.[0];
  const temperature = data?.main?.temp;
  if (
    typeof data?.name !== "string" ||
    typeof temperature !== "number" ||
    typeof condition?.description !== "string"
  ) {
    throw new Error("Weather provider returned an unexpected response.");
  }

  return {
    provider: WEATHER_SOURCE,
    location: [data.name, data.sys?.country].filter(Boolean).join(", "),
    condition: condition.description,
    temperatureC: Math.round(temperature * 10) / 10,
    feelsLikeC: typeof data.main.feels_like === "number"
      ? Math.round(data.main.feels_like * 10) / 10
      : null,
    humidityPercent: typeof data.main.humidity === "number" ? data.main.humidity : null,
    windSpeedMetersPerSecond: typeof data.wind?.speed === "number" ? data.wind.speed : null,
    observedAt: typeof data.dt === "number" ? new Date(data.dt * 1000).toISOString() : null,
    sourceUrl: "https://openweathermap.org/",
  };
}

export async function fetchWeatherByCity(city, apiKey = process.env.OPENWEATHER_API_KEY) {
  if (!apiKey) {
    const error = new Error("OpenWeatherMap is not configured on the KRYPTON backend.");
    error.statusCode = 503;
    throw error;
  }

  const url = new URL(WEATHER_ENDPOINT);
  url.searchParams.set("q", city);
  url.searchParams.set("appid", apiKey);
  url.searchParams.set("units", "metric");

  const response = await fetch(url, { signal: AbortSignal.timeout(8_000) });
  if (response.status === 404) {
    const error = new Error("I couldn't find that city. Try adding its country name.");
    error.statusCode = 404;
    throw error;
  }
  if (!response.ok) {
    const error = new Error(
      response.status === 401
        ? "The OpenWeatherMap key is invalid or not active."
        : "The weather provider is temporarily unavailable.",
    );
    error.statusCode = response.status === 429 ? 503 : 502;
    throw error;
  }

  return normalizeWeatherResponse(await response.json());
}

export async function getWeatherContext(userText) {
  const city = parseWeatherIntent(userText);
  if (!city) return null;

  try {
    const weather = await fetchWeatherByCity(city);
    return [
      "A live weather tool was called for the user's request. Use only these returned facts; do not invent missing values.",
      JSON.stringify(weather),
      "Attribute the data with the link https://openweathermap.org/ and the text 'Weather data by OpenWeatherMap'.",
    ].join("\\n");
  } catch (error) {
    return [
      "The user requested live weather, but the weather tool did not return data.",
      error instanceof Error ? error.message : "Weather lookup failed.",
      "Do not guess or fabricate current weather. Explain that live weather is not configured or available.",
    ].join(" ");
  }
}
