# Llevar Stick a una pantalla pequeña

**Ruta propuesta; todavía no implementada ni probada en una placa.** La versión actual funciona en un navegador: su motor y su dibujo Canvas están escritos en JavaScript. Ese código no se ejecuta directamente en un ESP32.

## Pantalla y retícula

La escena tiene **48 × 48 píxeles lógicos: 2.304 celdas**. Con dos colores, un fotograma empaquetado a 1 bit por píxel ocupa **2.304 bits = 288 bytes**, sin cabeceras. A ocho fotogramas por segundo serían 2.304 bytes/s de imagen; es un cálculo, no una medición del enlace.

Una pantalla física de **240 × 240** permite ampliar cada celda a **5 × 5 píxeles**, sin interpolar ni deformar el personaje. La cuadrícula de inspección de la web es una ayuda visual; su inclusión en el dispositivo queda por decidir.

## Dos opciones

| Opción | Datos del fabricante | Valor para este proyecto |
| --- | --- | --- |
| **Recomendada: Waveshare ESP32-S3-LCD-1.54** | LCD de 1,54″ y 240×240, ST7789 por SPI, USB-C, Wi-Fi, 8 MB PSRAM y 16 MB flash. La variante Touch añade entrada táctil. | Integra pantalla y controlador en un conjunto pequeño; requiere firmware propio. [Documentación oficial](https://docs.waveshare.com/ESP32-S3-Touch-LCD-1.54). |
| **Raspberry Pi Zero 2 W + LCD HAT 1,3″** | Pi: 512 MB RAM, Wi-Fi y placa de 65×30 mm. LCD: 240×240 por SPI, área visible de 23,4×23,4 mm y placa de 65×30,2 mm. | Linux facilita reutilizar parte del JavaScript, pero hay que adaptar el dibujo a SPI y el conjunto ocupa más que la pantalla. [Pi oficial](https://www.raspberrypi.com/products/raspberry-pi-zero-2-w/), [manual del LCD](https://files.waveshare.com/upload/6/6b/1.3inch_lcd_hat_user_manual_en.pdf). |

## Pasos pendientes

1. **Prototipo conectado por USB:** mantener motor y LLM en el ordenador; implementar exportación de fotogramas, protocolo y firmware receptor para mostrar la escena física.
2. **Rutina autónoma:** guardar sprites y tiempos, implementar el reproductor y portar necesidades y decisiones al dispositivo. Verificar consumo, persistencia y comportamiento de los botones en placa.
3. **Hora y LLM:** decidir cómo conservar la hora sin Wi-Fi —por ejemplo, estudiar un RTC— y probar reinicios y desconexiones. El LLM seguiría siendo opcional y externo; la rutina local debe funcionar sin él. No se ha demostrado la ejecución del modelo actual en ninguna de estas placas.

El siguiente dato de diseño es el tamaño físico deseado del área visible, antes de fijar carcasa y alimentación.
