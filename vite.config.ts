import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command }) => {
  if (command === "build" && process.env.NODE_ENV !== "production") {
    process.env.NODE_ENV = "production";
  }

  return {
    plugins: [react()],
    clearScreen: false,
    server: {
      port: 3000,
      host: "0.0.0.0",
      watch: {
        ignored: ["**/src-tauri/**"],
      },
    },
  };
});
