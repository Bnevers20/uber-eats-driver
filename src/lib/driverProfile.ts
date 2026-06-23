"use client";

import { useEffect, useState } from "react";
import { MOCK_PROFILE } from "./mock";
import type { Profile } from "./types";

/**
 * Driver profile persistence. The driver can rename themselves +
 * change their email on the More screen; the choice is stored in
 * localStorage so it survives reloads but never touches Supabase
 * (this is a personal portfolio build, not a real fleet account).
 *
 * Falls back to MOCK_PROFILE on first load so the UI still has a
 * name before the driver edits anything.
 */
const STORAGE_KEY = "spark-driver-profile";

interface OverrideShape {
  username?: string;
  email?:    string;
}

function read(): OverrideShape {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OverrideShape) : {};
  } catch {
    return {};
  }
}

function write(patch: OverrideShape): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(patch));
    // Notify other mounted hooks on the same page so they re-read
    // without a full reload.
    window.dispatchEvent(new CustomEvent("spark-driver-profile-changed"));
  } catch {}
}

export function useDriverProfile(): {
  profile: Profile;
  setName:  (name:  string) => void;
  setEmail: (email: string) => void;
} {
  const [override, setOverride] = useState<OverrideShape>({});

  useEffect(() => {
    setOverride(read());
    function refresh() { setOverride(read()); }
    window.addEventListener("spark-driver-profile-changed", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("spark-driver-profile-changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const profile: Profile = {
    ...MOCK_PROFILE,
    username: override.username ?? MOCK_PROFILE.username,
    email:    override.email    ?? MOCK_PROFILE.email,
  };

  function setName(name: string) {
    const next = { ...read(), username: name.trim() || undefined };
    write(next);
    setOverride(next);
  }
  function setEmail(email: string) {
    const next = { ...read(), email: email.trim() || undefined };
    write(next);
    setOverride(next);
  }

  return { profile, setName, setEmail };
}
