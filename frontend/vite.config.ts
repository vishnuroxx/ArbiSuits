import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/analyseTicker' : 'http://127.0.0.1:8000',
      '/companyNews' : 'http://127.0.0.1:8000',
      '/getScreenerData' : 'http://127.0.0.1:8000'

    }
  }
})
