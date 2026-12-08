const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "");

export const API_BASE = `${API_ORIGIN}/api`;
