# NamuKimeraVT web — rediseño bilingüe (ES / EN)

## Cómo instalarlo
1. Descomprime este ZIP **encima** de la carpeta de tu proyecto (reemplaza archivos con el mismo nombre). Tus imágenes y videos no se tocan.
2. **Borra** los archivos que ya no se usan: `nav.html`, `navC.html`, `navP.html`, `footer.html`, `Footer&Navloader.js`.
3. Sube todo a tu hosting como siempre.

## ⚠️ Urgente: seguridad del formulario
El `BACKEND/app.py` original tenía la **contraseña de aplicación de Gmail escrita dentro del código**, y `Contacto.html` cargaba ese archivo con `<script src="BACKEND/app.py">`: en un hosting estático eso lo publica para cualquier visitante.
- **Revoca esa contraseña de aplicación ahora** (cuenta de Google → Seguridad → Contraseñas de aplicaciones).
- Nunca escribas claves en el código, el HTML ni en un ZIP.

## Cómo hacer que el formulario funcione
Una web de solo HTML no puede enviar correos: necesita "algo" que reciba el mensaje y lo reenvíe. Dos caminos:

**Opción A (la más simple, sin servidor ni contraseñas): un servicio de formularios** como Formspree.
1. Crea una cuenta y un formulario nuevo con tu correo; te dará una URL (algo como `https://formspree.io/f/xxxxxxxx`).
2. Abre `SiteData.js`, busca `contact` y reemplaza el valor de `endpoint` por esa URL.
3. Sube el sitio y prueba enviando un mensaje. Te llega a tu correo.

**Opción B (tu propio backend):** usa `BACKEND/app.py` (Flask). Requiere un hosting que ejecute Python y las variables de entorno `CONTACT_EMAIL`, `CONTACT_APP_PASSWORD` (una contraseña de aplicación NUEVA) y `CONTACT_ALLOWED_ORIGIN` (ver `BACKEND/.env.example`). Luego pon la URL pública de ese servicio en `endpoint`.

## Cómo funciona el cambio de idioma
- El texto en español está en el HTML. El inglés está en `i18n/en.js` (clave → texto). Cada elemento traducible tiene `data-i18n="clave"`.
- El idioma se elige por: `?lang=en` en la URL → elección guardada → idioma del navegador → español.
- Para **cambiar un texto**: edita el español en el HTML y el inglés en `i18n/en.js` (misma clave).
- Para **verificar** que no falte nada: `python tools/check_i18n.py` desde la carpeta raíz.
- El menú, el pie, los servicios y los enlaces de redes salen de `SiteData.js` + `SiteLayout.js`: un solo lugar para editar. Los textos de esas partes están en `i18n/es.js` y `i18n/en.js`.
- Para **agregar un servicio**: añádelo en `services` de `SiteData.js`, crea sus páginas `Comisiones-X.html` / `Portfolio-X.html` y las claves `service.x` en `es.js`/`en.js`.

## Qué cambió
- Diseño nuevo (paleta del logo/avatar), tipografías Sora + Figtree (vía Google Fonts), una sola barra de navegación con menús, responsive y accesible por teclado.
- Menos engorroso: inicio con servicios y pasos para pedir; 45 botones de redes agrupados; precios en tarjetas; FAQ desplegable; sin mayúsculas gritadas; enlaces internos abren en la misma pestaña.
- Galerías: las imágenes ya no se recortan (`contain`). Miniaturas de servicios en `img/THUMBS/`.
- `CarouselLightbox.js` ahora respeta el idioma. `Animations.js` se conserva (se usa en el avatar del inicio).

## Decisiones de contenido que debes revisar
- Texto nuevo: frase del inicio, "Próximamente habrá trabajos…", "¿Prefieres chatear?…", títulos de secciones. Edítalos libremente.
- Corregí tildes y errores de tipeo del original (T.O.S, FAQ, Experiencias, "Soucetree", "Illustator"…) y puse "Personajes originales" en español.
- Ocultas por estar vacías: secciones de Mangas/Manhwas/Novelas, Donadores/Miembros en Sponsors y galerías de servicios sin trabajos (muestran "Próximamente").
- Los videos MP4 no se incluyeron en las pruebas visuales; el resto del comportamiento está probado.
