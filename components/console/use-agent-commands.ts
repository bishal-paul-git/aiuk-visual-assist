"use client";

import { useCallback, useState } from "react";
import type { Transport } from "@/lib/client/transport";
import { useAgentId } from "./agent-identity";
import { useToast } from "@/components/ui/toast";

export function useAgentCommands(sessionId: string, transport: Transport | null) {
  const agentId = useAgentId();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const toast = useToast();

  const run = useCallback(
    async (command: Record<string, unknown>) => {
      setPending(String(command.type));
      setError(undefined);
      if (!transport) return false;
      const r = await transport.agentCommand(sessionId, agentId, command);
      setPending(null);
      if (!r.ok) setError(r.error);
      else if (command.type === "human.note") toast.push({ tone: "ok", title: "Note saved" });
      else if (command.type === "human.message") toast.push({ tone: "ok", title: "Message sent", body: "The customer hears it in your voice line." });
      return r.ok;
    },
    [agentId, sessionId, transport, toast],
  );

  return { run, pending, error, clearError: () => setError(undefined), agentId };
}
