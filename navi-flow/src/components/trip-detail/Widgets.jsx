import { useEffect, useState } from "react";
import { Cloud, CloudRain, Sun, Snowflake, Wind, Clock } from "lucide-react";
import { api } from "@/lib/api";

const codeToIcon = (code) => {
  if ([0, 1].includes(code)) return Sun;
  if ([2, 3, 45, 48].includes(code)) return Cloud;
  if ([71, 73, 75, 77, 85, 86].includes(code)) return Snowflake;
  if (code >= 51) return CloudRain;
  return Sun;
};
const codeToLabel = (code) => {
  if (code === 0) return "Clear";
  if ([1, 2, 3].includes(code)) return "Partly cloudy";
  if ([45, 48].includes(code)) return "Foggy";
  if (code >= 51 && code <= 67) return "Rain";
  if (code >= 71 && code <= 86) return "Snow";
  if (code >= 95) return "Thunderstorm";
  return "—";
};

export function WeatherWidget({ lat, lng }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (lat == null || lng == null) { setLoading(false); return; }
    api.weather(lat, lng).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [lat, lng]);

  if (loading) return <div className="bg-card border border-border rounded-2xl p-5 h-32 animate-pulse" />;
  if (!data?.current) return null;

  const Icon = codeToIcon(data.current.weather_code);
  return (
    <div className="bg-gradient-to-br from-sky-500 to-blue-600 rounded-2xl p-5 text-white shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider opacity-80">Now</p>
          <p className="text-3xl font-semibold mt-1">{Math.round(data.current.temperature_2m)}°</p>
          <p className="text-sm opacity-90">{codeToLabel(data.current.weather_code)}</p>
        </div>
        <Icon className="w-10 h-10 opacity-90" />
      </div>
      <div className="flex items-center gap-1 mt-2 text-xs opacity-80">
        <Wind className="w-3 h-3" /> {Math.round(data.current.wind_speed_10m)} km/h
      </div>
      {data.daily && (
        <div className="flex gap-1.5 mt-4 overflow-x-auto scrollbar-thin">
          {data.daily.time.slice(0, 7).map((t, i) => {
            const DIcon = codeToIcon(data.daily.weather_code[i]);
            return (
              <div key={t} className="bg-white/15 rounded-lg px-2 py-2 text-center min-w-[48px]">
                <p className="text-[10px] opacity-80">{new Date(t).toLocaleDateString("en", { weekday: "short" }).slice(0, 2)}</p>
                <DIcon className="w-3.5 h-3.5 mx-auto my-1" />
                <p className="text-xs font-medium">{Math.round(data.daily.temperature_2m_max[i])}°</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function LocalTimeWidget({ lat, lng }) {
  const [time, setTime] = useState(new Date());
  const [tz, setTz] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

  useEffect(() => {
    if (lat == null || lng == null) return;
    api.weather(lat, lng).then((d) => d?.timezone && setTz(d.timezone)).catch(() => {});
  }, [lat, lng]);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider mb-2">
        <Clock className="w-3.5 h-3.5" /> Local time
      </div>
      <p className="text-2xl font-semibold tabular-nums">
        {time.toLocaleTimeString("en-US", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit" })}
      </p>
      <p className="text-xs text-muted-foreground mt-1 truncate">{tz}</p>
    </div>
  );
}
