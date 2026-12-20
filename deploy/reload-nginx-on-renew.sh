#!/bin/sh
# Certbot deploy hook: после продления сертификата перезагружаем nginx,
# чтобы он подхватил новые файлы из /etc/letsencrypt/live/.
set -eu

if printf '%s\n' $RENEWED_DOMAINS | grep -qx 'buyer-cabinet.109-172-117-50.sslip.io'; then
    systemctl reload nginx
fi
