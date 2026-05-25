// Utility: append a diagnosis result to agri_alerts in localStorage
export interface AlertEntry {
  id: string;
  disease: string;
  confidence: number;
  source: "paddy" | "sugarcane" | "general";
  timestamp: number;
  resolved: boolean;
  details?: {
    description?: string;
    symptoms?: string;
    recommended_action?: string;
  };
}

export function appendAlert(entry: Omit<AlertEntry, "id" | "timestamp" | "resolved">) {
  try {
    const raw = localStorage.getItem("agri_alerts");
    const existing: AlertEntry[] = raw ? JSON.parse(raw) : [];
    const newEntry: AlertEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
      resolved: false,
    };
    // Keep latest 50 entries max
    const updated = [newEntry, ...existing].slice(0, 50);
    localStorage.setItem("agri_alerts", JSON.stringify(updated));
  } catch {
    // ignore localStorage errors (SSR / private mode)
  }
}
