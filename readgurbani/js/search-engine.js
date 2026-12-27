/* What the reader's Search calls when a result is pressed. Only Search sees this in
   the engine's place (the import map's scopes, index.html): a result opens as one
   Shabad instead of a place in the Granth. */
export * from "gr/engine.js";
export { fromSearch as openTarget } from "rg/shabad.js";
