<div align="center">

# ✦ Universo de Ti ✦

### *"Así sería mi universo sin ti… pero contigo, mi universo vuelve a nacer."*

Un sistema solar en 3D para explorar, una Tierra que estalla y un Big Bang que escribe
**su nombre** y dibuja **su foto** con miles de estrellas. 💫

<br />

[![Ver en vivo](https://img.shields.io/badge/✦_Ver_en_vivo-ff6fb5?style=for-the-badge)](https://yilder-rodriguez.github.io/Universo_de_Ti/)
[![Crear el tuyo](https://img.shields.io/badge/♥_Crear_el_tuyo-8f7bff?style=for-the-badge)](https://yilder-rodriguez.github.io/Universo_de_Ti/crear.html)
[![Privacidad](https://img.shields.io/badge/🔒_0_datos_guardados-2ea043?style=for-the-badge)](#-privacidad-cero-bases-de-datos)

![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)
![GLSL](https://img.shields.io/badge/GLSL-5586A4?style=flat-square&logo=opengl&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)

<br />

<img src="docs/capturas/galaxia.jpg" alt="Galaxia con el nombre escrito en estrellas" width="90%" />

</div>

---

## 🎬 La historia

| | Escena | Qué pasa |
|:-:|---|---|
| 🎧 | **Intro** | "Un universo para *[nombre]*". Pide ponerse audífonos. |
| ☀️ | **Sistema solar** | El Sol con plasma en movimiento y 8 planetas. Al tocar uno, la cámara vuela hasta él y aparece un dato real y un mensaje. |
| 🌍 | **La Tierra** | *"Este es mi mundo…"* Suena un latido y luego *"Pero así sería mi universo sin ti…"* |
| 💥 | **Explosión** | La Tierra se parte en pedazos incandescentes, sale una onda expansiva y la pantalla tiembla. |
| 🌑 | **El vacío** | Todo pierde el color: *"Sin luz. Sin color. Sin sentido."* Después el universo colapsa. |
| ✨ | **Big Bang** | Un punto de luz late 3 veces y explota en 120.000 partículas que forman una galaxia. |
| 💖 | **Su nombre** | Las estrellas viajan y escriben su nombre. |
| 💻 | **La terminal** | Una consola tipo hacker "compila el recuerdo" y dibuja **la foto en ASCII** a color. |
| 🌌 | **La foto de estrellas** | Los caracteres se vuelven estrellas: **cada pixel de la foto es una estrella**. |
| 📅 | **Contador** | *"Llevamos 2 años, 3 meses y 18 días juntos ♥"* |

<div align="center">
<img src="docs/capturas/sistema-solar.jpg" width="49%" />
<img src="docs/capturas/tierra.jpg" width="49%" />
<img src="docs/capturas/big-bang.jpg" width="49%" />
<img src="docs/capturas/terminal.jpg" width="49%" />
</div>

<div align="center">
<img src="docs/capturas/foto-estrellas-movil.jpg" width="32%" alt="Foto formada con estrellas en el celular" />
<img src="docs/capturas/crear.jpg" width="32%" alt="Página para crear el link" />
</div>

---

## 💌 Crear un universo para alguien

1. Entra a **[crear.html](https://yilder-rodriguez.github.io/Universo_de_Ti/crear.html)**.
2. Sube una foto (opcional) y acomódala.
3. Escribe su nombre y elige un mensaje (o escribe el tuyo).
4. Si quieres, pon la fecha desde la que están juntos.
5. Elige la música del final: ✨ Luminosa, 🎹 Piano suave o 🥁 Épica.
6. Acepta el aviso de privacidad, toca **Crear** y compártelo ✦

---

## 🔒 Privacidad: cero bases de datos

Este proyecto **no guarda nada de nadie**:

- La foto se recorta y se achica **en tu propio dispositivo** (100×125 px). Nunca se sube.
- Foto, nombre y mensaje se comprimen y se meten **dentro del link**, después del símbolo `#`:
  ```
  https://yilder-rodriguez.github.io/Universo_de_Ti/#u=1lVR7UNNXFj6_vAEdCe8gjzRgZCXh8RPKQx...
  ```
- Lo que va después del `#` (el *fragmento*) **los navegadores nunca lo envían a ningún servidor**, ni siquiera a GitHub. Solo lo lee el navegador de quien abre el link.
- No hay cuentas, ni cookies de seguimiento, ni analíticas, ni base de datos.
- ⚠️ Quien tenga el link puede ver su contenido: compártelo solo con quien quieras.

> Por eso los links con foto son largos (unos 3.000 a 12.000 caracteres): **la foto viaja dentro del link**. Es normal y funciona perfecto por WhatsApp.

---

## 🧩 Tecnologías

| Lenguaje | Archivo | Para qué |
|---|---|---|
| **GLSL** | `frontend/js/shaders.js` | Shaders en la GPU: plasma del Sol, planetas, nubes, luces de ciudades, anillos, ondas expansivas, Big Bang, nombre y foto con partículas, post-proceso |
| **JavaScript** | `frontend/js/*.js` | Three.js, la historia, la cámara (GSAP), el audio (Web Audio API), la terminal ASCII y la codificación del link (Compression Streams API) |
| **HTML5 / CSS3** | `frontend/` | Interfaz con efecto vidrio, recorte de fotos, animaciones y diseño responsive |
| **Python** | `scripts/generar_sonidos.py` | Crea **todos los sonidos** con síntesis matemática y los exporta a `.mp3` |
| **JSON** | `frontend/data/planetas.json` | Datos y mensajes de cada planeta |
| **YAML** | `.github/workflows/pages.yml` | Publicación automática en GitHub Pages |
| **Python + SQL** *(opcional)* | `backend/` | API FastAPI + SQLite, por si algún día quieres links cortos en Railway |

> 🎵 Todos los sonidos (3 músicas finales, latido, explosión, Big Bang, teclado) están **generados con código**, así que no tienen derechos de autor.

---

## 📁 Estructura

```
frontend/
├── index.html          ← la experiencia
├── crear.html          ← crear el link (foto, mensaje, música, privacidad, QR)
├── css/                ← estilos.css · crear.css
├── data/planetas.json  ← mensajes de cada planeta
├── audio/*.mp3         ← sonidos generados con Python
└── js/
    ├── main.js         ← director de la historia
    ├── enlace.js       ← mete y saca los datos del link (#u=...)
    ├── crear.js        ← recorte de la foto y generación del link
    ├── terminal.js     ← consola hacker + ASCII a color
    ├── bigbang.js      ← galaxia, nombre y foto con partículas
    ├── explosion.js    ← la Tierra estalla
    ├── sistemaSolar.js ← sol, planetas, luna, anillos, asteroides
    ├── motor.js        ← renderer, cámara, bloom, temblor, vuelos
    ├── shaders.js      ← todo el GLSL
    ├── audio.js        ← música y efectos
    └── ui.js           ← textos, panel, etiquetas, menú
```

---

## 🚀 Correrlo en tu PC

```bash
git clone https://github.com/yilder-rodriguez/Universo_de_Ti.git
cd Universo_de_Ti/frontend
python3 -m http.server 8000
```

Después abre **http://localhost:8000**. También funciona con la extensión **Live Server** de VS Code: clic derecho en `frontend/index.html` → *Open with Live Server*.

---

## ✏️ Personalizar

- **Mensajes de cada planeta:** en `frontend/data/planetas.json`, campo `"mensaje"`.
- **Frases de la historia:** en `frontend/js/main.js`, busca las líneas con `decir(`.
- **Frases sugeridas:** en `frontend/crear.html`, dentro de `id="sugerencias"`.
- **Colores de la galaxia:** en `frontend/js/bigbang.js` están `cDentro`, `cMedio` y `cFuera`.
- **Sonidos:** edita `scripts/generar_sonidos.py` y vuelve a correr `python scripts/generar_sonidos.py`.

---

## 🌐 Publicación

Cada `push` a `main` publica automáticamente la carpeta `frontend/` en **GitHub Pages** con GitHub Actions.

---

<div align="center">

Hecho con 💖 y mucho código por **Yilder Rodriguez** · CodeFusion YD

*Si te gustó, regálale una ⭐ al repo.*

</div>
