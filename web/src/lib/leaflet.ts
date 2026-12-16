import { Control } from "leaflet";

// Leaflet's default credit starts with a Ukrainian flag; this is the same credit without it.
// It applies to every map, so this module is imported once, before any map is created.
Control.Attribution.mergeOptions({
  prefix:
    '<a href="https://leafletjs.com" title="A JavaScript library for interactive maps">Leaflet</a>',
});
