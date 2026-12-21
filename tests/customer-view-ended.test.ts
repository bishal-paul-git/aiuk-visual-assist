import { describe, expect, it } from "vitest";
import { toCustomerView } from "@/lib/session/projections";
import { AGENT, routerHarness } from "./helpers";

const brand = { name: "X Telecom", color: "#1d5bd8" };

describe("customer view: who ended the session", () => {
  it("says the customer ended it when they pressed End", () => {
    const h = routerHarness("power_cycle_fix");
    h.runCustomer();
    h.send({ type: "session.end" });
    expect(toCustomerView(h.state, brand, "ephemeral").endedBy).toBe("customer");
  });
  it("says the team ended it when an agent ended it", () => {
    const h = routerHarness("wan_down");
    h.runCustomer();
    h.send({ type: "human.join" }, AGENT);
    h.send({ type: "human.take_over" }, AGENT);
    h.send({ type: "session.end", outcome: "resolved_by_human" }, AGENT);
    expect(toCustomerView(h.state, brand, "ephemeral").endedBy).toBe("team");
  });
  it("is undefined while the session is still running", () => {
    const h = routerHarness("wan_down");
    h.runCustomer();
    expect(toCustomerView(h.state, brand, "ephemeral").endedBy).toBeUndefined();
  });
});
