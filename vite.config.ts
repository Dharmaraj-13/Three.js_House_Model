import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const isPortable = mode === 'portable';
  return {
    plugins: isPortable ? [react(), viteSingleFile()] : [react()],
    build: {
      outDir: isPortable ? 'dist-portable' : 'dist',
      emptyOutDir: true,
      chunkSizeWarningLimit: 2500,
    },
  };
});
