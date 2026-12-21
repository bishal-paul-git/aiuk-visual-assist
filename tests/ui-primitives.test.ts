import { describe, expect, it } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, IconButton } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Callout } from "@/components/ui/callout";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { toastReducer, type ToastItem } from "@/components/ui/toast";

const render = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("Button", () => {
  it("renders a real button with the primary style by default", () => {
    const html = render(h(Button, { variant: "primary" }, "Save"));
    expect(html).toMatch(/^<button type="button"/);
    expect(html).toContain("bg-brand");
    expect(html).toContain(">Save<");
  });
  it("loading disables the button, marks it busy and keeps the label for width", () => {
    const html = render(h(Button, { loading: true }, "Send"));
    expect(html).toContain("aria-busy=\"true\"");
    expect(html).toContain("disabled");
    expect(html).toContain("Send");
    expect(html).toContain("animate-spin");
  });
  it("the brand variant uses the client's colour", () => {
    const html = render(h(Button, { variant: "brand", brandColor: "#aa00ff" }, "Agree"));
    expect(html).toContain("background:#aa00ff");
  });
  it("lg size is a 44px touch target", () => {
    expect(render(h(Button, { size: "lg" }, "Go"))).toContain("h-11");
  });
  it("icon buttons always have an accessible name", () => {
    const html = render(h(IconButton, { label: "Close", children: h("svg") }));
    expect(html).toContain("aria-label=\"Close\"");
    expect(html).toContain("min-h-11");
  });
});

describe("Field", () => {
  it("links the visible label, hint and error to the control", () => {
    const html = render(h(Field, { id: "email", label: "Email", hint: "Work address", error: "Email is required", children: h(Input, { id: "email", invalid: true }) }));
    expect(html).toContain("<label for=\"email\"");
    expect(html).toContain("id=\"email-hint\"");
    expect(html).toContain("id=\"email-error\"");
    expect(html).toContain("aria-describedby=\"email-hint email-error\"");
    expect(html).toContain("aria-invalid=\"true\"");
    expect(html).toContain("role=\"alert\"");
  });
  it("Textarea and Select share the control style", () => {
    expect(render(h(Textarea, { id: "n" }))).toContain("<textarea");
    expect(render(h(Select, { id: "s" }, h("option", { value: "a" }, "A")))).toContain("<select");
  });
});

describe("Callout", () => {
  it("danger callouts are alerts with an icon and a title", () => {
    const html = render(h(Callout, { tone: "danger", title: "Could not save" }, "Try again."));
    expect(html).toContain("role=\"alert\"");
    expect(html).toContain("Could not save");
    expect(html).toContain("<svg");
  });
  it("info callouts are plain status regions", () => {
    expect(render(h(Callout, { tone: "info" }, "Note"))).toContain("role=\"status\"");
  });
});

describe("Skeleton", () => {
  it("is hidden from assistive technology and animates", () => {
    const html = render(h(Skeleton, { className: "h-4 w-20" }));
    expect(html).toContain("aria-hidden=\"true\"");
    expect(html).toContain("animate-pulse");
  });
  it("SkeletonText renders the requested number of lines", () => {
    expect(render(h(SkeletonText, { lines: 3 })).match(/aria-hidden/g)?.length).toBe(3);
  });
});

describe("toastReducer", () => {
  const t = (id: string, tone: ToastItem["tone"] = "info"): ToastItem => ({ id, tone, title: id });
  it("keeps at most three toasts, dropping the oldest", () => {
    let s: ToastItem[] = [];
    for (const id of ["a", "b", "c", "d"]) s = toastReducer(s, { type: "add", toast: t(id) });
    expect(s.map((x) => x.id)).toEqual(["b", "c", "d"]);
  });
  it("dismisses by id", () => {
    const s = toastReducer([t("a"), t("b")], { type: "dismiss", id: "a" });
    expect(s.map((x) => x.id)).toEqual(["b"]);
  });
  it("replaces a toast with the same id instead of stacking it", () => {
    const s = toastReducer([t("a")], { type: "add", toast: { ...t("a"), title: "again" } });
    expect(s).toHaveLength(1);
    expect(s[0].title).toBe("again");
  });
});
