import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Shield, User as UserIcon, Mail, Calendar } from "lucide-react";
import { format } from "date-fns";
import { api } from "@/lib/api";

const statusColors = {
  planned: "bg-blue-50 text-blue-600 border-blue-200",
  active: "bg-emerald-50 text-emerald-600 border-emerald-200",
  completed: "bg-gray-100 text-gray-500 border-gray-200",
};

export default function Admin() {
  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => api.admin.users(),
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-2">
              <Shield className="text-primary w-4 h-4" />
              <span className="font-semibold tracking-tight">Admin</span>
            </div>
          </div>
          <span className="text-xs text-muted-foreground">{users.length} users</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {users.map((u) => (
              <div key={u.id} className="bg-card border border-border rounded-2xl p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                      <UserIcon className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-sm flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-muted-foreground" /> {u.email}
                        {u.role === "admin" && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                            admin
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Joined{" "}
                        {format(new Date(u.createdAt), "MMM d, yyyy")}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {u.trips.length} {u.trips.length === 1 ? "trip" : "trips"}
                  </span>
                </div>

                {u.trips.length > 0 && (
                  <div className="border-t border-border pt-4 space-y-2">
                    {u.trips.map((trip) => (
                      <div
                        key={trip.id}
                        className="flex items-center justify-between text-sm py-1.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{trip.title}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {trip.origin} → {trip.destination}
                          </p>
                        </div>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full border shrink-0 ml-3 ${
                            statusColors[trip.status]
                          }`}
                        >
                          {trip.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
