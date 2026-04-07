FROM nginx:stable-alpine

ARG CONFIG_VERSION

# install envsubst
RUN apk add --no-cache gettext inotify-tools

# create folder for certs
RUN mkdir -p /etc/nginx/certs

COPY conf.d/default.base.conf.template \
      /etc/nginx/conf.d/default.base.conf.template

# копируем нужный шаблон:
# CONFIG_VERSION=dev → default.dev.conf.template
# CONFIG_VERSION=demo → default.demo.conf.template
# CONFIG_VERSION=prod → default.prod.conf.template
COPY conf.d/default.${CONFIG_VERSION}.conf.template \
      /etc/nginx/conf.d/default.conf.template

# копируем скрипт entrypoint
COPY entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

# задаём entrypoint
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]