# CookBook — Auth backend (Laravel + MongoDB + Sessions)

Minimal API backend for the CookBook frontend. Provides signup, login,
logout, and an authenticated `me` endpoint. Stores users in MongoDB and
keeps the user signed in via a regular **session cookie** — no API tokens,
no Sanctum, no third-party auth package.

Built strictly within the course syllabus (Units I–VI): MVC framework,
routing, controllers, controller middleware, request data retrieval,
sessions, form validation, migrations, MongoDB with Laravel, and Eloquent
ORM.

## Stack

- Laravel 12
- MongoDB (via `mongodb/laravel-mongodb`)
- PHP session cookie auth (file driver — `storage/framework/sessions`)
- Google OAuth via Laravel Socialite
- PHP 8.2+, MongoDB 7+, ext-mongodb

## One-time setup

```bash
# 1. Scaffold a fresh Laravel project inside this folder
composer create-project laravel/laravel .

# 2. Add MongoDB driver + Google OAuth
composer require mongodb/laravel-mongodb
composer require laravel/socialite

# 3. Copy the files from this repo over the scaffolded ones.

# 4. Set up env
cp .env.example .env
php artisan key:generate

# 5. Create the unique indexes in MongoDB (make sure mongod is running)
php artisan migrate

# 6. Serve on localhost (matches Vite + Google OAuth redirect URIs)
php artisan serve --host=localhost --port=8000

# Windows: `backend/cacert.pem` is bundled so PHP can call Google APIs over HTTPS.
```

## API

All endpoints return JSON. Auth happens via a **session cookie** named
`cookbook-session`. The cookie is set on register/login and cleared on
logout. Send the cookie back on every request to stay signed in.

| Method | Path                | Auth | Body                            | Returns          |
|--------|---------------------|------|---------------------------------|------------------|
| POST   | `/api/auth/register`| —    | `{ username, email, password }` | `{ user }`       |
| POST   | `/api/auth/login`   | —    | `{ email, password }`           | `{ user }`       |
| GET    | `/api/auth/me`      | yes  | —                               | `{ user }`       |
| POST   | `/api/auth/logout`  | yes  | —                               | `{ message }`    |

Google sign-in (browser redirect, sets the same session cookie):

| Method | Path                         | Description                          |
|--------|------------------------------|--------------------------------------|
| GET    | `/api/auth/google/redirect`  | Redirect to Google consent screen    |
| GET    | `/api/auth/google/callback`  | Handle callback, then redirect to UI |

## Validation (inline in [`AuthController`](app/Http/Controllers/AuthController.php))

| Field      | Rules                                          |
|------------|------------------------------------------------|
| `username` | required, string, 3–30 chars, unique           |
| `email`    | required, valid RFC email, unique              |
| `password` | required, string, min 6 chars                  |

A validation failure returns `422` with a JSON `errors` map.

## Schema

The `users` collection contains only:

```js
{
  _id:        ObjectId,
  username:   String,   // unique index
  email:      String,   // unique index
  password:   String,   // bcrypt hash (via 'hashed' cast)
  created_at: ISODate,
  updated_at: ISODate,
}
```

No second collection — sessions live as files under
`storage/framework/sessions/`, not in MongoDB.

## How auth works

1. **Register / Login** — `$request->session()->put('user_id', $id)`.
2. **`session.auth` middleware** ([`EnsureSession`](app/Http/Middleware/EnsureSession.php))
   checks `session()->has('user_id')` on protected routes — if not, 401 JSON.
3. **`/me`** — loads the user with `User::find(session()->get('user_id'))`.
4. **Logout** — `forget('user_id')` + `invalidate()` + `regenerateToken()`.

## Calling the API from React

The frontend must send the session cookie on every request:

```js
fetch('http://localhost:8000/api/auth/login', {
  method: 'POST',
  credentials: 'include',           // <-- required
  headers: {
    'Content-Type': 'application/json',
    'Accept':       'application/json',
  },
  body: JSON.stringify({ email, password }),
});
```

Or with axios:

```js
axios.defaults.withCredentials = true;
```

CORS is already configured to allow Vite ports 5173–5176 with
`supports_credentials: true`.
