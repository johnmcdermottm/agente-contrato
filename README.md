# Mesa Legal · Barcelona Sporting Club

Aplicación local en React y Vite para el departamento legal. Requiere Node.js 24 (también funciona con Node.js 22.13 o posterior de la rama 22).

## Iniciar

Desde la carpeta del proyecto:

```sh
npm ci
npm run dev
```

Abre la dirección que imprime Vite (habitualmente http://localhost:5173). Para compilar, ejecuta `npm run build`. Para servir localmente esa compilación, ejecuta `npm run preview`.

## Flujo de trabajo

1. En la vista inicial puedes explorar los datos ficticios o elegir **Abrir mi repositorio**.
2. Elige **Subir contrato** y selecciona un PDF, DOCX o TXT de hasta 25 MB. La aplicación analiza el nombre y el texto en el navegador y propone uno de los siete módulos cuando encuentra indicios suficientes.
3. Confirma o modifica la categoría, completa los campos y guarda. El primer contrato guardado cierra la vista de ejemplo.
4. Abre un contrato para descargar el archivo original, editar sus datos, actualizar el estado o eliminarlo. La vista de Agenda muestra los contratos vigentes con fecha de vencimiento desde hoy hasta dentro de 60 días, inclusive.

La clasificación usa reglas por términos en español. Los PDF escaneados requieren elegir el módulo manualmente cuando el nombre no da una señal suficiente. No se aplica OCR.

IndexedDB almacena los archivos y sus datos en el perfil del navegador, vinculados a su dirección y puerto. Usa la misma dirección y el mismo perfil para volver al repositorio. Borrar los datos del sitio borra el repositorio. No hay servidor documental, sincronización entre equipos, autenticación ni copia de seguridad automática. La aplicación no envía el contenido de los contratos a servicios externos.

Escudo tomado del [sitio oficial de Barcelona Sporting Club](https://www.barcelonasc.com.ec/).

## Entrega en Railway

1. Sube esta carpeta a un repositorio de GitHub con el código fuente y el archivo de bloqueo de npm.
2. En Railway, crea un proyecto desde ese repositorio de GitHub. Autoriza a Railway para leer el repositorio si te lo solicita.
3. En la configuración del servicio, abre **Networking → Public Networking → Generate Domain**.
4. Abre el dominio generado. En la demo, cada módulo presenta un contrato ficticio con un adjunto TXT descargable.

La configuración de Railway compila React y ejecuta `npm start`. Para probar esa misma compilación localmente, ejecuta `npm ci`, `npm run build` y `npm start`; el servidor usa el puerto 3000 por omisión.

La demo se puede abrir sin cuenta. El repositorio que aparece al salir de la demo sigue siendo local al navegador. Para compartir contratos reales hace falta una instancia privada con autenticación y almacenamiento compartido.
