# Sonda · guía conversacional

Modo **Experience**. El usuario mantiene Stick normal y descarta representarlo en Glyph. Después de probar el punto móvil, el usuario pide **una onda más musical**. La forma actual es un ecualizador de siete barras, sin regresar al personaje de Stick. Se reutilizan crema, tinta, Trebuchet y escena central de la preview; no cambia la identidad de Stick.

## Prueba implementada

Ruta `/glyph/`. Una matriz de 13×13 con máscara circular de 137 luces representa reposo, escucha, pensamiento y respuesta. Reposo: línea de barras con respiración suave; escucha: siete bandas entre 80 Hz y 10 kHz, con ataque rápido y caída suave; pensamiento: cresta que recorre las barras; respuesta: barras de alturas independientes y ritmo aproximado de voz. La amplitud nace simétricamente desde una línea central y respeta el círculo. «Probar la onda» activa una simulación sin solicitar micrófono. Los estados manuales están marcados como simulación. Pausa, cuadrícula y estados se agrupan en «Explorar la luz».

`guide-core.js` separa render y proveedor. La conversación utiliza `qwen2.5:7b` ya instalado en Ollama, únicamente en `http://127.0.0.1:11434`. Se probó primero el modelo 0.6b del motor de Stick; repetía preguntas genéricas. El cambio de modelo afecta solo a Sonda. No se instalan dependencias ni modelos y no hay llamadas de pago.

Historial en memoria: hasta ocho mensajes; entrada de 800 caracteres, respuesta limitada a 1.200; sin herramientas ni ejecución de órdenes del modelo. Cancelación y tiempo límite de 25 segundos. El texto se inserta como texto, nunca HTML. Detener, borrar, ocultar o abandonar la página cancelan la solicitud y detienen voz/micrófono. No se escribe conversación en almacenamiento, archivos ni logs.

La respuesta hablada usa exclusivamente una voz española local del navegador y requiere activar «Responder en voz». `voiceschanged` permite su carga asíncrona. El movimiento acompaña el habla, pero no mide el audio sintetizado ni ofrece sincronía fonética exacta.

El micrófono se solicita solo tras el botón. Su nivel y espectro se calculan localmente sin grabar ni enviar audio y se detiene a los veinte segundos. El dictado solo se intenta con `processLocally=true`, API disponible y paquete español ya instalado. No se descarga un paquete ni se cae silenciosamente a reconocimiento remoto. Si falta dictado, el volumen mueve la sonda y el mensaje se escribe. El acceso a micrófono y el dictado real quedan pendientes de prueba con el usuario.

## Android y límites

El APK 0.2.0 es Stick normal y widget, sin permiso ni servicio Glyph. La sonda todavía es una preview web: no controla luces del teléfono, no es un asistente en segundo plano ni sabe ubicación, sensores o aplicaciones. Ollama funciona en el ordenador; no se presupone que el teléfono pueda usar su localhost.

Para una siguiente prueba nativa, el SDK documenta control desde una app con `setAppMatrixFrame`; el comportamiento específico del 4a Pro debe verificarse en el aparato. Sus juguetes son AOD y reciben eventos por minuto, lo que no demuestra conversación continua con el dispositivo bloqueado. No se promete esa capacidad.

Fuentes: [SDK Nothing](https://github.com/Nothing-Developer-Programme/GlyphMatrix-Developer-Kit), [API de conversación Ollama](https://docs.ollama.com/api/chat), [reconocimiento local](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally).

## Validación

Desde `prototypes/cube-world`:

```sh
node --test tests/glyph-guide.test.cjs tests/glyph-guide-lifecycle.test.cjs android/tests/bundle.test.cjs
```

Las 17 pruebas comprueban matriz, movimiento, contexto limitado, proveedor local, cancelación, tiempos límite, duplicados y recursos del widget. Las pruebas de ciclo de vida del micrófono usan dobles de audio: verifican la liberación de recursos y los avisos, sin acreditar captura ni dictado reales.

La conversación real con Ollama se comprobó en navegador y por CLI. En el navegador, SpeechSynthesis con una voz española local emitió `onend` y la interfaz confirmó el fin de la respuesta. No se certificó auditivamente la calidad de la voz. El micrófono y el dictado siguen pendientes de prueba con audio real.

La revisión visual cubrió escritorio y un iframe de 360×680. Evidencia: [escritorio](../../.impeccable/review/guide-desktop.png) y [ancho móvil](../../.impeccable/review/guide-mobile.png). La captura móvil es una revisión CSS en navegador, no una prueba en dispositivo. Se conservan la mascota original y el experimento anterior en `legacy/stick-glyph/`.

## Refinamiento musical

Se conserva la matriz simulada de 13×13/137 luces. FFT de 1.024 muestras y siete bandas; no se analiza el audio sintetizado, cuyo ritmo sigue siendo aproximado. Diez pruebas del módulo y ciclo de vida pasan tras este cambio, incluida separación de bandas, silencio y límites. Las ocho pruebas del bundle Android pasaron en la entrega anterior; este cambio es solo web y no modifica el APK. La reacción a un micrófono real sigue pendiente de prueba con el usuario. Detalle y referencias de evidencia en el [informe de revisión de la onda](../../.impeccable/review/wave-review.json).
