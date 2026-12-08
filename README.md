# Client Gateway

API HTTP central del proyecto de microservicios construida con NestJS. Actúa
como punto de entrada para los servicios de productos, órdenes y autenticación,
y los comunica mediante NATS.

El gateway expone rutas bajo el prefijo `/api`, valida los payloads con DTOs y
convierte las respuestas y errores RPC en respuestas HTTP.

## Arquitectura

```text
Cliente HTTP
    |
    v
Client Gateway (:3000 local / configurable)
    |
    v
NATS (nats://nats-server:4222)
    |
    +--> Products microservice
    +--> Orders microservice
    +--> Auth microservice
```

### Servicios integrados

| Servicio | Propósito |
| --- | --- |
| Products | CRUD de productos |
| Orders | Creación y consulta de órdenes, filtros y cambio de estado |
| Auth | Registro, inicio de sesión y verificación de JWT |

## Requisitos

- Node.js y npm
- npm
- Docker y Docker Compose para el entorno recomendado
- NATS

## Configuración

El gateway espera las siguientes variables:

| Variable | Descripción | Ejemplo local |
| --- | --- | --- |
| `PORT` | Puerto interno de la aplicación | `3000` |
| `NATS_SERVERS` | Lista de servidores NATS separada por comas | `nats://localhost:4222` |

En el despliegue Docker se usa el archivo de entorno de la raíz del
repositorio. Crea el `.env` a partir de `.env.template`:

```powershell
Copy-Item .env.template .env
```

Ejemplo mínimo para ejecutar el gateway directamente:

```env
PORT=3000
NATS_SERVERS=nats://localhost:4222
```

Dentro de Docker Compose, el nombre DNS de NATS es `nats-server`, por lo que la
variable debe ser:

```env
NATS_SERVERS=nats://nats-server:4222
```

## Ejecutar el gateway

### Con Docker Compose

Desde la raíz del repositorio:

```powershell
docker compose up --build
```

El gateway estará disponible en `http://localhost:3000/api` por defecto. Si
`CLIENT_GATEWAY_PORT` tiene otro valor en `.env`, usa ese puerto publicado.

Otros comandos útiles:

```powershell
# Ver los servicios en ejecución
docker compose ps

# Ver los logs del gateway
docker compose logs -f client-gateway

# Detener todos los servicios
docker compose down
```

### De forma local

Instala las dependencias y levanta NATS:

```powershell
npm install
docker run --name nats-server -p 4222:4222 -p 8222:8222 nats
```

Crea `.env` dentro de este directorio y ejecuta:

```powershell
npm run start:dev
```

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run start` | Inicia la aplicación |
| `npm run start:dev` | Inicia con watch mode |
| `npm run start:debug` | Inicia con inspector y watch mode |
| `npm run start:prod` | Ejecuta el build de producción |
| `npm run build` | Genera la carpeta `dist` |
| `npm run lint` | Ejecuta oxlint sobre `src` y `test` |
| `npm run format` | Formatea TypeScript con Prettier |
| `npm run test` | Ejecuta pruebas unitarias |
| `npm run test:e2e` | Ejecuta pruebas end-to-end |
| `npm run test:cov` | Ejecuta pruebas con cobertura |

## API

Todas las rutas requieren el prefijo `/api`.

### Productos

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/products` | Crear un producto |
| `GET` | `/api/products?page=1&limit=10` | Listar productos con paginación |
| `GET` | `/api/products/:id` | Obtener un producto por ID numérico |
| `PATCH` | `/api/products/:id` | Actualizar un producto |
| `DELETE` | `/api/products/:id` | Eliminar un producto |

Ejemplo de creación:

```json
{
  "name": "Teclado",
  "price": 89.99
}
```

### Órdenes

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/orders` | Crear una orden |
| `GET` | `/api/orders?page=1&limit=10&status=PENDING` | Listar órdenes con paginación y estado opcional |
| `GET` | `/api/orders/id/:id` | Obtener una orden por UUID |
| `GET` | `/api/orders/:status?page=1&limit=10` | Listar órdenes por estado |
| `PATCH` | `/api/orders/:id` | Cambiar el estado de una orden |

Estados válidos:

- `PENDING`
- `DELIVERED`
- `CANCELLED`
- `PAID`

Ejemplo de creación:

```json
{
  "items": [
    {
      "productId": 1,
      "quantity": 2,
      "price": 89.99
    }
  ]
}
```

Ejemplo de cambio de estado:

```json
{
  "status": "PAID"
}
```

### Autenticación

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Registrar un usuario |
| `POST` | `/api/auth/login` | Iniciar sesión |
| `GET` | `/api/auth/verify` | Verificar el token bearer |

Ejemplo de registro:

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "password": "StrongPassword123!"
}
```

Ejemplo de inicio de sesión:

```json
{
  "email": "ada@example.com",
  "password": "StrongPassword123!"
}
```

Para la ruta protegida:

```http
GET /api/auth/verify
Authorization: Bearer <token>
```

## Validación y errores

Los endpoints usan `ValidationPipe` global con:

- `whitelist: true`
- `forbidNonWhitelisted: true`

Los errores de los microservicios recibidos por NATS pasan por
`RpcCustomExceptionFilter` y se transforman en errores HTTP.

## Estructura

```text
client-gateway-h/
├── src/
│   ├── auth/
│   │   ├── decorators/
│   │   ├── dto/
│   │   ├── guards/
│   │   └── interfaces/
│   ├── common/
│   │   ├── dtos/
│   │   └── exceptions/
│   ├── config/
│   ├── orders/
│   │   ├── dto/
│   │   └── enum/
│   ├── products/
│   │   └── dto/
│   ├── transports/
│   ├── app.module.ts
│   └── main.ts
├── test/
├── .env.template
├── package.json
└── tsconfig.json
```

## Tecnología

- NestJS
- TypeScript
- NATS
- class-validator y class-transformer
- RxJS
- Joi y dotenv
- Jest
- oxlint y Prettier

## Resolución de problemas

### El gateway no puede conectarse a NATS

1. Comprueba que el contenedor de NATS esté activo.
2. Usa `nats://nats-server:4222` dentro de Docker Compose.
3. Usa `nats://localhost:4222` al ejecutar el gateway fuera de Docker.
4. Revisa `docker compose logs nats-server`.

### Un microservicio no responde

- Comprueba que esté iniciado con `docker compose ps`.
- Revisa sus logs con `docker compose logs products-ms`, `orders-ms` o
  `auth-ms`.
- Confirma que comparte el mismo valor de `NATS_SERVERS`.
- Verifica que el patrón enviado por el gateway coincida con el suscriptor.

### Puertos ocupados

El puerto publicado del gateway se configura con `CLIENT_GATEWAY_PORT` en el
`.env` de la raíz. El servicio sigue escuchando internamente en `3000`.

## Licencia

Este proyecto está configurado como `UNLICENSED`.
