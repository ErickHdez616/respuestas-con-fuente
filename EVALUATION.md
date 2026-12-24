# Evaluación reproducible

## Protocolo

1. Preparé los 16 registros de referencia en dos idiomas y la clave inicial para C01–C48. La intención de cada lote es poder discutir cuándo vale la pena proponer una respuesta.
2. Solicité a otra sesión de IA 24 preguntas a partir de las fuentes y una clave separada, con consultas naturales, errores y peticiones sin respaldo. Reservé los ejemplos y las etiquetas del segundo lote hasta fijar el código de medición y del motor.
3. En una sesión distinta, sin las claves, pedí escoger un artículo por consulta, según la edición indicada, o abstenerse. La prueba fue de selección de fuente. Los extractos se copiaron programáticamente según la selección. La misma sesión clasificó ambos lotes en dos pasos.
4. Medí el primer resultado léxico sin restricción de versión y con ella, la lógica del escritorio, la selección guardada y el acuerdo. El script `node cli.js score` genera la matriz completa, identificadores discrepantes y métricas por conjunto. Un error de artículo se cuenta una vez en «incorrecto» aunque también reduzca la recuperación.
5. Separé en un módulo nuevo el trabajo posterior a la medición para no convertir correcciones conocidas en una prueba independiente.

## Por qué mirar los fallos

- **C05.** Un filtro de alcance interpreta «marca» como una marca comercial cuando se usó como verbo. La IA identifica una guía de zona horaria y el filtro la retiene.
- **T08.** El cliente habla de un enlace para un compañero sin usar la palabra «invitación». El vocabulario local necesita ayuda.
- **T11.** «Delete» se refiere al encabezado de un CSV. Se detiene la respuesta por posible borrado de datos.
- **T12.** La errata «etiqetas» rompe la intención aunque la guía correcta esté en los resultados.
- **T22.** Una negación en español activa un filtro general, incluso si la pregunta es válida.
- **T18 y T20.** En el motor inicial pasaron un mensaje con dos temas y una petición de borrado. La selección de IA se abstuvo. Añadí barreras específicas para ambos patrones y una prueba que protege una consulta de un solo tema con «también».

## Cómo leer el resultado

La cobertura sobre preguntas resolubles es aciertos divididos entre casos con artículo de referencia. Para la precisión uso aciertos entre artículos propuestos. Una abstención puede ser correcta aunque la aplicación ofrezca una aclaración en lugar de una derivación. La clave no mide la exactitud de ese motivo. El conjunto C produjo 23 borradores correctos de 24 casos resolubles con el criterio de acuerdo y 24 abstenciones correctas. El conjunto T produjo 10 de 14 y 10 abstenciones correctas.

El índice léxico ordena términos con BM25, k1 de 1.2 y b de 0.75. Las reglas de tema son una vía separada. No se entrenó un modelo ni se calculó una probabilidad de certeza. El intento de modificar una cita se prueba carácter por carácter sobre los borradores revisados. Los 15 artículos alternativos para cada caso ejercitan el control de identidad de fuente.

## Siguiente prueba que exigiría

Antes de llevarlo a un entorno real, reuniría una muestra autorizada y desidentificada, etiquetada por dos personas del equipo, con una guía que resuelva discrepancias. Mantendría un lote de prueba por fecha y versión, separado desde el principio. Revisaría omisiones por idioma, mensajes privados indebidamente sugeridos en público y errores de edición. Una respuesta con evidencia incorrecta se detendría aun si el promedio general fuera alto.
