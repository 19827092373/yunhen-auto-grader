import { defineConfig } from "tsup";
import { userscriptBanner } from "./src/userscript-banner";

export default defineConfig({
  entry: {
    "yunhen-grading.user": "src/bootstrap.ts",
  },
  format: ["iife"],
  platform: "browser",
  target: "es2022",
  bundle: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  outDir: "dist",
  banner: {
    js: userscriptBanner,
  },
  outExtension() {
    return {
      js: ".js",
    };
  },
});
