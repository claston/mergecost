import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["dashboard/src/tests/**/*.test.ts", "dashboard/src/tests/**/*.test.tsx"],
  },
});
