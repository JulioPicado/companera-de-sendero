# Compañera de sendero

Prototipo de la compañera de sendero de La Piedra del Indio Waterfalls, en San Miguel de Tilarán. Es para quien camina las cataratas por su cuenta: un audio corto en cada parada, descargado en la recepción, usable sin señal.

La voz que suena ahora es una muestra generada para probar el recorrido. La definitiva la graba la familia. La aplicación no interpreta los petroglifos, no cobra y no aparta cupos.

## Cómo abrirla

En Windows, desde esta carpeta:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\servir.ps1
```

Después abra http://localhost:8765/ en el teléfono o en el navegador. No la abra como archivo suelto: sin un servidor, el modo sin señal no puede instalarse.

## Probar sin señal

1. En la recepción (con wifi), entre a **Antes de salir** y toque **Descargar relatos**.
2. Active el modo avión.
3. Abra de nuevo el recorrido y compruebe que cada parada suena igual.

Las 4:00 p. m. y los 45 minutos que muestra la aplicación son del sendero a pie, no de la cabalgata.

## Reemplazar los audios

Mantenga el nombre del archivo (`recepcion.wav`, `inicio.wav`, `catarata-1.wav` … `catarata-4.wav`, `petroglifo.wav`, `regreso.wav`) dentro de `audio/es` y `audio/en`. El texto que se lee en pantalla está en `content/copy.json`.

Para regenerar la muestra con las voces de Windows:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\generar-audios.ps1
```

Los códigos para imprimir usan [qrcode-generator](http://www.d-project.com/) (MIT).
