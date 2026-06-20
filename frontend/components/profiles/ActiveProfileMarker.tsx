"use client";

import { useEffect } from "react";

const STORAGE_KEY = "fittrack_activeProfileId";

export function ActiveProfileMarker({ profileId }: Readonly<{ profileId: string }>): null {
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, profileId);
    } catch {
      /* ignore */
    }
  }, [profileId]);

  return null;
}
