import { readFileSync } from "node:fs";

// Keep the bundled notices in both the offline and the hosted version.
export function notices() {
  return {
    name: "grattini-third-party-notices",
    transformIndexHtml(html) {
      const byText = new Map();
      for (const name of ["react", "react-dom", "scheduler", "@fontsource/tiny5"]) {
        const license = readFileSync(new URL("../node_modules/" + name + "/LICENSE", import.meta.url), "utf8");
        byText.set(license, [...(byText.get(license) || []), name]);
      }
      const text = [...byText].map(([body,names]) => names.join(", ") + "\n" + body).join("\n\n");
      const escaped = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      return html.replace("</body>", () => '<template id="third-party-notices"><pre>' + escaped + '</pre></template>\n  </body>');
    }
  };
}
