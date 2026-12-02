# DAE LAB15 — Seguridad de la tienda (Tienda Aura)

Alumna: Amore Salcedo Macedo · Parte del proyecto del laboratorio 14.

## Autenticación con JWT

| Ruta | Para qué |
|---|---|
| `POST /api/token/` | Usuario y contraseña → `access` y `refresh`. Máximo 10 intentos por minuto. |
| `POST /api/token/refresh/` | `refresh` → un `access` nuevo. El `refresh` usado pasa a la lista negra. |
| `GET /api/auth/me/` | Datos del usuario del token. |
| `POST /api/auth/logout/` | Manda el `refresh` a la lista negra. |

- El `access` dura `JWT_ACCESS_MINUTES` minutos (5 por defecto); el `refresh`, un día.
- Todas las peticiones protegidas llevan `Authorization: Bearer <access>`.

## Permisos por recurso

| Recurso | Sin sesión | Cliente con token | Personal (`is_staff`) |
|---|---|---|---|
| Ver productos y categorías | Sí | Sí | Sí |
| Crear, editar o borrar productos y categorías | 401 | 403 | Sí |
| Exámenes del quiz (escritura) | 401 | 403 | Sí |
| Pedidos (ver y crear) | 401 | Solo los suyos (uno ajeno da 404) | Solo los suyos |

El permiso por defecto de la API es `IsAuthenticated`: lo que es público lo dice cada vista.

## Token en el cliente

- Solo `client/src/services/apiClient.js` toca los tokens.
- El `access` vive en memoria. El `refresh` se guarda en `localStorage` para que la sesión sobreviva a una recarga.
- El interceptor de petición agrega `Bearer`.
- El interceptor de respuesta, ante un 401, refresca una vez y repite la petición. Si el refresco falla, cierra la sesión y lleva a `/login`.

## Variables de entorno

Copia `server/.env.example` a `server/.env` y `client/.env.example` a `client/.env`. Ninguno de los dos `.env` se sube al repositorio.

- **Servidor:** `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `DJANGO_CORS_ORIGINS`, `JWT_ACCESS_MINUTES`, `DJANGO_LOGIN_RATE`.
- **Cliente:** solo `VITE_API_URL`. Vite mete las variables `VITE_*` en el JavaScript que descarga el navegador, así que ahí nunca va un secreto.

## Informe de auditoría

| # | Comprobación | Hallazgo | Corrección | Estado |
|---|---|---|---|---|
| 1 | Autenticación por token con caducidad | Token de DRF sin caducidad | SimpleJWT: access de 5 min, refresh de 1 día con rotación y lista negra | Corregido |
| 2 | Permiso por defecto | `AllowAny` | `IsAuthenticated`; las vistas públicas lo declaran | Corregido |
| 3 | Catálogo: escritura solo personal | Ya era `IsStaffOrReadOnly` | Prueba automática 401/403 | Correcto |
| 4 | Otros recursos de escritura | El API del quiz aceptaba escrituras sin sesión | `IsStaffOrReadOnly` en el quiz | Corregido |
| 5 | Pedido ajeno (IDOR) | Ya filtraba por dueño: 404 | Prueba automática | Correcto |
| 6 | Total calculado en el servidor | Ya ignoraba `total` y `unit_price` enviados | Prueba automática | Correcto |
| 7 | Fuerza bruta en el ingreso | Sin límite de intentos | 10 intentos por minuto: 429 | Corregido |
| 8 | Token en el cliente | Token permanente en `localStorage` | Access en memoria; refresh con rotación | Corregido (mejorable) |
| 9 | Claves y direcciones en el código | La clave y los orígenes ya venían del entorno | `.env` con python-dotenv, `ALLOWED_HOSTS` del entorno, `.env.example` | Corregido |
| 10 | `manage.py check --deploy` | 1 error y 4 avisos | Correo SMTP y cookies seguras, HTTPS y HSTS cuando `DEBUG=0` | Corregido |
| 11 | Dependencias con vulnerabilidades | `npm audit` y `pip-audit`: 0 | — | Correcto |
| 12 | Claves en el repositorio | Ninguna en el historial | `.env*` en `.gitignore` | Correcto |

**Pendientes:**

- HTTPS real y HSTS con subdominios y preload: necesita dominio y certificado.
- Pasar el refresh a una cookie `HttpOnly`.
- Base de datos PostgreSQL para producción.

## Levantar el servidor (puerto 8013)

```powershell
cd server
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env   # y completa DJANGO_SECRET_KEY
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_catalog
.\.venv\Scripts\python.exe manage.py createsuperuser
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8013
```

## Levantar el cliente (puerto 5173)

```powershell
cd client
copy .env.example .env
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

## Verificación

```powershell
cd server; .\.venv\Scripts\python.exe manage.py test catalog quiz accounts orders
cd client; npm run lint; npm run build
```
