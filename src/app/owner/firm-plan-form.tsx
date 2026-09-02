"use client";

import { useTransition } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateFirmPlan } from "@/lib/actions/owner";
import { PLAN_LABELS, PLAN_OPTIONS } from "@/lib/plans";

export function FirmPlanForm({ firmId, plan }: { firmId: string; plan: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={plan}
      disabled={pending}
      onValueChange={(value) => {
        if (!value) return;
        const formData = new FormData();
        formData.set("plan", value);
        startTransition(() => {
          updateFirmPlan(firmId, formData);
        });
      }}
    >
      <SelectTrigger className="h-7 w-36 text-xs">
        <SelectValue>
          {(value: keyof typeof PLAN_LABELS) => PLAN_LABELS[value]}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {PLAN_OPTIONS.map((p) => (
          <SelectItem key={p} value={p}>
            {PLAN_LABELS[p]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
