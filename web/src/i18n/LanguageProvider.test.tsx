import { act, render, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { LanguageProvider, useLanguage } from "@/i18n";
import i18n from "./i18next";
import enMessages from "./locales/en/translation.json";
import idMessages from "./locales/id/translation.json";

const wrapper = ({ children }: { children: ReactNode }) => (
  <LanguageProvider>{children}</LanguageProvider>
);

/** Every "section.key" path in a locale file. */
function keyPaths(messages: Record<string, Record<string, string>>) {
  return Object.entries(messages)
    .flatMap(([section, entries]) => Object.keys(entries).map((key) => `${section}.${key}`))
    .sort();
}

describe("locale files", () => {
  it("have the same keys in Indonesian and English", () => {
    expect(keyPaths(enMessages)).toEqual(keyPaths(idMessages));
  });

  it("have no empty translations", () => {
    for (const messages of [idMessages, enMessages] as Record<string, Record<string, string>>[]) {
      for (const section of Object.values(messages)) {
        for (const value of Object.values(section)) {
          expect(value.trim()).not.toBe("");
        }
      }
    }
  });

  // The adapter finds a message by its Indonesian text, so a text used twice needs one English version.
  it("translate repeated Indonesian text the same way everywhere", () => {
    const english = new Map<string, Set<string>>();
    for (const [section, entries] of Object.entries(idMessages as Record<string, Record<string, string>>)) {
      for (const [key, text] of Object.entries(entries)) {
        const target = (enMessages as Record<string, Record<string, string>>)[section][key];
        english.set(text, (english.get(text) ?? new Set()).add(target));
      }
    }
    expect([...english].filter(([, versions]) => versions.size > 1)).toEqual([]);
  });
});

describe("LanguageProvider", () => {
  it("defaults to Indonesian and returns text unchanged", () => {
    const { result } = renderHook(() => useLanguage(), { wrapper });

    expect(result.current.language).toBe("id");
    expect(result.current.t("Kembali")).toBe("Kembali");
    expect(document.documentElement.lang).toBe("id");
  });

  it("restores English from localStorage", () => {
    localStorage.setItem("site-language", "en");

    const { result } = renderHook(() => useLanguage(), { wrapper });

    expect(result.current.language).toBe("en");
  });

  it("ignores an unknown saved language", () => {
    localStorage.setItem("site-language", "fr");

    const { result } = renderHook(() => useLanguage(), { wrapper });

    expect(result.current.language).toBe("id");
  });

  it("translates Indonesian text into English after switching", () => {
    const { result } = renderHook(() => useLanguage(), { wrapper });

    act(() => result.current.setLanguage("en"));

    expect(result.current.t("Kembali")).toBe("Back");
    expect(result.current.t(idMessages.home.title)).toBe(enMessages.home.title);
  });

  it("returns unknown text unchanged", () => {
    localStorage.setItem("site-language", "en");
    const { result } = renderHook(() => useLanguage(), { wrapper });

    expect(result.current.t("Teks yang tidak ada")).toBe("Teks yang tidak ada");
  });

  it("fills placeholders in both languages", () => {
    const { result } = renderHook(() => useLanguage(), { wrapper });
    const translate = () => result.current.t("{{street}} sedang ditutup", { street: "Jalan Danau Tamblingan" });

    expect(translate()).toBe("Jalan Danau Tamblingan sedang ditutup");

    act(() => result.current.setLanguage("en"));

    expect(translate()).toBe("Jalan Danau Tamblingan is closed");
  });

  it("translates through i18next", () => {
    localStorage.setItem("site-language", "en");
    i18n.addResource("en", "text", "Hanya di i18next", "Only in i18next");

    const { result } = renderHook(() => useLanguage(), { wrapper });

    expect(result.current.t("Hanya di i18next")).toBe("Only in i18next");
  });

  it("saves the chosen language and sets <html lang>", () => {
    const { result } = renderHook(() => useLanguage(), { wrapper });

    act(() => result.current.setLanguage("en"));

    expect(localStorage.getItem("site-language")).toBe("en");
    expect(document.documentElement.lang).toBe("en");
  });

  it("re-renders consumers with the new language", () => {
    function Greeting() {
      const { t, setLanguage } = useLanguage();
      return (
        <button type="button" onClick={() => setLanguage("en")}>
          {t("Tutup")}
        </button>
      );
    }

    render(<Greeting />, { wrapper });
    const button = screen.getByRole("button", { name: "Tutup" });

    act(() => button.click());

    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});

describe("useLanguage", () => {
  it("throws outside LanguageProvider", () => {
    expect(() => renderHook(() => useLanguage())).toThrow(
      "useLanguage must be used inside LanguageProvider",
    );
  });
});
