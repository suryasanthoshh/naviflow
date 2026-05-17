import { useState } from "react";
import { BookOpen, Image as ImageIcon, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { format } from "date-fns";

export default function Journal({ trip, onUpdate }) {
  const journal = trip.journal || [];
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [photo, setPhoto] = useState(null);

  const addPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result);
    reader.readAsDataURL(file);
  };

  const addEntry = () => {
    if (!title && !body && !photo) return;
    const entry = { id: crypto.randomUUID(), title, body, photo, createdAt: new Date().toISOString() };
    onUpdate({ journal: [entry, ...journal] });
    setTitle(""); setBody(""); setPhoto(null);
  };

  const remove = (id) => onUpdate({ journal: journal.filter((e) => e.id !== id) });

  return (
    <div className="bg-card border border-border rounded-2xl p-6 animate-fade-in">
      <h2 className="font-semibold flex items-center gap-2 mb-5">
        <BookOpen className="w-4 h-4 text-primary" /> Travel Journal
      </h2>

      <div className="bg-muted/40 rounded-xl p-4 mb-6 space-y-2">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Entry title (e.g., First day in Kyoto)" />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="What happened today?"
          className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm min-h-[80px] resize-y" />
        {photo && (
          <div className="relative inline-block">
            <img src={photo} alt="" className="h-24 w-24 object-cover rounded-lg" />
            <button onClick={() => setPhoto(null)} className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-0.5">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-background border border-input rounded-lg hover:bg-muted cursor-pointer">
            <ImageIcon className="w-3.5 h-3.5" /> Photo
            <input type="file" accept="image/*" onChange={addPhoto} className="hidden" />
          </label>
          <Button size="sm" onClick={addEntry}>Add entry</Button>
        </div>
      </div>

      {journal.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No journal entries yet.</p>
      ) : (
        <div className="space-y-4">
          {journal.map((e) => (
            <div key={e.id} className="border border-border rounded-xl p-4 group animate-slide-up">
              <div className="flex items-start justify-between mb-1">
                <div>
                  {e.title && <h3 className="font-medium text-sm">{e.title}</h3>}
                  <p className="text-xs text-muted-foreground">{format(new Date(e.createdAt), "MMM d, yyyy · h:mm a")}</p>
                </div>
                <button onClick={() => remove(e.id)} className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {e.body && <p className="text-sm whitespace-pre-wrap mt-2">{e.body}</p>}
              {e.photo && <img src={e.photo} alt="" className="mt-3 rounded-lg max-h-72 object-cover" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
