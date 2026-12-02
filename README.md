# DAE LAB14 — Componentes de la tienda (Tienda Aura)

Alumna: Amore Salcedo Macedo · Parte del proyecto del laboratorio 13.

## Reparto entre servidor y cliente

| Pieza | Servidor (`server/`, Django + DRF) | Cliente (`client/`, React + Vite) |
|---|---|---|
| Base de datos | `catalog` (Category, Product) y `orders` (Order, OrderItem) con migraciones | — |
| Identidad | `accounts`: `POST /api/auth/login/` (authenticate + Token), `GET /api/auth/me/`, `POST /api/auth/logout/` | `authService`, `AuthProvider`/`useAuth`, `LoginPage`, sesión en `localStorage` |
| Token | `TokenAuthentication` (`rest_framework.authtoken`) | Interceptor de Axios en `services/apiClient.js` que envía `Authorization: Token …` |
| Protección | `OrderViewSet` con `IsAuthenticated`, filtrado por `request.user`; catálogo con `IsStaffOrReadOnly` | `ProtectedRoute` para `/orders` y para el alta y la edición de productos |
| Carrito | — (no existe en el servidor) | `CartProvider`/`useCart` + `utils/cart.js`, persistido en `localStorage` |
| Pedido | `POST /api/orders/`: valida stock con `select_for_update`, congela el precio, descuenta stock y calcula el total | `orderService.create` envía solo `product_id` y `quantity` |
| Pantallas | Admin: pedido con sus líneas en un `TabularInline` | Catálogo `/`, detalle `/products/:id`, carrito `/cart`, ingreso `/login`, mis pedidos `/orders` |

## Dónde vive el carrito y por qué

El carrito vive **solo en el cliente**, en `CartProvider`, que envuelve al enrutador desde `main.jsx`.

- **Estado compartido:** como está por encima de las rutas, el catálogo, el detalle, el carrito y el contador de la cabecera leen y modifican la misma copia con `useCart()`. Ninguna pantalla guarda su propio carrito.
- **Persistencia:** un `useEffect` guarda los artículos en `localStorage` (`tienda-aura-cart`) cada vez que cambian, y `useReducer` lo carga al iniciar. Así el carrito sobrevive a una recarga y también se puede llenar sin haber ingresado.
- **Por qué no en el servidor:** un carrito es una intención, no un compromiso. No reserva stock ni necesita identidad. Guardarlo en el servidor obligaría a ingresar antes de comprar y llenaría la base de datos de carritos abandonados.
- **El total del carrito es provisional:** se calcula con los precios que mostró el catálogo. El servidor vuelve a leer los precios y el stock al crear el pedido, y ese total es el que vale.

## Cuándo se descuenta el stock

El stock se descuenta **al crear el pedido** (estado `pending`), dentro de `transaction.atomic()` y con `select_for_update()` sobre los productos.

- Así, la última unidad no se puede vender dos veces: el segundo pedido recibe 400 con `Insufficient stock`.
- Si se descontara al pagar, dos clientes podrían crear pedidos por la misma unidad y uno se enteraría del problema recién al pagar.
- Si los pedidos llegan a la vez, hay dos defensas:
  1. `select_for_update()` bloquea las filas de los productos: en PostgreSQL, el segundo pedido espera al primero y luego lee el stock real.
  2. El descuento es un `UPDATE … SET stock = stock - n WHERE stock >= n` atómico. Si no actualiza ninguna fila, la transacción se revierte con 400. Esto funciona incluso en SQLite, donde `select_for_update` no tiene efecto.
- Queda pendiente para el pago (semana 16): liberar el stock de los pedidos `pending` que se anulen o venzan.

## Levantar el servidor (puerto 8013)

```powershell
cd server
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_catalog
.\.venv\Scripts\python.exe manage.py createsuperuser
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8013
```

Crea los usuarios de prueba desde `/admin/auth/user/add/`, con las credenciales acordadas en clase. No se guardan en el repositorio.

## Levantar el cliente (puerto 5173)

```powershell
cd client
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

## Verificación

```powershell
cd server; .\.venv\Scripts\python.exe manage.py test catalog quiz accounts orders
cd client; npm run lint; npm run build
```
