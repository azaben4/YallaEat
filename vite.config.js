import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { searchRestaurants } from './api/search-restaurants.js';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'yallaeat-api-routes',
      configureServer(server) {
        server.middlewares.use('/api/search-restaurants', async (request, response) => {
          const requestUrl = new URL(request.url ?? '', 'http://localhost');
          const filters = Object.fromEntries(requestUrl.searchParams);
          const restaurants = await searchRestaurants(filters);

          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify({ restaurants }));
        });
      },
    },
  ],
});
