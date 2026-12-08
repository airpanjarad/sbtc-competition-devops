# ---------- base: ส่วนที่ใช้ร่วมกัน ----------
FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./

# ---------- test: มี devDependencies (jest, supertest) ใช้ใน stage test ของ pipeline ----------
FROM base AS test
RUN npm ci
COPY . .
CMD ["npm", "test"]

# ---------- prod: เฉพาะ dependencies ที่ใช้จริง ----------
FROM base AS prod
ENV NODE_ENV=production
RUN npm ci --omit=dev
COPY . .
RUN mkdir -p uploads && chown -R node:node /app
# ไม่รันด้วย root
USER node
EXPOSE 7000
CMD ["node", "src/server.js"]
