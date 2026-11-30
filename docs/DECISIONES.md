# Registro de decisiones

Las respuestas del autor que cambiaron lo que se construyó, con fecha y, cuando importa, sus palabras textuales. Las decisiones anteriores al agente reactivo (personaje, sprites, rutina diaria, Glyph) están narradas en [PRODUCT.md](../PRODUCT.md) y en los [contratos de superficie](contratos/).

## Agente reactivo y publicación (noviembre de 2026)

- Petición: «un agente conversacional que no hable, sino que simplemente reaccione, responda y haga cosas», conectado a ElevenLabs, OpenAI o Anthropic, «con los states y todo».
- Entrada: «Voz y texto».
- Camino elegido: «Vamos con A» — pulsar para hablar, transcripción con ElevenLabs y decisión de Claude; se descartó por ahora el agente de ElevenLabs siempre a la escucha.
- Gasto: diseño aprobado («Sí, apruebo») con interruptor apagado por defecto y tope de 100 mensajes al día (`STICK_DAILY_LIMIT`). Es un tope de mensajes para este prototipo, no un presupuesto en euros; `MAX_JOB_COST_EUR` y `MAX_MONTHLY_COST_EUR` siguen sin definir.
- Ejecución: nativa, en una sesión.
- Sigue sin haber claves configuradas; la integración con Anthropic y ElevenLabs existe solo en `server/` y no se ha probado contra los servicios reales.
- 27/11/2026: «Desplégalo en Cloudflare» y «publica en mi worker». Publicado como Worker nuevo `stick` (`https://stick.olmedcr.workers.dev`), público y sin secretos. No había un Worker previo con nombre relacionado; no se sobrescribió ninguno.
- 27/11/2026: portada «más mínima, un poco más de color… casi como si fuese un juguete»: bisel negro, tres botones, barra corta de texto y audio; fuera título, hora, frases de pensamiento y recuento de píxeles. Decisiones de Claude, no confirmadas: color naranja de la carcasa y que los tres botones sean cuadrícula, pausa y «Su día».
- 27/11/2026: «Déjala pública». La web `https://stick.olmedcr.workers.dev` queda abierta, sin Cloudflare Access, tras avisar de que cualquiera puede gastar hasta el tope diario cuando haya claves y de que se publican los sprites derivados del juguete original.
- 27/11/2026: voz — «Aparece, pero es como unas notas de audio. No es un micrófono que se activa y ya está.» El micrófono pasa de mantener pulsado a interruptor con detección de voz en el navegador; la transcripción sigue en ElevenLabs. Comprobado por Claude que la clave reutilizada transcribe en la web publicada.
