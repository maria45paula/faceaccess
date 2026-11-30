# FaceAccess — estructura MVC

## Estructura del proyecto

- `config/`: configuración de servicios externos, como MySQL.
- `models/`: consultas y operaciones de acceso a datos.
- `views/`: páginas HTML que ve el usuario.
- `controllers/`: lógica que recibe las peticiones, valida datos y responde.
- `routes/`: direcciones de la API; conectan las rutas con sus controladores.
- `middleware/`: comprobaciones que se ejecutan antes de llegar al controlador.
- `public/`: archivos que el navegador puede descargar (CSS, JavaScript y modelos faciales).
- `uploads/`: fotografías registradas; no se publican directamente por seguridad.
- `database/`: script SQL para crear la base de datos.

## Requisitos

- Node.js
- MySQL
- Base de datos `faceaccess` creada con `database/faceaccess_completo.sql`

## Instalación

1. Abre una terminal dentro de la carpeta del proyecto.
2. Instala las dependencias:

   ```bash
   npm install
   ```

3. Configura las variables de entorno con los datos de tu MySQL.

   En PowerShell, por ejemplo:

   ```powershell
   $env:DB_HOST="localhost"
   $env:DB_PORT="3307"
   $env:DB_USER="root"
   $env:DB_PASSWORD="TU_CONTRASENA_MYSQL"
   $env:DB_NAME="faceaccess"
   $env:SESSION_SECRET="UNA_FRASE_LARGA_Y_PRIVADA"
   ```

4. Inicia el servidor:

   ```bash
   npm start
   ```

5. Abre `http://localhost:3000`.

## Recorrido MVC de una petición

Ejemplo: registrar un estudiante.

1. La vista `views/panel.html` recoge los datos del formulario.
2. El navegador envía una petición a `/api/estudiantes`.
3. `routes/estudiantesRoutes.js` recibe la ruta y la dirige al controlador.
4. `controllers/estudiantesController.js` valida la información y coordina el registro.
5. `models/estudiantesModel.js` ejecuta las operaciones en MySQL.
6. El controlador devuelve la respuesta JSON a la vista.

## Importante

- Los modelos faciales están en una sola ubicación: `public/models/`.
- Las librerías del navegador están en `public/js/`.
- Las fotografías se sirven mediante la ruta protegida `/api/estudiantes/:id/foto`.
- No subas contraseñas ni claves privadas al repositorio. Configúralas en variables de entorno.
