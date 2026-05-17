import { useState } from "react";
import { Link2, Mail, Users, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { api } from "@/lib/api";

export default function Collaborators({ trip, onUpdate }) {
  const [email, setEmail] = useState("");
  const [shareUrl, setShareUrl] = useState(trip.shareToken ? `${window.location.origin}/share/${trip.shareToken}` : "");
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState("");

  const invite = async () => {
    if (!email) return;
    const r = await api.trips.invite(trip.id, email).catch((e) => ({ error: e.message }));
    setMsg(r?.error ? `❌ ${r.error}` : `✓ Invited ${email}`);
    setEmail("");
    setTimeout(() => setMsg(""), 3000);
  };

  const createShare = async () => {
    const r = await api.trips.share(trip.id);
    setShareUrl(`${window.location.origin}${r.url}`);
    onUpdate({ shareToken: r.shareToken });
  };

  const copy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-6 space-y-5 animate-fade-in">
      <h2 className="font-semibold flex items-center gap-2">
        <Users className="w-4 h-4 text-primary" /> Share & Collaborate
      </h2>

      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Invite a traveler</p>
        <div className="flex gap-2">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="friend@email.com" />
          <Button onClick={invite}><Mail className="w-4 h-4" /> Invite</Button>
        </div>
        {msg && <p className="text-xs mt-2">{msg}</p>}
      </div>

      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Public link</p>
        {shareUrl ? (
          <div className="flex gap-2">
            <Input value={shareUrl} readOnly className="font-mono text-xs" />
            <Button variant="outline" onClick={copy}>
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
        ) : (
          <Button variant="outline" onClick={createShare}><Link2 className="w-4 h-4" /> Generate public link</Button>
        )}
      </div>

      {(trip.collaborators?.length > 0) && (
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
            {trip.collaborators.length} collaborator{trip.collaborators.length !== 1 ? "s" : ""}
          </p>
          <div className="flex -space-x-2">
            {trip.collaborators.map((id) => (
              <div key={id} className="w-8 h-8 rounded-full bg-accent border-2 border-card flex items-center justify-center text-xs font-medium text-accent-foreground">
                {id.slice(0, 2).toUpperCase()}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
