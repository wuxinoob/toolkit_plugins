import { fileURLToPath, URL } from 'node:url';
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({ command }) => {
  const isBuild = command === 'build';

  return {
    define: isBuild ? {
      'process.env.NODE_ENV': JSON.stringify('production')
    } : {},
    plugins: [
      vue(),
      isBuild && {
        name: 'inline-css-into-js',
        apply: 'build',
        enforce: 'post',
        generateBundle(_, bundle) {
          let cssCode = '';
          for (const [fileName, asset] of Object.entries(bundle)) {
            if (fileName.endsWith('.css') && 'source' in asset) {
              cssCode += asset.source;
              delete bundle[fileName];
            }
          }
          for (const [fileName, chunk] of Object.entries(bundle)) {
            if (fileName.endsWith('.js') && 'code' in chunk) {
              const injectScript = `(function(){
  if (typeof window !== 'undefined') {
    if (!window.process) {
      window.process = { env: { NODE_ENV: 'production' } };
    } else if (!window.process.env) {
      window.process.env = { NODE_ENV: 'production' };
    }
  }
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    var styleId = 'devtoys-plugin-styles';
    var s = document.getElementById(styleId);
    if (!s) {
      s = document.createElement('style');
      s.id = styleId;
      document.head.appendChild(s);
    }
    s.textContent = ${JSON.stringify(cssCode)};
  }
})();\n`;
              chunk.code = injectScript + chunk.code;
            }
          }
        }
      },
      isBuild && {
        name: 'copy-and-sync-plugin',
        closeBundle() {
          mkdirSync('dist', { recursive: true });
          if (existsSync('plugin.json')) {
            copyFileSync('plugin.json', 'dist/plugin.json');
            console.log('✓ Copied plugin.json to dist/');
          }

          // 自动同步到宿主插件目录
          try {
            const appData = process.env.APPDATA;
            if (appData && existsSync('dist/main.js')) {
              const targetDir = `${appData}/com.tan18.toolkit/plugins/devtoys`;
              mkdirSync(targetDir, { recursive: true });
              copyFileSync('dist/main.js', `${targetDir}/main.js`);
              if (existsSync('plugin.json')) {
                copyFileSync('plugin.json', `${targetDir}/plugin.json`);
              }
              console.log(`✓ Synced devtoys plugin to ${targetDir}`);
            }
          } catch (e) {
            console.warn('! Failed to auto-sync to AppData plugins dir:', e);
          }
        }
      }
    ].filter(Boolean),
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      lib: {
        entry: fileURLToPath(new URL('./src/entry.ts', import.meta.url)),
        formats: ['es'],
        fileName: () => 'main.js'
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true
        }
      }
    }
  };
});
