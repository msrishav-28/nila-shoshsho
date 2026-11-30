# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV EXPO_NO_DOTENV=1 \
    EXPO_NO_TELEMETRY=1 \
    EXPO_PUBLIC_ACCOUNT_API_URL=/api \
    EXPO_PUBLIC_ADVICE_API_URL=/advice
RUN npm run build:web

FROM nginx:stable-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY <<'NGINX' /etc/nginx/conf.d/default.conf
server {
    listen 8080;
    root /usr/share/nginx/html;
    index index.html;

    location ~ ^/(api|advice)(/|$) {
        default_type application/json;
        add_header Cache-Control "no-store" always;
        return 503 '{"error":"Live services need server credentials. Use the hosted Nila Shoshsho beta for sign-in and Ask Nila."}';
    }

    location ~ ^/(index\.html|manifest\.webmanifest|offline-startup\.js|sw\.js)$ {
        add_header Cache-Control "no-cache";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
NGINX
EXPOSE 8080
