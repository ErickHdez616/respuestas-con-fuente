# Respuestas con fuente

**[Mesa en español](https://erickhdez616.github.io/respuestas-con-fuente/) · [Support desk in English](https://erickhdez616.github.io/respuestas-con-fuente/?lang=en) · [See a difficult case](https://erickhdez616.github.io/respuestas-con-fuente/?lang=en&case=T18)**

Construí una mesa de soporte bilingüe a partir de una discrepancia de versiones. Para descargar un historial, el primer manual deja exportar 500 filas por archivo. El segundo eleva el límite a 2,000. Un artículo acertado con la versión equivocada da una respuesta inútil.

![Consulta sobre el historial con fuente, versión y borrador](preview.jpg)

## Cómo cambia la respuesta

1. Abre C01. La persona lleva tiempo intentando descargar un historial. El caso indica v2. Comprueba la ruta en el manual y la diferencia entre pedidos y filas.
2. Pulsa **Alterar la cita**. El plazo de 31 días cambia a 999. El borrador queda bloqueado aunque el identificador del artículo siga siendo válido.
3. Recupera la cita y cambia a v1. El límite es 500. La lectura de IA ya no corresponde a esta entrada y el panel pasa a reglas locales.
4. En el filtro «Lote 2» abre T18. La persona necesita descargar pedidos y detener el resumen diario. Borra «Also,» sin quitar la primera pregunta y busca en el manual. Aunque el sistema reconoce el resumen, sigue sin poder explicar cómo descargar el archivo. T20 ilustra un cambio irreversible.
5. En T12 observa qué pasa con «etiqetas». Corrige esa palabra a «etiquetas» y pulsa **Buscar en el manual**. El panel ya muestra `labels-v1` en la posición 1. Antes de corregir el texto, la regla de vocabulario no dejaba ver la fuente.

La mesa conserva la marca de revisión hasta cambiar de consulta. No envía mensajes. Usa texto sin datos personales.

## Qué medí

Escribí dos versiones de ocho temas, cada uno en español e inglés. Usé asistencia de IA para programar y preparar los mensajes. La colección de desarrollo tiene 48 consultas. Otra ejecución sin acceso a mis mensajes produjo 24 adicionales y su clave a partir de los artículos. Un agente separado recibió preguntas y fuentes sin las claves. Eligió una fuente o se abstuvo y el texto se copió de la entrada elegida. Así puedo repetir el análisis sin cuotas de API.

| Segundo lote de 24 | Artículo correcto | Artículo incorrecto o innecesario | Caso resoluble omitido | Abstención correcta |
|---|---:|---:|---:|---:|
| Primer resultado de texto filtrado por versión | 13 | 9 | 0 | 2 |
| Reglas antes de correcciones | 10 | 2 | 4 | 8 |
| Selección guardada de IA | 14 | 0 | 0 | 10 |
| Coincidencia de reglas e IA | 10 | 0 | 4 | 10 |

De las 14 preguntas resolubles, el artículo esperado apareció 13 veces en primer lugar y 14 entre los tres primeros. **La recuperación de fuentes y la decisión de contestar se miden por separado.** La IA guardada acertó todos los identificadores en este lote pequeño. Exigir coincidencia sacrificó cuatro respuestas y no mejoró ese resultado. No extrapolo la muestra a usuarios reales ni a otro modelo.

Corregí el tratamiento de T18 y T20 después de medir. Conservo [el motor inicial](docs/engine.js) separado de [las reglas revisadas](docs/desk.js). Entre los 72 casos, la versión de revisión habilitó 33 borradores con cita. Comprobé que las 2,899 eliminaciones de un carácter y las 495 sustituciones por otro artículo bloquearon el borrador. Eso solo demuestra que la comparación literal detecta esos cambios.

## ¿Qué ocurre si cambia una palabra?

Combiné 36 consultas con una pregunta final en **146 pares** del mismo idioma y edición. En 130 hacían falta dos artículos. Si omitía «Además» o «Also», la primera corrección aún mostraba 14 borradores parciales. Al exigir que cada pregunta se vincule a la misma guía, retuve los 130 para revisión humana. De los 16 pares que requerían una sola guía, recuperé 12 con o sin conector. Antes recuperaba 13 sin conector y ninguno con él. La revisión extra de un caso resoluble es un costo de la decisión.

Este análisis reutiliza entradas conocidas. El [método](EVALUATION.md) incluye límites y contraejemplos. El comando `node coverage.js --rows` muestra cada combinación.

## Ejecutar en local

Requiere Node.js 22 o superior para las verificaciones. No usa paquetes externos ni credenciales. Desde la carpeta del proyecto ejecuta los comandos siguientes.

```sh
node --test test/*.test.js
node cli.js score
node cli.js case T20
node stress.js
node coverage.js
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Visita `http://127.0.0.1:8080/`. Para el taller en inglés usa `?lang=en&case=T18`. La CLI muestra el motor inicial para poder reproducir los desacuerdos. La web aplica además las correcciones posteriores. El archivo [catálogo de consultas](docs/examples.js) reúne el catálogo y las selecciones de IA. La [clave](test/keys.js) se conserva fuera del sitio.

## Criterios y límites

- BM25 puntúa las palabras de la pregunta en el título y texto del idioma y versión elegidos. El panel muestra la posición de la fuente. Las reglas seleccionan un único tema a partir del vocabulario y pueden encontrar paráfrasis que la búsqueda literal omitió.
- Un borrador del lote original requiere que coincidan el caso, la edición, el artículo propuesto y el texto completo. La introducción sigue una plantilla por tono. Un texto nuevo solo activa reglas del navegador. El motor no llama a un modelo en vivo.
- Una coincidencia exacta puede estar fuera de contexto. Las reglas de idioma, tono y privacidad pueden fallar. La nota sobre filas es una advertencia operativa, no una garantía de capacidad por pedido.
- El segundo conjunto se preparó por separado y comparte la familia de herramientas de IA con la implementación. La clave se refiere a la utilidad del artículo como base, no garantiza que una respuesta redactada resuelva todos los detalles. No medí satisfacción, tiempo ahorrado ni desempeño con clientes.

**[Guía para el turno y la revisión de calidad](PLAYBOOK.md)** · **[Diseño de evaluación y fallos reproducibles](EVALUATION.md)**

## English

I built an offline, bilingual support review desk with two product versions. Try a stale source, an edited quote or a two-part request. I kept the model’s article choices, a separately written second batch and the original failures so other people can rerun the comparison. The pages use local logic when you edit a ticket. The first fix missed 14 of 130 requests needing two articles when a connector was omitted. The next rule flagged all 130 on the same inputs and held 4 of 16 same-article pairs for a person. Try `node coverage.js`. No message is sent. See the [shift playbook](PLAYBOOK.md) for a public reply, a private handoff and a short quality review.
