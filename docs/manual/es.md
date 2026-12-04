# Manual de Mosaiq Studio

Mosaiq Studio reúne tus listas de distribución en un solo lugar: las personas de tu equipo, club, clase o clientela, agrupadas en listas con nombre. Desde aquí llegan a Outlook, Thunderbird y cualquier otra app de correo, y allí se mantienen al día por sí solas. Este manual recorre la ventana y después lo que más se hace.

## La ventana

- **La barra de la izquierda** cambia entre las tres páginas: **Listas**, **Todos los contactos** y **Apps de correo**. Abajo está la **Configuración**. El botón de arriba oculta los nombres de las páginas para ganar espacio.
- **Listas** muestra tus listas a la izquierda y la lista abierta a la derecha: su nombre, su descripción, el campo para añadir direcciones y la tabla con todas las personas.
- **Todos los contactos** muestra a cada persona una sola vez, esté en las listas que esté.
- **Apps de correo** conecta Outlook, Thunderbird y otras apps de correo.
- **La barra de abajo** cuenta tus listas y direcciones, muestra cuándo se actualizaron las apps de correo por última vez y tiene Deshacer y Rehacer.

## Listas

Crea una lista con `Ctrl+N` o con el **+** encima de tus listas y escribe su nombre. Debajo del nombre puedes anotar para qué sirve. El círculo de color junto al nombre elige el color de la lista, que también será el color de su categoría en Outlook.

Con el botón derecho sobre una lista (o **…** arriba a la derecha) puedes cambiarle el nombre, duplicarla, combinarla con otra, compararla con otra, ver su historial, comprobar sus direcciones o eliminarla. Antes de eliminar se pregunta, y `Ctrl+Z` recupera la lista.

El botón de las flechas encima de las listas las ordena: por orden de creación, por nombre, por tamaño o por el último cambio.

## Añadir direcciones

Haz clic en el campo encima de la tabla (`Ctrl+L`), escribe o pega y pulsa `Enter`. Vale cualquier forma:

- `anna@firma.de, ben@firma.de` y listas separadas por `;` o saltos de línea
- `Anna Schmidt <anna@firma.de>` y `"Müller, Ben" <ben@firma.de>`
- filas enteras copiadas de Excel, o las líneas de direcciones de un correo

Los nombres se conservan, las direcciones que ya están en la lista se omiten y las que no pueden ser correctas se marcan en rojo. Una persona en varias listas es un solo contacto: corrige su nombre o dirección una vez y cambia en todas partes.

## Importar

**Importar…** debajo de las listas (`Ctrl+I`), o un archivo soltado en la ventana, lee Excel (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF y archivos de texto. El diálogo de importación adivina qué columna tiene la dirección, el nombre, la empresa, etc.; puedes cambiar cualquier elección antes de importar. Las direcciones van a una lista nueva, a una existente o a una lista por cada valor de una columna, por ejemplo una lista por departamento.

Desde el mismo menú puedes traer los grupos de contactos que ya tienes en **Outlook** o las listas de correo de **Thunderbird**: marca los grupos que quieras y cada uno se convierte en una lista.

## Las personas y sus datos

Haz clic en el lápiz al final de una fila (o botón derecho › **Detalles…**) para ver y cambiar el nombre, la dirección, la empresa, el departamento, el teléfono y las notas de una persona. Con doble clic en un nombre o una dirección los cambias directamente en la tabla.

Cuando las personas tienen empresa o departamento, la tabla muestra una columna **Empresa**. **Filtrar** encima de la tabla la reduce a una empresa o departamento, y la búsqueda encuentra nombres, direcciones y cualquier dato.

## Listas inteligentes

Una lista inteligente se llena sola. Crea una con el botón ✦ encima de tus listas y elige:

- las listas de las que vienen sus personas, y si deben estar en **cualquiera** o en **todas** (sin elegir ninguna, son todos),
- listas cuyas personas se quedan fuera,
- condiciones como *Empresa es Nordwind* o *Dominio es gmx.de*.

Mientras eliges ves cuántas personas coinciden. A partir de entonces la lista inteligente sigue cada cambio por sí sola y va a tus apps de correo como cualquier otra lista. **Convertir en lista normal** en su menú conserva las personas que tiene ahora.

## Escribir a una lista

**Escribir correo** abre un correo nuevo en tu app de correo con todos los de la lista, en **CCO** para que no se vean entre sí (o en **Para**; se elige en **Configuración › Escribir correos**). `Ctrl+Enter` hace lo mismo. La flecha junto al botón ofrece ambas opciones, y **Copiar todas las direcciones** (`Ctrl+Shift+C`) las deja en el portapapeles para pegarlas donde quieras. Selecciona filas antes para escribir solo a ellas.

## Bajas

Cuando alguien pida que lo quites de tus listas, haz clic derecho sobre esa persona y elige **Dar de baja de todas las listas**. Sale de todas las listas y se deja fuera cada vez que se vuelva a escribir, pegar o importar. **Todos los contactos › Bajas** muestra a todos, admite dominios enteros como `@example.com` y permite volver a admitir a alguien.

## Deshacer, historial y copias de seguridad

Cada cambio se puede deshacer con `Ctrl+Z` y rehacer con `Ctrl+Y`, también con las flechas de abajo a la derecha.

Cada lista guarda un **historial**: quién entró, quién salió, cuándo y por qué acción. **Volver a antes** devuelve la lista a como estaba antes de un cambio, incluso con personas que ya han salido de todas las listas.

Tus listas se guardan con cada cambio. La versión anterior y una copia diaria durante dos semanas se conservan como copias de seguridad en la carpeta indicada en **Configuración › Listas y direcciones**.

## Comprobar direcciones

**Comprobar** encima de la tabla revisa las direcciones de la lista (en **Todos los contactos**, todas):

- direcciones que no pueden ser correctas,
- dominios que parecen mal escritos, como `gmial.com`, con la corrección a un clic,
- si eliges **Consultar**, dominios que no existen o no reciben correo. Solo se preguntan los nombres de dominio, a través del servidor de nombres de tu red.

## Outlook

Activa **Outlook** en **Apps de correo**. Cada lista se convierte en un grupo de contactos y cada persona en un contacto, en una carpeta de contactos llamada *Mosaiq Studio*. Pocos segundos después de cada cambio, Outlook se actualiza. Escribe el nombre de una lista en **Para** y Outlook pone a todos.

- **Cuenta** elige el buzón o el archivo de datos donde van las listas. El nuevo Outlook sugiere una lista solo cuando escribes desde la cuenta en la que está: con **Todas las cuentas**, las listas van a cada cuenta configurada y están ahí escribas desde la que escribas.
- **Dónde poner las listas** elige entre su propia carpeta, grupos en Contactos con las personas en *Mosaiq Studio*, o todo en Contactos. Para el nuevo Outlook, Outlook en la web y Teams, elige una de las dos últimas: solo usan las listas de contactos de la carpeta Contactos principal.
- **Categorías con los colores de las listas** da a cada grupo y a sus personas una categoría con el nombre de la lista.

Esto funciona con el Outlook clásico. Con un buzón de Exchange o Microsoft 365, el nuevo Outlook y Outlook en la web muestran los mismos grupos. Puede que Outlook pregunte una vez si Mosaiq Studio puede acceder: elige *Permitir*.

## Thunderbird

Activa **Thunderbird** y marca los perfiles que quieras usar. Mosaiq Studio añade una libreta de direcciones llamada *Mosaiq Studio* con una lista de correo por cada lista. En Thunderbird es de solo lectura, así que tus listas solo se editan aquí. Thunderbird la lee al iniciarse: los cambios hechos mientras está abierto aparecen tras su próximo inicio.

## Libreta en directo

La **libreta de direcciones en directo** (CardDAV) comparte tus listas con las apps de correo de este PC que admiten CardDAV, como Thunderbird, eM Client, Evolution, u Outlook con el complemento CalDav Synchronizer. Actívala y añádela una vez en la app de correo con la dirección, el usuario y la contraseña que muestra la tarjeta. A partir de ahí la app sigue cada cambio por sí sola.

La libreta solo es accesible desde este PC, necesita la contraseña y es de solo lectura. Thunderbird muestra las personas pero no los grupos: activa **También una libreta por lista** para ver cada lista como libreta propia.

## Cualquier otra app de correo

**Exportar…** escribe tus listas para cualquier otra app:

| Formato | Para |
| --- | --- |
| Excel | Una hoja por lista |
| CSV | Cualquier hoja de cálculo o base de datos |
| CSV de Google Contacts | Gmail: cada lista se convierte en una etiqueta |
| CSV de Outlook | El nuevo Outlook y Outlook.com: cada lista se convierte en una categoría |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird y otras, con grupos |
| LDIF | Thunderbird en otro PC, Evolution |

La página **Apps de correo** explica para cada app dónde importar el archivo.

## Configuración

**Configuración** (`Ctrl+,`) tiene una búsqueda arriba a la izquierda y estas secciones:

- **Apariencia**: tema, color de acento, idioma, tamaño del contenido de la ventana, nombres de las páginas y menos movimiento.
- **Listas y direcciones**: el orden de las listas, abrir la última lista, preguntar antes de eliminar, señalar errores de escritura y dónde se guardan tus listas.
- **Escribir correos**: CCO o Para, el separador de las direcciones copiadas y un asunto para los correos nuevos.
- **Apps de correo**: cuánto esperar antes de sincronizar y si se avisan las sincronizaciones fallidas.
- **Importar y exportar**: la fecha en los nombres de los archivos exportados.
- **Actualizaciones y ayuda**: nuevas versiones, este manual, los atajos de teclado y restablecer la configuración.

## Atajos de teclado

| Tecla | Qué hace |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Ir a Listas, Todos los contactos o Apps de correo |
| `Ctrl+N` | Nueva lista |
| `Ctrl+I` | Importar de un archivo |
| `Ctrl+L` | Añadir direcciones a la lista abierta |
| `Ctrl+F` | Buscar en la lista |
| `Ctrl+Shift+F` | Buscar una lista |
| `Ctrl+Enter` | Escribir un correo a la lista |
| `Ctrl+Shift+C` | Copiar todas las direcciones |
| `F2` | Cambiar el nombre de la lista |
| `Del` | Quitar las direcciones seleccionadas |
| `Ctrl+Z` / `Ctrl+Y` | Deshacer / rehacer |
| `Ctrl+,` | Configuración |
| `F1` | Este manual |

## Tus datos

Todo se queda en este PC, en la carpeta indicada en **Configuración › Listas y direcciones**. No se sube nada. Mosaiq Studio solo se conecta a internet para buscar actualizaciones y, cuando tú lo pides, para consultar los dominios de las direcciones. Las actualizaciones vienen de las versiones del proyecto en GitHub y están firmadas, así que solo se instalan las auténticas.
