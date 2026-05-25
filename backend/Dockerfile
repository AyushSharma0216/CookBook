# ──────────────────────────────────────────────────────────────────
# Laravel 12 + MongoDB extension, optimised for Render / Fly / etc.
# ──────────────────────────────────────────────────────────────────
FROM php:8.2-cli-alpine

# System deps + PHP build tools needed for the mongodb extension
RUN apk add --no-cache \
        git \
        zip \
        unzip \
        curl \
        oniguruma-dev \
        libzip-dev \
        openssl-dev \
        pkgconfig \
        $PHPIZE_DEPS \
    && pecl install mongodb \
    && docker-php-ext-enable mongodb \
    && docker-php-ext-install \
        bcmath \
        mbstring \
        zip

# Composer (multi-stage style — copy the binary from the official image)
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app

# Install PHP deps first (better layer caching) — copy only the lock
# files, install, then bring in the rest of the source.
COPY composer.json composer.lock ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-progress --no-scripts

# Bring in the rest of the application code
COPY . .

# Finish composer setup now that artisan exists
RUN composer dump-autoload --optimize --no-dev \
    && php artisan package:discover --ansi

# Render injects its own $PORT — bind to all interfaces so traffic reaches us
ENV PORT=8000
EXPOSE 8000

# Start command: cache config + serve. Use sh -c so $PORT expands.
CMD ["sh", "-c", "php artisan config:cache && php artisan route:cache && php artisan serve --host=0.0.0.0 --port=${PORT}"]
