import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || "/ArbiSuits",
  server: {
    proxy: {
      '/analyseTicker' : 'http://localhost:8000',
      '/companyNews' : 'http://localhost:8000',
      '/handleNews' : 'http://localhost:8000',
      '/handleAnalysis' : 'http://localhost:8000',
      '/getScreenerData' : 'http://localhost:8000',
      '/health' : 'http://localhost:8000',
      '/auth/login' : 'http://localhost:8000',
      "/auth/register" : 'http://localhost:8000',
      "/auth/logout" : 'http://localhost:8000', 
      "/auth/me" : 'http://localhost:8000', 
      "/financials" :'http://localhost:8000',
      "/portfolio" : 'http://localhost:8000',
    }
  }
})
