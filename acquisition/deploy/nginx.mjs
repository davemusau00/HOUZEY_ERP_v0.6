import { isIP } from 'node:net';

const domains = ['PUBLIC', 'DEMO', 'STAFF'].map(name => {
  const url = new URL(process.env[`HOUZEY_${name}_ORIGIN`] ?? '');
  if (!/^https:\/\/[a-z0-9.-]+\/$/.test(url.href) || !url.hostname.includes('.') || isIP(url.hostname)) throw new Error(`Set the canonical HTTPS ${name} hostname.`);
  return url.hostname;
});
if (new Set(domains).size !== domains.length) throw new Error('Use distinct public, demo and staff hostnames.');
const [web, demo, staff] = domains;
const staffNetwork = process.env.HOUZEY_STAFF_NETWORK ?? '';
const [ip, prefix] = staffNetwork.split('/');
const bits = isIP(ip) === 4 ? 32 : isIP(ip) === 6 ? 128 : 0;
if (!bits || !/^\d{1,3}$/.test(prefix ?? '') || +prefix < 1 || +prefix > bits) throw new Error('Set HOUZEY_STAFF_NETWORK to a VPN or private network CIDR.');

const tls = host => `listen 443 ssl;
    server_name ${host};
    ssl_certificate /etc/letsencrypt/live/${host}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${host}/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy same-origin always;
    add_header X-Frame-Options DENY always;`;
const proxy = port => `proxy_pass http://127.0.0.1:${port};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header Oai-Authenticated-User-Id "";
        proxy_set_header Oai-Authenticated-User-Full-Name "";
        proxy_set_header X-HOUZEY-Forwarded-Client $remote_addr;
        proxy_connect_timeout 3s;
        proxy_read_timeout 20s;`;

process.stdout.write(`# Install under Nginx's http configuration context.
limit_req_zone $binary_remote_addr zone=houzey_leads:10m rate=12r/m;
limit_req_zone $binary_remote_addr zone=houzey_demo:10m rate=30r/s;
log_format houzey_acquisition '$remote_addr [$time_local] $request_method $uri $status $request_time';

server {
    listen 80;
    server_name ${web} ${demo} ${staff};
    location ^~ /.well-known/acme-challenge/ { root /var/www/houzey-acme; }
    location / { return 308 https://$host$request_uri; }
}
server {
    ${tls(web)}
    access_log /var/log/nginx/houzey-public.log houzey_acquisition;
    root /opt/houzey-acquisition/current/dist-public;
    error_page 404 /404.html;
    location = /404.html { internal; }
    location = /status-observations.json {
        root /var/lib/houzey-acquisition/status;
        default_type application/json;
        expires -1;
        try_files $uri =404;
    }
    location ~ ^/api/public/v1/(enquiries|receipt)$ {
        limit_req zone=houzey_leads burst=12 nodelay;
        limit_req_status 429;
        client_max_body_size 12k;
        ${proxy(8803)}
    }
    location ^~ /api/ { return 404; }
    location ~ /\. { return 404; }
    location / { try_files $uri $uri/index.html $uri.html =404; }
}
server {
    ${tls(demo)}
    access_log /var/log/nginx/houzey-demo.log houzey_acquisition;
    client_max_body_size 12k;
    location / {
        limit_req zone=houzey_demo burst=60 nodelay;
        limit_req_status 429;
        ${proxy(8801)}
    }
}
server {
    ${tls(staff)}
    access_log /var/log/nginx/houzey-staff.log houzey_acquisition;
    allow ${staffNetwork};
    deny all;
    client_max_body_size 12k;
    location / {
        ${proxy(8802)}
    }
}
`);
