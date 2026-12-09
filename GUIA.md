# Diabeni en Android Studio

Este proyecto envuelve la app web de Diabeni con Capacitor, que la convierte en una app Android nativa. La IA sigue funcionando a través de tu función en Netlify, así que la clave de Anthropic nunca queda dentro del celular.

## Qué hay en esta carpeta

| Archivo o carpeta | Para qué sirve |
|---|---|
| `www/` | La app web (index.html, íconos, manifest). Es lo único que editas para cambiar la app. |
| `netlify/functions/ai.js` | El servidor intermedio de la IA, ahora con CORS para aceptar llamadas desde Android. |
| `netlify.toml` | Le dice a Netlify que publique `www` y la función. |
| `capacitor.config.json` | Nombre e identificador de la app (`cl.diabeni.app`). |
| `package.json` | Dependencias de Capacitor. |
| `CLAUDE.md` | Contexto del proyecto para Claude Code. |

La carpeta `android/` todavía no existe: se crea en el paso 3.

## Antes de empezar

Instala Node.js (versión LTS, desde nodejs.org) y Android Studio. Al abrir Android Studio por primera vez deja que instale el Android SDK.

## Pasos

**1. Pon la URL de tu sitio.** Abre `www/index.html` y busca esta línea cerca del inicio del script:

```js
var SITIO="https://TU-SITIO.netlify.app"
```

Cámbiala por la dirección real de tu sitio en Netlify.

**2. Vuelve a desplegar en Netlify.** La función `ai.js` cambió (ahora acepta llamadas desde la app), así que hay que subirla de nuevo. Si usas GitHub, basta con subir los cambios. Si usas la CLI:

```
netlify deploy --prod
```

**3. Crea el proyecto Android.** Abre PowerShell en esta carpeta (en el Explorador, clic derecho dentro de la carpeta y "Abrir en Terminal") y ejecuta:

```
npm install
npx cap add android
npx cap open android
```

El último comando abre Android Studio. Espera a que termine el "Gradle sync" en la barra de abajo.

**4. Pruébala.** Conecta tu celular por USB con la depuración USB activada, o crea un emulador en Device Manager. Después aprieta el botón ▶ Run.

**5. Cada vez que cambies algo en `www/`:**

```
npx cap sync android
```

Después vuelves a darle Run en Android Studio.

## Ícono de la app

En Android Studio, clic derecho en `app > res` y luego New > Image Asset. Elige `www/icon-512.png` como imagen.

## Si la cámara no abre

Agrega esta línea en `android/app/src/main/AndroidManifest.xml`, antes de `<application`:

```xml
<uses-permission android:name="android.permission.CAMERA" />
```

## Reglas que no hay que romper

* Nunca pongas la clave de Anthropic dentro de `www/`. Un APK se puede descompilar y cualquiera la sacaría.
* Para publicar en Google Play, Play pide declarar que la app es de salud y tener una política de privacidad.

## Pendientes antes de un piloto con pacientes

1. Quitar los datos de demostración del estado inicial (lecturas inventadas, HbA1c 8,1 %, comidas de ayer).
2. Agregar una pantalla para que cada persona ingrese su rango de glicemia y su meta de carbohidratos.
3. Mover los prompts al servidor y limitar las consultas por persona, para que nadie use el endpoint como un Claude gratis.
4. En hipoglicemia, mostrar solo los pasos 15/15 en vez de las opciones de comida.
5. Guardar la hora de cada medición y agregar opciones para exportar y borrar los datos.
6. Aviso de privacidad y consentimiento (Ley 21.719).
