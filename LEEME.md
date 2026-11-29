# NamuKimeraVT web — rediseño bilingüe (ES / EN)

## Cómo instalarlo
1. Descomprime este ZIP **encima** de la carpeta de tu proyecto (reemplaza archivos con el mismo nombre). Tus imágenes y videos no se tocan.
2. **Borra** los archivos que ya no se usan: `nav.html`, `navC.html`, `navP.html`, `footer.html`, `Footer&Navloader.js`.
3. Sube todo a tu hosting como siempre.

## ⚠️ Urgente: seguridad del formulario
El `BACKEND/app.py` original tenía la **contraseña de aplicación de Gmail escrita dentro del código**, y `Contacto.html` cargaba ese archivo con `<script src="BACKEND/app.py">`: en un hosting estático eso lo publica para cualquier visitante.
- **Revoca esa contraseña de aplicación ahora** (cuenta de Google → Seguridad → Contraseñas de aplicaciones) y crea una nueva.
- El nuevo `app.py` lee las credenciales de variables de entorno (ver `BACKEND/.env.example`). Nunca las escribas en el código ni subas un `.env`.
- Revisa que ningún `.py` esté accesible por URL en tu hosting.
- El formulario envía a `/enviar-formulario` (misma web). Si tu servidor Flask está en otra dirección, cambia `contact.endpoint` en `SiteData.js` y define `CONTACT_ALLOWED_ORIGIN`. Antes apuntaba a `127.0.0.1`, que nunca funcionaba para un visitante.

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
