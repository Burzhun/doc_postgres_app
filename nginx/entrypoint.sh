#!/bin/sh

# Подстановка домена в конфиг
envsubst '$NGINX_DOMAIN' \
  < /etc/nginx/conf.d/default.conf.template \
  > /etc/nginx/conf.d/default.conf


CERT="/etc/letsencrypt/live/${NGINX_DOMAIN}/fullchain.pem"

# Check in the background

if [ ! -f "$CERT" ]; then
  envsubst '$NGINX_DOMAIN' \
    < /etc/nginx/conf.d/default.base.conf.template \
    > /etc/nginx/conf.d/default.conf

  echo "❌ Certificate not found at $CERT"
  echo "Starting Nginx in base HTTP mode..."

  # 1. Запускаем Nginx в фоне
  nginx -g "daemon off;" &
  NGINX_PID=$!

  echo "⏳ Restarting container in 10 seconds..."
  sleep 10

  echo "Stopping Nginx gracefully before restart..."

  # 2. Посылаем сигнал на корректное завершение
  # Это эквивалентно команде "nginx -s quit"
  kill -QUIT $NGINX_PID

  # 3. Ждем, пока процесс Nginx реально завершится
  # Это нужно, чтобы контейнер не умер раньше, чем Nginx всё закроет
  wait $NGINX_PID

  echo "Nginx stopped. Restarting container..."
  exit 1
else
  echo "Certificate found at $CERT"
  envsubst '$NGINX_DOMAIN' \
    < /etc/nginx/conf.d/default.conf.template \
    > /etc/nginx/conf.d/default.conf
fi


# Start nginx normally
echo "Starting Nginx..."
exec nginx -g "daemon off;"
