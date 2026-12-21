import { defineConfig } from "tsdown";

export default defineConfig({
  attw: true,
  dts: true,
  exports: true,
  outExtensions: ({ format }) => ({
    js: format === "cjs" ? ".cjs" : ".js",
  }),
  publint: true,
});
