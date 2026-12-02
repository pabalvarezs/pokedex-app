import path from "node:path";
import { mergeConfig, type UserConfig } from "vite";
import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  framework: "@storybook/react-vite",
  // Los assets locales de public/ (por ejemplo public/pokemon/) se sirven en "/".
  staticDirs: ["../public"],
  viteFinal: async (viteConfig) =>
    mergeConfig(viteConfig, {
      resolve: {
        alias: { "@": path.resolve(__dirname, "../src") },
      },
    } as UserConfig),
};

export default config;
