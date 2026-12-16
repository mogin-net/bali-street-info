import { Map } from "leaflet";
import { describe, expect, it } from "vitest";
import "./leaflet";

describe("map attribution", () => {
  it("credits Leaflet without a flag", () => {
    const map = new Map(document.createElement("div"));
    const credit = map.attributionControl.getContainer()!;

    expect(credit.querySelector("svg")).toBeNull();
    expect(credit.querySelector('a[href="https://leafletjs.com"]')).toHaveTextContent("Leaflet");

    map.remove();
  });
});
