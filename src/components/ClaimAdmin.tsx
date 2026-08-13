"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { claimAdmin } from "@/app/actions/team";
import { Button } from "@/components/ui";

export default function ClaimAdmin() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  return (
    <div className="flex items-center gap-3">
      {error && <span className="text-sm text-red-700">{error}</span>}
      <Button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await claimAdmin();
            if (!res.ok) setError(res.error ?? "Could not claim admin.");
            else router.refresh();
          })
        }
      >
        {pending ? "Claiming…" : "Make me admin"}
      </Button>
    </div>
  );
}
