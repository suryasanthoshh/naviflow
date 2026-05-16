import { useState } from "react";
import { ChevronDown, ChevronUp, Navigation2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LiveTracker({ trip, onUpdate }) {
  const [expanded, setExpanded] = useState(true);
  const [location, setLocation] = useState(trip.current_location || "");
  const [progress, setProgress] = useState(trip.progress_percent || 0);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onUpdate({ current_location: location, progress_percent: progress });
    setSaving(false);
  };

  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full px-6 py-4"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-emerald-700 font-semibold text-sm">Live tracking</span>
          {trip.current_location && !expanded && (
            <span className="text-emerald-600 text-sm">· {trip.current_location}</span>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-emerald-600" />
        ) : (
          <ChevronDown className="w-4 h-4 text-emerald-600" />
        )}
      </button>

      {expanded && (
        <div className="px-6 pb-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-emerald-700 mb-1.5 block">
              Current location
            </label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Highway 1, near Santa Cruz"
              className="bg-white border-emerald-200 focus-visible:ring-emerald-400"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-emerald-700 mb-1.5 block">
              Progress — {progress}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={saving}
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Navigation2 className="w-3.5 h-3.5" />
            {saving ? "Saving..." : "Update location"}
          </Button>
        </div>
      )}
    </div>
  );
}
