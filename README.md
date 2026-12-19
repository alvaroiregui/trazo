# Trazo

Editor de moléculas orgánicas para Física y Química. Dibuja una estructura y compara sus fórmulas esquelética, semidesarrollada y abreviada. Funciona en el navegador sin instalar nada ni crear una cuenta.

[**Abrir Trazo**](https://alvaroiregui.github.io/trazo/)

<a href="https://alvaroiregui.github.io/trazo/"><img src="https://alvaroiregui.github.io/img/trazo.jpg" width="720" alt="Ejemplo inicial en Trazo, con la paleta de anillos y grupos funcionales."></a>

## Primer dibujo · ¿Dónde está el doble enlace de la propanona?

1. Pulsa **Nueva** y elige **Cetona** en **Grupos funcionales**.
2. Pulsa sobre el lienzo para colocar la molécula. Elige **Lineal** y **Abreviada** para ver CH₃–CO–CH₃.
3. Cambia a **Semidesarrollada** para ver el doble enlace con el oxígeno o a **Esquelética** para ver el esqueleto carbonado.
4. Pulsa **Generar nombre** para comprobar que se trata de la propanona.

También puedes dibujar enlaces simples, dobles y triples, añadir anillos y grupos funcionales y alternar entre cadenas lineales y en zigzag. El generador de nombres utiliza los enlaces del dibujo, por lo que funciona igual en las tres vistas.

## Generar una ficha

Pulsa **Generar ficha** junto a la ayuda en el ordenador o en la parte superior del lienzo en móvil. Elige 5, 10 o 20 moléculas. Puedes combinar tipos de cadena, longitudes y funciones. Con **Todas** se quita la restricción de ese apartado.

| Tipo | Cortas | Medias | Largas |
| --- | --- | --- | --- |
| Lineales sin ramificaciones | 1–6 C | 7–9 C | 10–12 C |
| Ciclos no aromáticos | 3–6 C | 7–9 C | 10–12 C |
| Aromáticas | 6–8 C | 9–10 C | 11–12 C |

Se cuenta el total de carbonos del compuesto, incluidos los del anillo y los sustituyentes. **Simples** incluye hidrocarburos sin insaturaciones adicionales al anillo aromático. **Dobles** y **Triples** se refieren a C=C no aromáticos y C≡C. Los fenoles se eligen por separado de los alcoholes.

La ficha reparte los ejercicios entre las opciones elegidas. Cada molécula practica una familia y puede incluir varias veces la misma función. Si faltan ejemplos distintos, puedes ampliar los filtros o generar solo los disponibles.

- Elige **Nombrar**, **Dibujar** o **Nombrar y dibujar**. Cambia la representación sin cambiar los compuestos.
- Pulsa el **lápiz** del ejercicio para editar su molécula en el lienzo. **Guardar** actualiza únicamente ese ejercicio y su solución. **Cancelar** descarta los retoques. El dibujo que tenías abierto y su historial se mantienen aparte. Si Trazo no puede nombrar el resultado o coincide con otro ejercicio, te avisa antes de volver a la ficha.
- Pulsa el icono de renovación junto a un ejercicio para sustituirlo, u **Otras moléculas** para renovar el conjunto.
- Usa **Imprimir / PDF** para la hoja del alumnado. Activa **Soluciones** y vuelve a imprimir para obtener el mismo orden con las respuestas en azul. El formato es A4, con hasta diez ejercicios por página.
- Cierra la vista para seguir con tu dibujo. **Ver última ficha** recupera los ejercicios mientras la página siga abierta. **Llevar al lienzo** los coloca en el editor, en la representación que tenías activa. **Deshacer** recupera el dibujo anterior.

## Nomenclatura de ESO y Bachillerato

Trazo reconoce cadenas ramificadas, dobles y triples enlaces, ciclos, derivados del benceno y combinaciones de varios grupos funcionales. También admite algunos heterociclos sencillos, anillos independientes, amidas con sustituyentes en el nitrógeno, diésteres con radicales iguales y ácidos con varios grupos carboxilo.

En algunos casos verás un segundo nombre habitual en clase, como **p-dimetilbenceno** para **1,4-dimetilbenceno**. En algunos ejercicios se priorizan las insaturaciones sobre la longitud. Cuando Trazo ofrece esta alternativa escolar, la indica por separado.

El generador es una ayuda didáctica. No asigna estereoquímica y tiene límites de 80 átomos dibujados, 20 carbonos en la cadena principal y 12 átomos por anillo. Quedan fuera los ciclos fusionados o con puentes, los compuestos de azufre y algunas combinaciones de grupos. Para nombrar una molécula cuando hay varias, haz doble clic en ella y pulsa **Nombre**.

## Cómo se comprueba la nomenclatura

El generador y el verificador funcionan en el navegador. En los hidrocarburos de cadena abierta, `verificar.js` lee el nombre sistemático propuesto por `nombres.js`, reconstruye los carbonos y el orden de cada enlace y compara el resultado con el dibujo. Después recorre las rutas posibles de la molécula original y comprueba la elección de la cadena y su numeración. Si falla alguna comprobación, Trazo no muestra el nombre.

Por ejemplo, en [esta molécula de nueve carbonos](https://pubchem.ncbi.nlm.nih.gov/compound/53683358) se pueden elegir cadenas de seis y ocho carbonos que incluyen dos dobles enlaces. El nombre **4-(metilideno)octa-1,7-dieno** utiliza la de ocho. El noveno carbono está unido al cuarto por un doble enlace. El nombre con una cadena de seis puede reconstruir el dibujo original y aun así incumplir el criterio de selección.

En una cadena hidrocarbonada abierta se compara primero la longitud. En caso de empate se considera el número de enlaces múltiples y después el de dobles. Para numerar se comparan los localizadores de todos los enlaces múltiples en conjunto y, si coinciden, los de los dobles. Los sustituyentes sirven para resolver empates posteriores. Cuando hay grupos funcionales, antes de comparar longitudes hay que elegir el grupo principal y maximizar el número de grupos expresados como sufijo.

Referencias para revisar los resultados en castellano

- [Guía breve de la IUPAC en español](https://iupac.org/wp-content/uploads/2021/12/Guia-breu_CAT_7es_2_20211215.pdf).
- Libro Azul de la IUPAC, [P-14.4, numeración](https://iupac.qmul.ac.uk/BlueBook/P1.html), [P-29, sustituyentes](https://iupac.qmul.ac.uk/BlueBook/P2.html), [P-31 y P-32, enlaces múltiples](https://iupac.qmul.ac.uk/BlueBook/P3.html) y [P-44 a P-46, estructura principal, desempates y ramificaciones](https://iupac.qmul.ac.uk/BlueBook/P4.html).
- Estructuras de contraste en PubChem, [CID 74087](https://pubchem.ncbi.nlm.nih.gov/compound/74087), [CID 140064](https://pubchem.ncbi.nlm.nih.gov/compound/140064), [CID 14502](https://pubchem.ncbi.nlm.nih.gov/compound/14502) y [CID 13856](https://pubchem.ncbi.nlm.nih.gov/compound/13856).

### Repetir las pruebas

Ejecuta `node --test tests/*.cjs` desde la carpeta del proyecto con Node.js 20 o posterior. No hay que instalar dependencias.

- `tests/nombres.cjs` compara 401 estructuras con nombres esperados en dos órdenes de dibujo. Incluye ejemplos del Libro Azul y de PubChem, ocho nombres erróneos que el verificador debe rechazar y once estructuras fuera de alcance.
- `tests/hidrocarburos.cjs` genera 13.849 estructuras de cadena abierta con uno a diez carbonos, enlaces de orden 1 a 3 y valencias compatibles. Comprueba la reconstrucción, la numeración, la independencia del orden de dibujo y que dos estructuras distintas no reciban el mismo nombre. Es una enumeración de conectividades, sin valorar la estabilidad química.
- `tests/ficha.cjs` recorre las 3.114 estructuras del generador de fichas, comprueba los filtros, descarta nombres y conectividades duplicados, y comprueba los enlaces y etiquetas de las tres vistas. El generador utiliza los nombres de Trazo, sujetos a los límites descritos arriba.
- `tests/editor.cjs` y `tests/selection.cjs` comprueban las vistas, la selección, la copia y el historial.

Estas pruebas detectan regresiones y no garantizan la conformidad con todas las reglas IUPAC. La reconstrucción automática se limita al nombre sistemático de hidrocarburos acíclicos. Los ciclos, los compuestos con heteroátomos y los nombres alternativos se prueban mediante ejemplos. Al corregir un fallo, añade la estructura y el nombre contrastado con una fuente a `tests/nombres.cjs` antes de cambiar el generador. Comprueba que el caso falla antes del cambio y que después pasa la batería completa.

## Hacer una variante de una molécula

1. Activa el puntero (**V**) y arrastra el ratón desde un hueco para dibujar un recuadro. También puedes hacer doble clic en un átomo o enlace para seleccionar toda su molécula.
2. Pulsa **Duplicar** (Ctrl/⌘ D). Arrastra la copia para colocarla y elige una herramienta para editarla. **Esc** quita la selección.
3. Selecciona una molécula completa y pulsa **Nombre** para identificarla. **Borrar** (Supr) elimina solo lo seleccionado. Puedes deshacer cada cambio.

Para seleccionar todo el dibujo, usa Ctrl/⌘ A. Para desplazar el lienzo, arrastra con Mayús o con el botón central del ratón. En pantallas táctiles, arrastra el fondo con un dedo.

## Guardar y compartir

- Para pegar solo la selección, pulsa **Copiar imagen** en el menú del recuadro o usa Ctrl/⌘ C. El PNG siempre tendrá fondo transparente.
- Para insertar un dibujo en apuntes o exámenes, usa **Exportar** y elige PNG o SVG.
- Para seguir editándolo en otro navegador o dispositivo, selecciona **Guardar dibujo editable** y abre después el archivo `.trazo` desde **Exportar**, con la opción **Abrir dibujo**.
- El último dibujo se guarda en el navegador. Los dibujos no se envían a ningún servidor.

## Uso local

Descarga el repositorio, descomprime el ZIP y abre `index.html`. La aplicación usa HTML, CSS y JavaScript sin dependencias externas.

---

[Más proyectos de Álvaro Iregui](https://alvaroiregui.github.io/)
