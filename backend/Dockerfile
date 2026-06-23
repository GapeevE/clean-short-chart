# ---- build stage ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# ---- runtime stage ----
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
# Install all deps: ts-node/typeorm are needed for the `npm run seed` script.
RUN npm install
COPY --from=build /app/dist ./dist
COPY tsconfig.json ./
COPY src ./src
EXPOSE 3000
CMD ["node", "dist/main.js"]
