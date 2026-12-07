FROM nginx:1.27-alpine
COPY frontend/index.html /usr/share/nginx/html/index.html
COPY frontend/public/ /usr/share/nginx/html/
EXPOSE 80
