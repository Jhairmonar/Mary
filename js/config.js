/**
 * ============================================================================
 * CONFIGURACIÓN PERSONALIZABLE - "Un espacio chiquito para mi amor bonito"
 * ============================================================================
 * Distribución de las 12 fotos SIN repeticiones entre zonas:
 * - Fuente Central:        fotos/10.jpeg
 * - Bancas del parque:     fotos/7.jpeg
 * - 5 Corazones (Tesoros): fotos/9.jpeg, 12.jpeg, 5.jpeg, 4.jpeg, 8.jpeg
 * - 5 Carteles (Bustos+F): fotos/1.jpeg, 2.jpeg, 3.jpeg, 11.jpeg, 6.jpeg
 * - Cofre Final:           Unión de los 5 tesoros encontrados
 */

window.GAME_CONFIG = {
  // A. Título y portada de inicio
  meta: {
    titulo: "Un espacio chiquito para mi amor bonito",
    subtitulo: "Un rincón hecho solo para ti",
    mensajeBienvenida:
      "Preparé este pequeño lugar, lleno de recuerdos, música y una que otra cosita. Ojalá te gusteeeee",
    firma: "Con todo mi amor pa ti ❤️",
    lugar: "Parque Central · Guaranda",
  },

  // Archivos multimedia (rutas relativas desde index.html)
  audio: {
    cancionPrincipal: {
      titulo: "Por Ti",
      artista: "3AM",
      src: "musica/3AM - Por Ti.mp3",
    },
    volumenInicial: 0.55,
  },

  // F. 1. LA FUENTE CENTRAL (Foto única: 10.jpeg)
  fuente: {
    pregunta: "¿Deseas pedir un deseo en la fuente? ✨",
    foto: "fotos/10.jpeg",
    fotoPie: "Pidiendo mil momentos más así a tu lado 💐",
    deseosPredefinidos: [
      {
        texto: "Que nunca nos falten tardes tomados de la mano 🤝❤️",
        respuesta:
          "¡La moneda brilló al tocar el agua! La fuente promete que siempre habrá una banca esperando por nuestras manos juntas.",
      },
      {
        texto: "Viajar juntos y conocer mil lugares nuevos ✨🌍",
        respuesta:
          "Las ondas del agua dibujaron un corazón: cada camino que recorramos juntos será nuestra mejor aventura.",
      },
      {
        texto: "Seguir riéndonos como el primer día 😊💖",
        respuesta:
          "¡Deseo concedido! Desde aquel primer 'JAJAJAJA' hasta hoy, tu risa sigue siendo mi sonido favorito.",
      },
    ],
  },

  // F. 2. LA GLORIETA / TEMPLETE (Minijuego musical)
  glorieta: {
    titulo: "La Glorieta Musical 🎶",
    subtitulo: "El tocadiscos suena suave bajo el techo arqueado...",
    intro:
      "Nuestra canción está sonando en el templete. ¿Te animas a jugar 'Adivina nuestra canción' y responder 3 preguntas sobre nosotros?",
    preguntas: [
      {
        pregunta:
          "🎵 Pista 1: Suena ahora mismo en el tocadiscos del parque. ¿Cuál es el título de esta canción tan especial?",
        opciones: [
          { texto: "Por Ti — 3AM", correcta: true },
          { texto: "Bajo las Palmeras — Solitario", correcta: false },
          { texto: "Tarde de Adoquines — Los Andes", correcta: false },
        ],
        mensajeAcierto: "¡Exacto! 'Por Ti' de 3AM, porque cada nota me recuerda a ti 💖",
        mensajeFallo: "¡Casi! Escucha un poquito la melodía del parque... es 'Por Ti' de 3AM 🎶",
      },
      {
        pregunta:
          "💬 Pista 2: ¿Con qué reacción accidental empezó nuestra primera conversación el 24 de septiembre de 2023?",
        opciones: [
          { texto: "Un 'me divierte' que se fue sin querer 🫡", correcta: true },
          { texto: "Un sticker de un gatito bailando", correcta: false },
          { texto: "Un mensaje preguntando la hora", correcta: false },
        ],
        mensajeAcierto: "¡Sí! 'Se me fue el me divierte hace rato, disculpas' 😂❤️ ¡Qué bendita penita!",
        mensajeFallo: "Pista secreta: revisa el busto noroeste cerca de la fuente 😉",
      },
      {
        pregunta:
          "🌴 Pista 3: ¿Qué es lo que hace que este parque sea nuestro lugar especial?",
        opciones: [
          { texto: "Cada paso, abrazo y risa que compartimos aquí juntos ✨", correcta: true },
          { texto: "Solo contar cuántas palmeras hay", correcta: false },
          { texto: "Buscar sombra del sol", correcta: false },
        ],
        mensajeAcierto: "¡100% correcto! El lugar es bonito, pero contigo se vuelve mágico ✨",
        mensajeFallo: "Todo el parque es lindo, pero lo mágico siempre eres tú ❤️",
      },
    ],
    recompensaFinal:
      "¡Ganaste el concierto privado en la Glorieta! 🎶💖 Esta canción siempre será nuestra banda sonora.",
  },

  // B. 3. BANCAS DEL PARQUE (Carta de amor + 1 foto exclusiva: 7.jpeg)
  bancas: {
    cartaDeAmor: {
      titulo: "Una carta en nuestra banca 💌",
      saludo: "Mi amor,",
      parrafos: [
        "Si alguna vez te preguntas por qué me gusta tanto pasar tiempo contigo, basta con recordar lo simple y feliz que se siente sentarnos juntos en una banca como en nuestra primera salida como novios.",
        "Me encanta cómo el mundo se calma cuando tomas mi mano, cómo cualquier conversación contigo se vuelve mi momento favorito del día y cómo haces que hasta los días grises tengan luz.",
        "Gracias por tu cariño, por tu paciencia, por cada sonrisa que me regalas y por dejarme caminar a tu lado.",
      ],
      despedida: "Siempre tuyo, con todo el corazón ❤️",
    },
    fotoExclusiva: {
      src: "fotos/7.jpeg",
      etiqueta: "Tu lado más tierno",
      titulo: "Hasta tus muecas me enamoran 😜❤️",
      dedicatoria:
        "Amo cuando te pones así de espontánea y sacas tu lado más tierno y divertido. Con cualquier carita que hagas, siempre logras sacarme una sonrisa.",
    },
  },

  // D. 4. LOS 5 CORAZONES / TESOROS ESCONDIDOS (5 fotos únicas que SOLO se reúnen en el Cofre Final)
  tesoros: [
    {
      id: "corazon-1",
      x: 330,
      y: 550,
      zona: "Jardín Noroeste (Arbustos Dorados)",
      titulo: "Corazón #1: Tu risa contagiosa",
      mensaje:
        "Desde el primer mensaje que nos hizo reír, supe que hablar contigo tenía algo diferente y hermoso.",
      foto: "fotos/9.jpeg",
    },
    {
      id: "corazon-2",
      x: 1270,
      y: 560,
      zona: "Palmar Noreste",
      titulo: "Corazón #2: Tu mano en la mía",
      mensaje:
        "No importa cuántos kilómetros caminemos, mientras lleve tu mano junto con la mía, siempre iré en la dirección correcta.",
      foto: "fotos/12.jpeg",
      rotar: -90,
    },
    {
      id: "corazon-3",
      x: 310,
      y: 1130,
      zona: "Junto al Gran Pino Central",
      titulo: "Corazón #3: Tus abrazos",
      mensaje:
        "En tus brazos encontré mi refugio favorito. Ahí se me olvida el cansancio, el frío y cualquier preocupación.",
      foto: "fotos/5.jpeg",
    },
    {
      id: "corazon-4",
      x: 1290,
      y: 1150,
      zona: "Jardinera de Flores del Este",
      titulo: "Corazón #4: Cada beso robado",
      mensaje:
        "Si pudiera guardar un instante para siempre, sería verte sonreír justo después de darte un beso en el cachete.",
      foto: "fotos/4.jpeg",
    },
    {
      id: "corazon-5",
      x: 800,
      y: 1475,
      zona: "Sendero Sur de las Palmeras",
      titulo: "Corazón #5: Mi persona favorita",
      mensaje:
        "Gracias por ser tan auténtica, tan linda y tan especial. Cada día a tu lado me enamoro un poquito más de ti.",
      foto: "fotos/8.jpeg",
    },
  ],

  // E. 5. BUSTOS Y FAROLA SUR (5 fotos únicas, ninguna repetida con tesoros/fuente/banca)
  carteles: [
    {
      id: "busto-nw",
      x: 645,
      y: 765,
      tipo: "busto",
      etiqueta: "Monumento del Inicio",
      fecha: "24 de Septiembre de 2023",
      titulo: "Aquí empezó nuestra historia 💬",
      texto:
        "Todo comenzó a las 12:09 A.M. con un 'me divierte' que se fue sin querer y una penita que hoy agradezco con el alma.",
      foto: "fotos/1.jpeg",
    },
    {
      id: "busto-ne",
      x: 955,
      y: 765,
      tipo: "busto",
      etiqueta: "Monumento de las Manos",
      fecha: "Nuestro ritual favorito",
      titulo: "Aquí fue donde el tiempo se detuvo 🫶",
      texto:
        "Sentados en el parque, tomados de la mano sin prisa, sabiendo que no hacía falta nada más.",
      foto: "fotos/2.jpeg",
    },
    {
      id: "busto-sw",
      x: 645,
      y: 1075,
      tipo: "busto",
      etiqueta: "Monumento del Abrazo",
      fecha: "Nuestros días especiales",
      titulo: "Aquí aprendí lo que es querer bonito 💐",
      texto:
        "Entre rosas, aire fresco y abrazos largos, confirmé que mi lugar seguro siempre lleva tu nombre.",
      foto: "fotos/3.jpeg",
    },
    {
      id: "busto-se",
      x: 955,
      y: 1075,
      tipo: "busto",
      etiqueta: "Monumento de la Sonrisa",
      fecha: "Cada día contigo",
      titulo: "Aquí brillas más que las farolas ✨",
      texto:
        "No importa la hora ni el clima, verte feliz es lo que hace que mi corazón lata con tanta fuerza.",
      foto: "fotos/11.jpeg",
    },
    {
      id: "farola-sur",
      x: 800,
      y: 1335,
      tipo: "farola",
      etiqueta: "Farola del Atardecer",
      fecha: "Bajo el cielo rosado",
      titulo: "Nuestra luz cálida 🌅",
      texto:
        "Cuando cae la tarde y se encienden las farolas del parque, pienso en lo afortunado que soy de tenerte en mi vida.",
      foto: "fotos/6.jpeg",
    },
  ],

  // C. 6. EL REGALO FINAL (Desbloqueado al reunir los 5 corazones -> une los 5 tesoros)
  regaloFinal: {
    titulo: "🎁 El Cofre de Nuestro Amor",
    subtitulo: "¡Encontraste los 5 corazones escondidos del parque!",
    mensajeSobre: "Toca el sobre para abrir tu carta final 💌",
    cartaTitulo: "Para el amor de mi vida ✨",
    cartaCuerpo: [
      "Quiero recordarte cuánto te amo y lo mucho que admiro la mujer que eres.",
      "Prometo seguir caminando contigo de la mano, acordándome de ti cada que escuche cualquier canción romántica, robándote sonrisas y construyendo muchos más recuerdos inolvidables juntos.",
      "Gracias por existir y por hacer de mi vida un lugar tan bonito. Te amo muchísimo hoy, mañana y siempre. ❤️",
    ],
    firma: "Siempre juntos 💖",
    tituloUnionTesoros: "✨ Unión de los 5 Tesoros Encontrados",
  },
};
