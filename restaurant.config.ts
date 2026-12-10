import type { RestaurantConfigInput } from "@restaurant-platform/astro-template/config";

export const restaurantConfig = {
  "contractVersion": 1,
  "restaurantKey": "piloto-idiomas",
  "site": {
    "url": "https://eduardocr90.github.io/",
    "base": "/piloto-idiomas-restaurant"
  },
  "sanity": {
    "projectId": "83d05r20",
    "dataset": "production"
  },
  "requiredSlugs": [
    "inicio",
    "carta",
    "restaurante",
    "reservas"
  ],
  "theme": {
    "preset": "casual"
  },
  "assets": {
    "favicon": "/favicon.svg",
    "socialImage": {
      "path": "/og-default.png",
      "alt": "Piloto idiomas · imagen para compartir",
      "type": "image/png",
      "width": 1200,
      "height": 630
    },
    "imageOrigins": []
  },
  "deployment": {
    "provider": "github-pages",
    "reportEndpoint": "https://wanrzgumoamryuybmopa.supabase.co/functions/v1/publications"
  }
} satisfies RestaurantConfigInput;
