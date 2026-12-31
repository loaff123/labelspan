import { solve } from "./engine.mjs";
import { audit } from "./audit.mjs";
self.onmessage = ({ data }) => {
  try {
    const { input, threshold } = data;
    self.postMessage(threshold ? { audit: audit(input, threshold) } : { report: solve(input) });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
