# Ejecutar y publicar Stick

Stick se puede abrir de cuatro formas. Todas usan el mismo código; cambia qué parte del agente está disponible.

```mermaid
flowchart LR
  subgraph Local["En tu ordenador"]
    A["Archivo o servidor estático<br/>rutina + Ollama opcional"]
    B["Servidor local Node<br/>+ agente reactivo"]
    C["Ensayo<br/>+ respuestas simuladas"]
  end
  subgraph Nube["En internet"]
    D["Cloudflare Worker<br/>+ agente reactivo"]
  end
  subgraph Movil["En el móvil"]
    E["App Android<br/>rutina + widget, sin red"]
  end
```

| Forma | Rutina diaria | Ollama | Reacciones con Claude | Voz | Necesita claves |
| --- | :-: | :-: | :-: | :-: | :-: |
| Archivo o servidor estático | ✓ | ✓ | — | — | No |
| Servidor local (`npm run dev`) | ✓ | ✓ | ✓ | ✓ | Sí |
| Ensayo (`npm run ensayo`) | ✓ | ✓ | simuladas | simulada | No |
| Cloudflare Worker | ✓ | — | ✓ | ✓ | Sí, como secretos |
| App Android | ✓ | — | — | — | No |

**Requisitos:** Node 22 o superior. El proyecto no tiene dependencias: no hay `npm install`. Para publicar se usa `wrangler` mediante `npx`, que lo descarga la primera vez.

---

## Archivo o servidor estático

```bash
npm run estatico
```

Equivale a `python3 -m http.server 8765 --bind 127.0.0.1`. Abre `http://127.0.0.1:8765/`. También funciona abriendo `index.html` directamente, aunque entonces el navegador no deja hablar con Ollama.

Para que la rutina use un modelo local, instala [Ollama](https://ollama.com) y un modelo pequeño:

```bash
ollama pull qwen3:0.6b
```

Stick lo detecta al abrir. En «Su día → Usar IA local» puedes desactivarlo o volver a conectar.

## Servidor local con el agente reactivo

1. Copia la plantilla de claves:

   ```bash
   cp .env.example .env
   ```

2. Rellena `ANTHROPIC_API_KEY` y, si quieres voz, `ELEVENLABS_API_KEY`.

3. Arranca:

   ```bash
   npm run dev
   ```

4. Abre `http://127.0.0.1:8770/`, pulsa el tercer botón y enciende **Reacciones con IA en la nube**.

El servidor lee primero el `.env` de este repositorio; si el prototipo vive dentro de otro proyecto, un `.env` dos carpetas más arriba rellena lo que falte. Las variables del entorno del proceso mandan sobre ambos.

```mermaid
flowchart LR
  P[".env de dos carpetas arriba<br/>(opcional)"] --> M["mezcla"]
  R[".env del repositorio"] --> M
  E["variables del proceso"] --> M
  M --> S["server/stick-server.mjs<br/>127.0.0.1:8770"]
```

| Variable | Para qué | Por defecto |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Reacciones. Sin ella el interruptor queda desactivado. | — |
| `ELEVENLABS_API_KEY` | Transcripción de voz. Sin ella no aparece el micrófono. | — |
| `CLAUDE_MODEL` | Modelo de Claude. | `claude-opus-5-5` |
| `STICK_DAILY_LIMIT` | Tope diario de mensajes, y el mismo para transcripciones. | `100` |
| `STICK_PORT` | Puerto. | `8770` |

El contador del día se guarda en `server/.usage.json`, que no se sube al repositorio.

## Ensayo sin claves

```bash
npm run ensayo
```

Abre `http://127.0.0.1:8791/`. Es la portada real servida con proveedores simulados ([`tests/reactive-demo-server.mjs`](../tests/reactive-demo-server.mjs)): responden en 1,2 segundos, la voz siempre «entiende» la misma frase y la palabra «falla» provoca un error. Sirve para revisar estados, símbolos, avisos y el tope sin gastar.

## Cloudflare Workers

La configuración está en [`wrangler.jsonc`](../wrangler.jsonc): un Worker llamado `stick`, los archivos estáticos de `dist-site/`, un Durable Object `Usage` para el cupo y las variables públicas `STICK_DAILY_LIMIT` y `CLAUDE_MODEL`.

```mermaid
flowchart TB
  B["npm run build<br/>tools/build_worker_site.mjs"] --> D["dist-site/<br/>22 archivos · ~440 KB"]
  D --> W["npx wrangler deploy"]
  W --> CF["Worker «stick»"]
  CF --> AS["Assets<br/>portada, sprites, agente"]
  CF --> API["/api/* primero en el Worker"]
  API --> DO[("Durable Object<br/>Usage «diario»")]
  API --> SEC[("Secretos<br/>ANTHROPIC_API_KEY<br/>ELEVENLABS_API_KEY")]
```

### Primera publicación

```bash
npx wrangler login
```

```bash
npm run deploy
```

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

```bash
npx wrangler secret put ELEVENLABS_API_KEY
```

Cada `secret put` pide el valor sin mostrarlo. No hace falta volver a publicar después: el Worker lee los secretos en la siguiente petición.

### Qué contiene `dist-site/`

[`tools/build_worker_site.mjs`](../tools/build_worker_site.mjs) copia solo lo que la portada necesita y comprueba que cada recurso enlazado existe:

- La portada, con el agente ya inyectado y sin enlaces al archivo de vecinos.
- Los sprites importados y las escenas.
- Un `local-mind.js` sustituto: en la web publicada no se intenta hablar con Ollama, y su apartado en «Su día» se oculta.

No incluye el servidor, las pruebas, la documentación, las fotos de referencia ni los archivos de vecinos.

### Comprobar que funciona

```bash
curl -s https://stick.olmedcr.workers.dev/api/status
```

Debe responder `"text":true` cuando está la clave de Anthropic y `"voice":true` cuando están las dos. `used` es el número de mensajes de hoy.

### Coste y exposición

- La demo es pública: cualquiera que la abra gasta del mismo cupo. El tope diario es la única protección; para restringirla a tu cuenta, añade Cloudflare Access delante del Worker.
- Los Workers y los Durable Objects tienen consumo incluido en el plan gratuito y en el de pago; el uso de Stick es muy pequeño. Lo que cuesta dinero son las llamadas a Anthropic y ElevenLabs.

## App Android

[`android/`](../android/) contiene una app Android que empaqueta la portada sin red (`connect-src 'none'`) y añade un widget de pantalla de inicio con la imagen actual de Stick.

```bash
node tools/bundle_android.cjs
```

Prepara los recursos. La compilación con Gradle, JDK 21 y Android SDK 36 se explica en [android/README.md](../android/README.md).

## Pruebas antes de publicar

```bash
npm test
```

Ejecuta las 238 pruebas sin red ni claves. La integración continua de GitHub ([`.github/workflows/pruebas.yml`](../.github/workflows/pruebas.yml)) las lanza en cada cambio con Node 22.
