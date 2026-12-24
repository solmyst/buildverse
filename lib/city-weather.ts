export type WeatherMode = "auto" | "clear" | "storm";
// The one threshold for "is it night": the lights, the HUD and the day/night button all use it.
export const nightDarkness = 0.6;
// A local simulation: ten minutes of active play represents one day.
export function cityWeather(seconds: number, mode: WeatherMode = "auto") {
  const hour = ((10 + Math.max(0, seconds) / 25) % 24);
  const daylight = Math.max(0, Math.sin((hour - 6) / 12 * Math.PI));
  const cycle = (1 - Math.cos(Math.max(0, seconds) / 180 * Math.PI * 2)) / 2;
  const cloud = mode === "storm" ? 1 : mode === "clear" ? Math.min(cycle, 0.2) : cycle;
  const rain = Math.max(0, (cloud - 0.65) / 0.35);
  return { hour, night: 1 - daylight > nightDarkness, darkness: 1 - daylight,
    cloud, rain, temperature: Math.round(18 + daylight * 10 - cloud * 3),
    condition: mode === "storm" ? "Storm" : rain > 0.2 ? "Rain" : cloud > 0.4 ? "Cloudy" : "Clear" };
}
// Roads soak in a few seconds and take most of a minute to dry.
export function roadWetness(wet: number, rain: number, dt: number) {
  const goal = Math.min(1, rain * 1.6);
  return goal + (wet - goal) * Math.exp(-dt / (goal > wet ? 5 : 28));
}
// Sheet lightning: one soft rise and a slow fade, never two within six seconds, so it cannot strobe.
export const lightningGap = 6;
export function createLightning(random = Math.random) {
  let age = Infinity, wait = 2.5;
  return (dt: number, storming: boolean) => {
    age += dt;
    wait -= dt;
    if (storming && wait <= 0) {
      age = 0;
      wait = lightningGap + 1 + random() * 9;
    }
    return age > 1.6 ? 0 : Math.min(1, age / 0.22) * (1 - age / 1.6);
  };
}
