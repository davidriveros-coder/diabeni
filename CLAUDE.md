# Diabeni

App de acompañamiento para personas en su primer año con diabetes en Chile. Es una PWA de un solo archivo (`www/index.html`) envuelta con Capacitor para Android. Cuentas y datos en Supabase (proyecto `yjaewqpwuywkxmjrgeod`, login con correo y clave, RLS por usuario). La IA pasa por una Edge Function de Supabase (`supabase/functions/ai/index.ts`) que exige sesión, limita consultas por usuario (20/hora, 80/día, tabla `ia_uso`) y usa Gemini (plan gratis, secreto `GEMINI_API_KEY`) y como respaldo Claude con `PROVEEDOR=claude` y `ANTHROPIC_API_KEY`. No se usa Netlify.

## Estructura

* `www/index.html`: toda la app (HTML, CSS y JS en un archivo). Estado en `localStorage` con la clave `dbn4`.
* `www/sw.js`: service worker para la versión web. No se registra dentro de Capacitor.
* `supabase/functions/ai/index.ts`: proxy a la API de Anthropic. Se despliega con verify_jwt activo.
* `android/`: proyecto nativo generado por `npx cap add android`. No editar a mano salvo `AndroidManifest.xml` e íconos.

## Comandos

* `npx cap sync android` después de cualquier cambio en `www/`.
* `npx cap open android` para abrir en Android Studio.
* En `android/`, `.\gradlew assembleDebug` compila el APK de prueba sin abrir Android Studio.

## Reglas

* Nunca poner la clave de Anthropic en `www/` ni en `android/`.
* Diabeni no es médico: nunca dar dosis de insulina ni cambios de medicación. Bajo 70 aplica la regla de 15 g; bajo 54 urgencia (131 SAMU); desde 300 contactar al equipo de salud.
* Textos en español de Chile, cálidos y breves. Sin guiones largos ni rayas en los textos.
* Mantener la app en un solo archivo HTML salvo que el usuario pida separarla.

## Pendientes (en orden)

1. Quitar los datos de demostración del estado inicial `S` (lecturas `sr`, HbA1c "Ago 8.1", comidas de ayer, pregunta de ejemplo).
2. Pantalla de configuración para `S.fa`, `S.po` y `S.meta` (rango en ayunas, después de comer y meta diaria de carbohidratos).
3. Seguridad del endpoint: falta que el cliente envíe solo el tipo de acción (`chat`, `receta`, `foto`, `texto`) y los datos, y que los prompts se armen en la Edge Function. El límite por usuario ya está hecho.
4. En hipoglicemia (`l.lo`), ocultar las opciones de comida y dejar solo los pasos 15/15 con el temporizador.
5. Guardar hora en cada lectura; agregar exportar y borrar datos.
6. Escapar el nombre del usuario y las preguntas al médico antes de insertarlos en el HTML.
