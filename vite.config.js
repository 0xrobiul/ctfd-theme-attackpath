const { resolve } = require("path");
import { defineConfig } from "vite";
import { readFileSync, writeFileSync } from "fs";
import copy from "rollup-plugin-copy";

// CTFd caches manifest.json, so after an update it would keep asking for the old
// files. Writing the names into a template keeps them in step with the theme.
const assetTemplate = () => ({
  name: "asset-template",
  closeBundle() {
    const manifest = JSON.parse(readFileSync("static/manifest.json", "utf8"));
    const files = {};
    for (const [key, { file, isEntry, imports = [] }] of Object.entries(manifest)) {
      if (isEntry) files[key] = [...imports.map(i => manifest[i].file), file];
    }
    writeFileSync(
      "templates/macros/assets.html",
      `{# Written by "npm run build". Do not edit. #}
{% set files = ${JSON.stringify(files, null, 2)} %}

{% macro url(file) %}{{ url_for("views.themes_beta", theme=get_ctf_theme(), path=file) }}{% endmacro %}

{% macro css(key) %}<link rel="stylesheet" href="{{ url(files[key][-1]) }}">{% endmacro %}

{% macro js(key, module=true) %}
{% for file in files[key] %}<script{% if module %} type="module"{% endif %} src="{{ url(file) }}"></script>
{% endfor %}
{% endmacro %}
`,
    );
  },
});

// https://vitejs.dev/config/
export default defineConfig({
  // Relative, because CTFd serves these files from /themes/<name>/static/
  base: "./",
  plugins: [assetTemplate()],
  resolve: {
    alias: {
      "~": resolve(__dirname, "./node_modules/"),
    },
  },
  build: {
    manifest: true,
    outDir: "static",
    rollupOptions: {
      plugins: [
        copy({
          targets: [
            // https://github.com/vitejs/vite/issues/1618#issuecomment-764579557
            {
              src: "./node_modules/@fortawesome/fontawesome-free/webfonts/fa-{solid-900,brands-400}.woff2",
              dest: "static/webfonts",
            },
            {
              src: "./node_modules/@fontsource-variable/archivo/files/archivo-latin*-wdth-normal.woff2",
              dest: "static/webfonts",
            },
            {
              src: "./node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-{400,500}-normal.woff2",
              dest: "static/webfonts",
            },
            {
              src: "./assets/fonts/**",
              dest: "static/webfonts",
            },
            {
              src: "./assets/img/**",
              dest: "static/img",
            },
            {
              src: "./assets/sounds/**",
              dest: "static/sounds",
            },
          ],
          hook: "writeBundle",
        }),
      ],
      output: {
        manualChunks: {
          echarts: ["echarts", "zrender"],
        },
      },
      input: {
        index: resolve(__dirname, "assets/js/index.js"),
        page: resolve(__dirname, "assets/js/page.js"),
        setup: resolve(__dirname, "assets/js/setup.js"),
        settings: resolve(__dirname, "assets/js/settings.js"),
        challenges: resolve(__dirname, "assets/js/challenges.js"),
        scoreboard: resolve(__dirname, "assets/js/scoreboard.js"),
        notifications: resolve(__dirname, "assets/js/notifications.js"),
        teams_public: resolve(__dirname, "assets/js/teams/public.js"),
        teams_private: resolve(__dirname, "assets/js/teams/private.js"),
        teams_list: resolve(__dirname, "assets/js/teams/list.js"),
        users_public: resolve(__dirname, "assets/js/users/public.js"),
        users_private: resolve(__dirname, "assets/js/users/private.js"),
        users_list: resolve(__dirname, "assets/js/users/list.js"),
        main: resolve(__dirname, "assets/scss/main.scss"),
        color_mode_switcher: resolve(__dirname, "assets/js/color_mode_switcher.js"),
      },
    },
  },
});
