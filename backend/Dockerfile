FROM node:18-alpine

WORKDIR /usr/src/app

COPY package.json package-lock.json* ./

# Instala apenas as dependências de produção (evita libs de desenvolvimento em produção)
RUN npm install --only=production

COPY . .

RUN npm run build

EXPOSE 4000

CMD ["npm", "run", "start"]