import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useTranslation } from "react-i18next";
import { describe, expect, it } from "vitest";
import { I18nProvider, LanguageProvider, useLanguage } from "./index";
import i18n from "./i18next";

function LanguageProbe() {
  const { i18n: instance, ready } = useTranslation();
  const { setLanguage } = useLanguage();

  return (
    <>
      <output aria-label="i18next language">{instance.resolvedLanguage ?? instance.language}</output>
      <output aria-label="i18next ready">{String(ready && instance.isInitialized)}</output>
      <button onClick={() => setLanguage("en")}>EN</button>
      <button onClick={() => setLanguage("id")}>ID</button>
    </>
  );
}

function renderProviders() {
  return render(
    <LanguageProvider>
      <I18nProvider>
        <LanguageProbe />
      </I18nProvider>
    </LanguageProvider>,
  );
}

describe("I18nProvider", () => {
  it("provides an initialized i18next instance and follows language changes", async () => {
    renderProviders();

    await waitFor(() => {
      expect(screen.getByLabelText("i18next ready")).toHaveTextContent("true");
      expect(screen.getByLabelText("i18next language")).toHaveTextContent("id");
    });

    fireEvent.click(screen.getByRole("button", { name: "EN" }));

    await waitFor(() => {
      expect(screen.getByLabelText("i18next language")).toHaveTextContent("en");
    });
    expect(localStorage.getItem("site-language")).toBe("en");
    expect(document.documentElement.lang).toBe("en");

    fireEvent.click(screen.getByRole("button", { name: "ID" }));

    await waitFor(() => {
      expect(screen.getByLabelText("i18next language")).toHaveTextContent("id");
    });
    expect(localStorage.getItem("site-language")).toBe("id");
    expect(document.documentElement.lang).toBe("id");
  });

  it("follows the saved English preference without loading translation resources", async () => {
    localStorage.setItem("site-language", "en");
    renderProviders();

    await waitFor(() => {
      expect(screen.getByLabelText("i18next language")).toHaveTextContent("en");
    });
    expect(i18n.getResourceBundle("id", "translation")).toBeUndefined();
    expect(i18n.getResourceBundle("en", "translation")).toBeUndefined();
  });
});
