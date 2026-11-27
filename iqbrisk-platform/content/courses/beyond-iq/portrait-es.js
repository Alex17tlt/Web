window.COURSE = {
id: 'portrait-v1', lang: 'es',
title: 'Más allá del CI: Tu <em>Perfil de Pensamiento</em>',
sub: 'El CI muestra tu habilidad resolviendo problemas. Este curso refleja cómo piensas: tu personalidad, emociones, estilo de razonamiento y toma de decisiones. Una prueba avalada por lección y tu perfil cognitivo integral al finalizar.',
topics: [
  {id:'personality', name:'Personalidad', c:'#6D3DF2', bg:'linear-gradient(135deg,#7B4DF5,#5A2FD6)'},
  {id:'emotions', name:'Emociones y estrés', c:'#D9466F', bg:'linear-gradient(135deg,#F2668B,#D23D67)'},
  {id:'thinking', name:'Pensamiento y decisiones', c:'#4B5BF0', bg:'linear-gradient(135deg,#5B6BF5,#3E46D6)'},
  {id:'motivation', name:'Motivación y valores', c:'#0FA88B', bg:'linear-gradient(135deg,#25D0AE,#0E9E83)'},
  {id:'portrait', name:'Tu perfil', c:'#6D3DF2', bg:'linear-gradient(115deg,#6D3DF2,#17C3A2)'}
],
ui: {
  course:'Curso', nLessons:'{n} lecciones', minutes:'~{n} min', level:'Sin respuestas correctas ni incorrectas', progress:'{n}/{t} completado',
  startCourse:'Empezar el curso', continueL:'Continuar: lección {n}', reviewCourse:'Repasar el curso', youLearn:'Qué incluirá tu perfil', lessonsH:'Lecciones',
  minShort:'{n} min', completed:'Completado', upNext:'A continuación', reset:'Restablecer progreso y perfil', close:'Cerrar',
  cont:'Continuar', finish:'Finalizar lección', skip:'Omitir este ejercicio', start:'Empezar', check:'Comprobar', tryAgain:'Repetir la prueba', done:'Listo', back:'← Volver',
  nextQ:'Siguiente pregunta', seeResult:'Ver resultado', hint:'Mostrar pista', nextStep:'Siguiente paso',
  tryToday:'Pruébalo hoy', quickCheck:'Comprobación rápida', keyPoints:'Puntos clave', recap:'Lo que has aprendido', exercise:'Prueba',
  right:'¡Correcto!', notQuite:'No del todo', yourResult:'Tu resultado', yourScore:'Tu puntuación', qOf:'{n} de {t}',
  setPerfect:'Resultado excelente.', setGood:'Buen resultado. Lee las explicaciones de las preguntas que fallaste.', setLow:'Son ejercicios difíciles. Las explicaciones muestran en qué fijarse.',
  lessonN:'Lección {n}', lessonDone:'¡Lección completada!', courseDone:'¡Tu perfil de pensamiento está listo!', courseDoneTxt:'Puedes consultarlo cuando quieras desde la portada del curso y repetir cualquier prueba para actualizar los resultados.',
  yourResults:'Guardado en tu perfil', quizScore:'Comprobaciones rápidas', remember:'Recuerda', nextLesson:'Siguiente: lección {n}', backCourse:'Volver al curso',
  scales:{
    acc:['Muy inexacto','Algo inexacto','Ni exacto ni inexacto','Algo exacto','Muy exacto'],
    agree:['Totalmente en desacuerdo','En desacuerdo','Neutral','De acuerdo','Totalmente de acuerdo'],
    freq:['Nunca','Raras veces','A veces','A menudo','Casi siempre']
  },
  nStatements:'{n} afirmaciones · unos {m} min', yourProfile:'Tu perfil', savedToPortrait:'guardado',
  scaleNote:'Las puntuaciones reflejan tu posición en una escala de 0 a 100. No representan una comparación con otras personas.',
  bands:{low:'Bajo', mid:'Medio', high:'Alto'}, whichPick:'¿Cuál elegirías?',
  pickTop:'Elige los 3 valores que más te importan', pickLow:'Elige ahora los 2 que menos te importan', chosenOf:'Elegidos: {n} de {t}',
  topValues:'Tus valores prioritarios', lowValues:'Menos prioritarios para ti', valueAxes:'Qué dice esto de ti',
  myPortrait:'Mi perfil cognitivo', portraitFilled:'{n} de {t} secciones completadas', openLesson:'Abrir lección'
},
portrait: {
  kicker:'Más allá del CI', h:'Tu <em>perfil</em> de pensamiento', sub:'Generado con tus respuestas del {d}. {n} de {t} secciones completadas.',
  empty:'Completa la lección {n} para desbloquear esta sección.',
  strengthsH:'Tus fortalezas', growthH:'Oportunidades de desarrollo',
  disclaimer:'Este perfil constituye una autoevaluación con fines educativos. La sección de personalidad emplea el Mini-IPIP, un instrumento de investigación abierto. Los demás bloques emplean cuestionarios de autorreflexión elaborados para este curso; no son pruebas clínicas validadas. Ningún apartado supone un diagnóstico psicológico. Si algo te preocupa, consulta a un psicólogo cualificado.',
  sections:[
    {save:'big5', type:'radar', topic:'personality', title:'Rasgos de personalidad'},
    {save:'ei', type:'bars', topic:'emotions', title:'Inteligencia emocional'},
    {save:'emo', type:'score', topic:'emotions', title:'Vocabulario emocional', label:'Palabras emocionales precisas', high:'Nombras las emociones con gran exactitud. Eso te ayuda a comprenderlas y gestionarlas.', mid:'Sueles encontrar el término exacto. Sigue ampliando tu léxico emocional.', low:'Procura precisar mejor cómo te sientes. Sentirse «molesto» o «decepcionado» exige respuestas distintas.'},
    {save:'coping', type:'bars', topic:'emotions', title:'Cómo afrontas el estrés'},
    {save:'think', type:'bars', topic:'thinking', title:'Estilo de pensamiento'},
    {save:'crt', type:'score', topic:'thinking', title:'Acertijos reflexivos', label:'Resueltos correctamente', lureLabel:'Cayeron en la respuesta impulsiva', high:'Detectas la respuesta rápida tentadora y te detienes a comprobarla. Gran pensamiento reflexivo.', mid:'A menudo te paras a revisar tu primera respuesta. Ir algo más despacio te ayudará en problemas difíciles.', low:'Tus primeras impresiones marcan el camino. En decisiones cruciales, haz una pausa y comprueba dos veces.'},
    {save:'risk', type:'bars', topic:'thinking', title:'Decisiones: riesgo, pérdidas y paciencia'},
    {save:'sdt', type:'bars', topic:'motivation', title:'Necesidades psicológicas'},
    {save:'values', type:'values', topic:'motivation', title:'Valores fundamentales'}
  ]
},
lessons: [
/* ---------------- 1 ---------------- */
{ id:'p1', topic:'personality', min:12, title:'Personalidad: el modelo de los Cinco Grandes',
  takeaway:'Tu personalidad se compone de cinco rasgos continuos. Ninguna posición es superior a otra: cada extremo alberga sus propias virtudes.',
  steps:[
  {t:'text', art:'radar', h:'Cómo describe la psicología la personalidad', body:`<p>Cuando respondes pruebas psicológicas, la intención no es encasillarte. El objetivo es identificar <b>patrones estables</b>: la forma en que sueles pensar, sentir y actuar habitualmente.</p><p>A lo largo de este curso construirás tu propio perfil reflexivo paso a paso. Cada lección sumará una nueva dimensión.</p>`},
  {t:'tip', kicker:'Antes de empezar', h:'Cómo obtener un perfil riguroso', list:['Responde cómo eres en realidad, no cómo te gustaría mostrarte.','Déjate llevar por tu reacción inicial espontánea. Evita darle demasiadas vueltas.','No existen respuestas correctas ni erróneas.','Tus datos quedan guardados únicamente en tu navegador.']},
  {t:'text', h:'El modelo de los Cinco Grandes', body:`<p>Tras analizar miles de vocablos usados para describir el comportamiento, la investigación descubrió que convergen en <b>cinco dimensiones amplias</b>. Este modelo (Big Five) es el más respaldado hoy en la psicología científica.</p><ul><li><b>Apertura a la experiencia:</b> curiosidad, imaginación, interés por las ideas</li><li><b>Responsabilidad:</b> orden, formalidad, autodisciplina</li><li><b>Extraversión:</b> sociabilidad, vitalidad en compañía de otros</li><li><b>Amabilidad:</b> empatía, calidez, disposición a cooperar</li><li><b>Estabilidad emocional:</b> serenidad, resistencia ante situaciones de tensión</li></ul>`},
  {t:'ex', kind:'survey', save:'big5', scale:'acc', time:'~3 min', sumLabel:'Rasgos de personalidad', h:'Tu perfil de los Cinco Grandes',
   intro:'20 afirmaciones procedentes del Mini-IPIP, una escala científica breve de acceso abierto. Indica con qué grado de exactitud describe tu forma de ser cada enunciado.',
   stem:'¿Con qué exactitud te describe esta afirmación?',
   scales:{
    O:{name:'Apertura', short:'Apert.', lo:'Práctico', hi:'Curioso', low:'Prefieres lo familiar y lo tangible antes que las hipótesis abstractas o la fantasía.', mid:'Combinas curiosidad y pragmatismo: receptivo a nuevas ideas cuando resultan de utilidad.', high:'Eres imaginativo y curioso; disfrutas explorando conceptos, arte y vivencias nuevas.', str:'Curiosidad e imaginación', tip:'Amplía tus horizontes con pequeños gestos: un género literario distinto, otra ruta o una receta nueva cada semana.'},
    C:{name:'Responsabilidad', short:'Resp.', lo:'Espontáneo', hi:'Organizado', low:'Destacas por tu flexibilidad y frescura. Las planificaciones rígidas pueden resultarte asfixiantes.', mid:'Sabes organizarte cuando la situación lo requiere y relajarte cuando no es prioritario.', high:'Eres metódico, fiable, te gusta planificar de antemano y terminar lo que empiezas.', str:'Fiabilidad y autodisciplina', tip:'Apóyate en un método sencillo: anota cada mañana tus tres tareas prioritarias.'},
    E:{name:'Extraversión', short:'Extra.', lo:'Reservado', hi:'Sociable', low:'Recargas energía en soledad y te inclinas por charlas profundas con pocas personas.', mid:'Te desenvuelves a gusto tanto rodeado de gente como a solas, según las circunstancias.', high:'El contacto social te llena de energía; inicias conversaciones con soltura y disfrutas de la atención.', str:'Dinamismo e iniciativa social'},
    A:{name:'Amabilidad', short:'Amab.', lo:'Directo', hi:'Cálido', low:'Eres franco e independiente; das más peso a los hechos objetivos que a la sensibilidad ajena.', mid:'Tratas a los demás con cercanía, pero sabes poner límites firmes cuando hace falta.', high:'Eres afectuoso y atento; captas los estados de ánimo ajenos y valoras la armonía.', str:'Empatía y cooperación', tip:'Antes de rebatir en un desacuerdo, haz una pregunta genuina sobre la postura de la otra persona.'},
    S:{name:'Estabilidad emocional', short:'Estab.', lo:'Sensible', hi:'Sereno', low:'Sientes las emociones con intensidad y puedes inquietarte o desbordarte con mayor facilidad.', mid:'Mantienes una templanza general, aunque presiones puntuales pueden desestabilizarte.', high:'Conservas la calma bajo presión y te recuperas con rapidez de los contratiempos.', str:'Serenidad bajo presión', tip:'Afianza tu calma con hábitos cotidianos elementales: sueño reparador, ejercicio y pausas para respirar antes de reaccionar.'}
   },
   items:[
    {t:'Soy el alma de la fiesta.', k:'E'}, /* CHECK: Mini-IPIP */
    {t:'Me compadezco de los sentimientos de los demás.', k:'A'}, /* CHECK: Mini-IPIP */
    {t:'Hago las tareas de inmediato.', k:'C'}, /* CHECK: Mini-IPIP */
    {t:'Tengo cambios de humor frecuentes.', k:'S', r:1}, /* CHECK: Mini-IPIP */
    {t:'Tengo una imaginación viva.', k:'O'}, /* CHECK: Mini-IPIP */
    {t:'No hablo mucho.', k:'E', r:1}, /* CHECK: Mini-IPIP */
    {t:'No me interesan los problemas de los demás.', k:'A', r:1}, /* CHECK: Mini-IPIP */
    {t:'A menudo olvido poner las cosas en su sitio.', k:'C', r:1}, /* CHECK: Mini-IPIP */
    {t:'Estoy relajado la mayor parte del tiempo.', k:'S'}, /* CHECK: Mini-IPIP */
    {t:'No me interesan las ideas abstractas.', k:'O', r:1}, /* CHECK: Mini-IPIP */
    {t:'Hablo con muchas personas diferentes en las fiestas.', k:'E'}, /* CHECK: Mini-IPIP */
    {t:'Siento las emociones de los demás.', k:'A'}, /* CHECK: Mini-IPIP */
    {t:'Me gusta el orden.', k:'C'}, /* CHECK: Mini-IPIP */
    {t:'Me altero fácilmente.', k:'S', r:1}, /* CHECK: Mini-IPIP */
    {t:'Tengo dificultades para comprender ideas abstractas.', k:'O', r:1}, /* CHECK: Mini-IPIP */
    {t:'Me mantengo en un segundo plano.', k:'E', r:1}, /* CHECK: Mini-IPIP */
    {t:'No me intereso realmente por los demás.', k:'A', r:1}, /* CHECK: Mini-IPIP */
    {t:'Hago las cosas de forma desordenada.', k:'C', r:1}, /* CHECK: Mini-IPIP */
    {t:'Rara vez me siento triste.', k:'S'}, /* CHECK: Mini-IPIP */
    {t:'No tengo una buena imaginación.', k:'O', r:1} /* CHECK: Mini-IPIP */
   ]},
  {t:'text', h:'Cómo interpretar tus resultados', body:`<p>Cada dimensión representa un <b>espectro</b>, jamás una etiqueta cerrada. Puntuar bajo en extraversión no implica nada perjudicial: suele acompañarse de lucidez analítica y capacidad de introspección. Una amabilidad elevada aporta cercanía, pero a veces dificulta decir «no».</p><p>Los rasgos muestran solidez en la adultez, aunque evolucionan gradualmente a lo largo de los años. Los estudios con gemelos revelan que cerca de la mitad de las diferencias individuales tienen base genética, correspondiendo el resto a las vivencias personales.</p>`},
  {t:'quiz', q:'Si una persona puntúa bajo en extraversión, ¿qué significa con mayor probabilidad?', opts:['Que es tímida e infeliz','Que recarga pilas a solas y prefiere grupos reducidos','Que siente aversión hacia la gente','Que carece de seguridad en sí misma'], a:1, why:'La introversión describe la fuente principal de energía mental, sin vincularse al desagrado interpersonal ni a la falta de confianza.'},
  {t:'sum', points:['El modelo Big Five define la personalidad mediante cinco continuos graduales.','Toda posición sobre la escala conlleva ventajas específicas y costes asociados.','Los rasgos son estables, pero pueden transformarse con el paso de la vida.']}
  ]},
/* ---------------- 2 ---------------- */
{ id:'p2', topic:'emotions', min:10, title:'Inteligencia emocional',
  takeaway:'La inteligencia emocional arranca al nombrar los afectos con precisión. Cuanto mejor los distingas, más eficaz será tu forma de regularlos.',
  steps:[
  {t:'text', art:'wave', h:'¿En qué consiste la inteligencia emocional?', body:`<p>Los investigadores Peter Salovey y John Mayer definieron el concepto en 1990, popularizado por Daniel Goleman en 1995. Alude a la competencia para <b>percibir, asimilar y encauzar las emociones</b>, tanto en uno mismo como en los demás.</p><p>Un marco ampliamente utilizado contempla cuatro ejes: autoconciencia, empatía, autorregulación y destreza social.</p>`},
  {t:'ex', kind:'survey', save:'ei', scale:'agree', time:'~2 min', sumLabel:'Inteligencia emocional', h:'Tus competencias emocionales',
   intro:'12 afirmaciones. Valora hasta qué punto estás de acuerdo con cada una de ellas.',
   note:'Cuestionario de autorreflexión desarrollado para este programa según el marco de cuatro aptitudes emocionales. Carece de validez diagnóstica clínica.',
   scales:{
    aw:{name:'Autoconciencia', low:'Te cuesta descifrar lo que experimentas. Aprender a etiquetarlo con nitidez es un hábito que se puede entrenar.', mid:'Normalmente reconoces tus estados emocionales, aunque algunos arrebatos te sorprenden.', high:'Identificas al instante tus afectos y observas con lucidez cómo condicionan tus actos.', str:'Conciencia precisa de los propios sentimientos', tip:'Tres veces al día, haz una pausa y define tu estado anímico con una palabra exacta.'},
    em:{name:'Empatía', low:'Te resulta difícil interpretar el sentir ajeno. Preguntar directamente ayuda a evitar malentendidos.', mid:'Sueles captar el estado de ánimo de quienes te rodean, en especial de tus allegados.', high:'Lees con claridad el sentir de las personas, incluso cuando no dicen una sola palabra.', str:'Lectura del estado anímico ajeno', tip:'En tus conversaciones, intenta poner voz a lo que siente el otro: «Parece una situación frustrante». '},
    rg:{name:'Autorregulación', low:'Las emociones intensas te dominan con frecuencia. Tomar distancia antes de contestar es un buen primer paso.', mid:'Sueles recobrar la calma, pese a que ciertos disgustos permanecen resonando.', high:'Te apaciguas con rapidez y no pierdes los estribos ante situaciones exigentes.', str:'Mantenimiento de la calma bajo presión', tip:'Cuando sientas que la tensión sube, respira con lentitud durante sesenta segundos antes de responder.'},
    so:{name:'Destreza social', low:'Las conversaciones difíciles te provocan incomodidad, por lo que sueles evitarlas.', mid:'Gestionas bien la mayor parte de escenarios sociales, si bien ciertos diálogos te resultan espinosos.', high:'Eres capaz de disentir sin desgastar la relación e inspiras buen ánimo en los demás.', str:'Manejo de vínculos interpersonales y resolución de discrepancias', tip:'Formula esta semana una petición asertiva y respetuosa siguiendo la pauta: «Me siento… cuando…».'}
   },
   items:[
    {t:'Normalmente sé poner nombre exacto a lo que siento.', k:'aw'},
    {t:'Me doy cuenta de cómo se siente alguien aunque no me lo diga.', k:'em'},
    {t:'Cuando me enfado, logro calmarme con bastante rapidez.', k:'rg'},
    {t:'Puedo discrepar con alguien sin que el vínculo se deteriore.', k:'so'},
    {t:'A veces siento angustia o tristeza sin entender el motivo.', k:'aw', r:1},
    {t:'A menudo me asombra la forma en que reaccionan los demás.', k:'em', r:1},
    {t:'Los estados de ánimo negativos suelen acompañarme durante mucho tiempo.', k:'rg', r:1},
    {t:'Me resulta sencillo animar a otras personas.', k:'so'},
    {t:'Percibo claramente cómo mi humor influye en mis decisiones.', k:'aw'},
    {t:'La gente suele acudir a mí para desahogarse de sus problemas.', k:'em'},
    {t:'Consigo mantener la serenidad bajo presión.', k:'rg'},
    {t:'Eludo mantener conversaciones difíciles, incluso cuando son necesarias.', k:'so', r:1}
   ]},
  {t:'text', h:'El valor del término adecuado', body:`<p>La psicóloga Lisa Feldman Barrett lo denomina <b>granularidad emocional</b>: la facultad de discernir matices entre sensaciones parecidas. La literatura científica evidencia que quienes definen sus emociones de modo pormenorizado las encauzan mucho mejor.</p><div class="ex-box">«Me siento mal» no da ninguna pista útil.<br>«Siento <b>decepción</b>» aclara que una expectativa no se cumplió. «Siento <b>inquietud</b>» avisa de una amenaza que está por llegar.</div>`},
  {t:'ex', kind:'set', style:'plain', save:'emo', key:'emo', sumLabel:'Vocabulario emocional: <b>{n}/{t}</b>', time:'~2 min', h:'Encuentra la palabra precisa', intro:'Examina cada situación y elige el concepto emocional que mejor le corresponde.', items:[
    {q:'Te esforzaste mucho en un proyecto y un compañero se atribuyó todo el mérito públicamente.', opts:['Tristeza','Resentimiento','Cansancio','Sorpresa'], a:1, why:'El resentimiento es enfado derivado de un trato injusto. Identificarlo sitúa el foco en el núcleo real: la equidad.'},
    {q:'Tienes una entrevista de trabajo decisiva mañana y repasas tus notas sin parar.', opts:['Ira','Aburrimiento','Ansiedad','Culpa'], a:2, why:'La ansiedad anticipa un posible obstáculo futuro, conduciendo con frecuencia a la hipervigilancia y la preparación exhaustiva.'},
    {q:'Le hiciste un comentario hiriente a una amistad y el asunto no para de darte vueltas en la cabeza.', opts:['Culpa','Celos','Orgullo','Soledad'], a:0, why:'La culpa brota ante una conducta propia considerada indebida, impulsando la reparación, como disculparse.'},
    {q:'Un allegado te cuenta una gran noticia y en tu interior desearías que te hubiera ocurrido a ti.', opts:['Alegría','Tranquilidad','Envidia','Miedo'], a:2, why:'La envidia refleja el anhelo por lo alcanzado por otra persona. Es normal y ayuda a vislumbrar lo que deseas para ti.'},
    {q:'Das por finalizada una tarea ardua y llena de estrés tras semanas de esfuerzo.', opts:['Alivio','Vergüenza','Soledad','Nostalgia'], a:0, why:'El alivio constituye la distensión que sobreviene al extinguirse una carga o una amenaza.'},
    {q:'Miras detenidamente fotografías antiguas de tus años escolares.', opts:['Envidia','Nostalgia','Ansiedad','Resentimiento'], a:1, why:'La nostalgia encarna una evocación cálida, teñida de dulce añoranza, hacia momentos que quedaron atrás.'}]},
  {t:'tip', h:'Enriquece tu vocabulario afectivo', list:['Cuando digas que estás «mal», averigua: ¿es tristeza, enojo, miedo, vergüenza o fatiga?','Desciende un peldaño más: ¿el enfado es irritación, rencor o frustración?','Pregúntate qué requiere esa emoción: ¿reposo, auxilio, justicia, certidumbre?']},
  {t:'sum', points:['La inteligencia emocional consiste en reconocer, desentrañar y canalizar las emociones.','Se articula en torno a autoconciencia, empatía, autorregulación y destreza social.','Disponer de términos específicos facilita enormemente el manejo de los estados anímicos.']}
  ]},
/* ---------------- 3 ---------------- */
{ id:'p3', topic:'emotions', min:10, title:'Estrés y afrontamiento',
  takeaway:'El estrés no depende únicamente de los hechos, sino de cómo los interpretas. Planificar, apoyarse en otros y reencuadrar protegen a largo plazo; la rumiación cronifica el malestar.',
  steps:[
  {t:'text', art:'focus', h:'La función biológica del estrés', body:`<p>Frente a una alarma, el organismo activa la reacción de <b>lucha o huida</b>: sube el pulso cardíaco, la musculatura se tensa y la atención se agudiza en túnel. Ello garantizó la supervivencia de la especie, si bien los retos cotidianos como plazos de entrega o discusiones no se resuelven corriendo.</p><p>Richard Lazarus y Susan Folkman probaron que la respuesta de estrés radica en la <b>evaluación cognitiva</b>: la magnitud de la amenaza percibida frente a los recursos de los que creemos disponer.</p>`},
  {t:'ex', kind:'survey', save:'coping', scale:'freq', time:'~2 min', sumLabel:'Estilos de afrontamiento', h:'¿Cómo respondes al estrés?', resultH:'Tu perfil de afrontamiento',
   intro:'15 enunciados sobre tus reacciones habituales ante la adversidad. Piensa en situaciones estresantes recientes.', stem:'Cuando ocurre algo que me estresa, suelo…',
   note:'Cuestionario reflexivo elaborado para este curso a partir de los patrones de afrontamiento descritos en la literatura científica. No supone una prueba diagnóstica.',
   scales:{
    plan:{name:'Resolución de problemas', low:'Casi nunca comienzas elaborando una estrategia. Trocear el problema en partes lo hace mucho más asequible.', mid:'En ciertas ocasiones encaras las dificultades de manera directa.', high:'Tomas la iniciativa: organizas las acciones, buscas datos y trabajas en solucionar el problema.', str:'Resolución planificada de dificultades', tip:'Ante el estrés, pon el problema por escrito y comprométete con un solo micro-paso de acción inmediata.'},
    support:{name:'Búsqueda de apoyo', low:'Tiendes a sobrellevar las dificultades en soledad. Ponerlas en común suele restarles peso.', mid:'Pides ayuda de vez en cuando si las circunstancias se complican en exceso.', high:'Recurres con naturalidad a personas de confianza en busca de consejo o contención.', str:'Búsqueda activa de apoyo social', tip:'Identifica a una persona a la que recurrir en momentos duros y házselo saber abiertamente.'},
    reframe:{name:'Reevaluación positiva', low:'Te resulta complejo enfocar un hecho perturbador desde una perspectiva constructiva.', mid:'Consigues con cierta frecuencia apreciar el panorama general de las cosas.', high:'Indagas en el aprendizaje, el sentido profundo y amplías tu marco de referencia.', str:'Apreciación del panorama general', tip:'Plantéate: ¿tendrá esto trascendencia de aquí a un año? ¿Qué enseñanza útil puedo extraer?'},
    avoid:{name:'Evitación', inv:1, low:'Raras veces huyes de los problemas, lo que te permite darles salida sin rodeos.', mid:'En ocasiones pospones decisiones o te distraes. Una pausa breve es sana; la postergación indefinida crea problemas.', high:'Te refugias a menudo en entretenimientos o postergas lo urgente. Produce un alivio instantáneo pero acumula la tensión.', tip:'Permítete un descanso acotado y fija a continuación la hora concreta para volver sobre el asunto.'},
    rum:{name:'Rumiación', inv:1, low:'Casi nunca quedas atrapado reviviendo una y otra vez lo sucedido.', mid:'A ratos reproduces los fallos del pasado o imaginas desenlaces desfavorables.', high:'Das vueltas incesantes a las dificultades o te sitúas en el peor de los casos, lo que extiende el malestar en el tiempo.', tip:'En cuanto te descubras atrapado en bucles mentales, pasa a preguntarte: «¿Qué puedo ejecutar de forma práctica en este instante?»'}
   },
   items:[
    {t:'trazar un plan y dar el primer paso concreto.', k:'plan'},
    {t:'hablar del asunto con alguien de mi plena confianza.', k:'support'},
    {t:'buscar qué lección útil puedo extraer de la situación.', k:'reframe'},
    {t:'hacer como si nada hubiera ocurrido y evitar pensar en ello.', k:'avoid'},
    {t:'repasar mentalmente una y otra vez lo sucedido.', k:'rum'},
    {t:'indagar información que me oriente para arreglar el problema.', k:'plan'},
    {t:'solicitar auxilio u orientación a otra persona.', k:'support'},
    {t:'recordarme que este asunto habrá perdido importancia dentro de un año.', k:'reframe'},
    {t:'distraerme con el móvil, comida o entretenimiento.', k:'avoid'},
    {t:'imaginarme el peor desenlace posible.', k:'rum'},
    {t:'descomponer el conflicto en partes más pequeñas y manejables.', k:'plan'},
    {t:'expresar abiertamente mi estado anímico a personas cercanas.', k:'support'},
    {t:'mirar la encrucijada desde un ángulo alternativo.', k:'reframe'},
    {t:'aplazar el momento de ocuparme de ello.', k:'avoid'},
    {t:'interrogarme continuamente sobre por qué me tenía que pasar a mí.', k:'rum'}
   ]},
  {t:'text', h:'¿Qué herramientas ofrecen mayor beneficio?', body:`<p>No existe un método infalible para todas las circunstancias. Una pausa mediante la distracción resulta prudente a corto plazo, y hay realidades que no admiten solución directa.</p><p>Con todo, las investigaciones asocian a largo plazo <b>la resolución estructurada, la red de apoyo y el reencuadre cognitivo</b> con una salud psicológica óptima. Susan Nolen-Hoeksema demostró que la <b>rumiación</b> (encadenar pensamientos circulares sobre el malestar) alarga e intensifica el abatimiento.</p>`},
  {t:'ex', kind:'set', style:'plain', key:'reframe', sumLabel:'Práctica de reevaluación: <b>{n}/{t}</b>', time:'~1 min', h:'Ejercita el reencuadre', intro:'Selecciona el razonamiento que resulte más realista y provechoso.', items:[
    {q:'Cometiste un fallo en un informe que tu responsable directo ya ha revisado.', opts:['Siempre termino arruinándolo todo sin remedio.','Ha sido un error. Lo corregiré y crearé una comprobación extra la próxima vez.','La verdad es que no tiene la menor importancia.'], a:1, why:'Reconoce el error de forma objetiva y orienta a la acción, esquivando tanto el dramatismo desmedido como la evasión.'},
    {q:'Una amistad lleva dos días seguidos sin contestar a tu mensaje.', opts:['Seguro que se ha enfadado conmigo por alguna razón.','Probablemente tenga mucho trabajo. La contactaré más adelante.','La verdad es que me da igual.'], a:1, why:'Explora interpretaciones plausibles antes que precipitarse al peor escenario sin pruebas.'},
    {q:'No te seleccionaron para un puesto laboral al que aspirabas.', opts:['No valgo para desempeñar ningún empleo.','Es una decepción dolorosa. ¿Qué puedo pulir para mi siguiente proceso?','La empresa no tiene criterio ninguno.'], a:1, why:'Asume la emoción natural del momento y la reconvierte en una meta de superación constructiva.'}]},
  {t:'tip', h:'Reinicio antiestrés de tres minutos', list:['Prolonga la exhalación de modo que dure más que la inhalación, durante un minuto.','Sintetiza la emoción y su detonante en una sola frase concisa.','Cuestiónate: ¿qué parte de esto se halla bajo mi control directo ahora mismo?','Determina una pequeña medida correctiva y ponla en práctica sin demora.']},
  {t:'sum', points:['El impacto del estrés dimana de cómo interpretas el suceso y de tus recursos subjetivos para manejarlo.','La planificación, la ayuda mutua y el reencuadre proporcionan la máxima estabilidad con el tiempo.','Un respiro momentáneo es útil; evadir crónicamente los deberes y enredarse en rumiaciones afianza el malestar.']}
  ]},
/* ---------------- 4 ---------------- */
{ id:'p4', topic:'thinking', min:10, title:'Estilo de pensamiento: intuición y análisis',
  takeaway:'La intuición opera con celeridad y acierta en contextos familiares. El análisis discurre más lento y esquiva señuelos. La maestría reside en saber cuándo alternar de marcha.',
  steps:[
  {t:'text', art:'switch', h:'Dos modos de procesar la realidad', body:`<p>El psicólogo Daniel Kahneman clasifica el pensamiento en dos sistemas. El <b>Sistema 1</b> es vertiginoso, automático e intuitivo. El <b>Sistema 2</b> es pausado, deliberado y analítico.</p><p>Ambos son indispensables. La intuición se desenvuelve de forma sobresaliente en terreno conocido; el análisis nos preserva del equívoco cuando una cuestión solo aparenta ser sencilla.</p>`},
  {t:'ex', kind:'set', style:'plain', save:'crt', key:'crt', sumLabel:'Acertijos reflexivos: <b>{n}/{t}</b>', time:'~3 min', h:'Retos rápidos con trampa', intro:'Cinco enigmas inspirados en el Test de Reflexión Cognitiva de Shane Frederick. El primer impulso que aflora en la mente suele estar equivocado.', items:[
    {q:'Un café y una galleta cuestan 3,30 $ en conjunto. El café cuesta 3,00 $ más que la galleta. ¿Cuánto cuesta la galleta?', opts:['0,30 $','0,15 $','0,10 $','0,20 $'], a:1, lure:0, why:'Comprueba la salida rápida: si la galleta costara 0,30 $, el café saldría por 3,30 $, arrojando un total de 3,60 $. No cuadra. Lo certero: la galleta cuesta 0,15 $ y el café 3,00 $ más (3,15 $). En suma, 0,15 $ + 3,15 $ = 3,30 $.'},
    {q:'4 impresoras tardan 4 minutos en imprimir 4 hojas. ¿Cuánto tardarán 50 impresoras en imprimir 50 hojas?', opts:['50 minutos','4 minutos','12,5 minutos','1 minuto'], a:1, lure:0, why:'Cada impresora saca una hoja en 4 minutos. 50 impresoras sacan 50 hojas exactamente en los mismos 4 minutos.'},
    {q:'Las algas de un estanque duplican su extensión a diario. Tardan 30 días en cubrirlo entero. ¿Cuántos días tardaron en cubrir la mitad?', opts:['15 días','29 días','20 días','28 días'], a:1, lure:0, why:'Si se duplica cada jornada, el estanque se hallaba a la mitad justo el día previo a llenarse por completo: el día 29.'},
    {q:'En una carrera adelantas a la persona que va en segunda posición. ¿En qué puesto te colocas?', opts:['Primero','Segundo','Tercero','Depende'], a:1, lure:0, why:'Has ocupado la plaza que tenía el segundo clasificado, por lo que pasas a ser el segundo.'},
    {q:'Ana es a la vez la 15.ª corredora más veloz y la 15.ª más lenta de una prueba. ¿Cuántas personas compiten en total?', opts:['30','29','31','15'], a:1, lure:0, why:'Hay 14 personas más veloces y 14 más lentas, más la propia Ana: 29 participantes.'}]},
  {t:'text', h:'La seducción de la respuesta espontánea', body:`<p>El Sistema 1 se apresura a brindar una contestación que <b>parece correcta</b> a simple vista. El Sistema 2 puede cotejarla, pero únicamente si advertimos la necesidad de pararnos a dudar.</p><p>Estos dilemas evalúan el hábito de contenerse para comprobar las cosas: la <b>reflexión cognitiva</b>. Se trata de una aptitud que se fortalece con una sencilla pregunta interior: «Un momento, ¿esto encaja de verdad?». </p>`},
  {t:'ex', kind:'survey', save:'think', scale:'agree', time:'~1 min', sumLabel:'Estilo de pensamiento', h:'¿Cómo prefieres pensar?', resultH:'Tu estilo de pensamiento',
   intro:'8 afirmaciones en torno a tus hábitos para asimilar la información y tomar decisiones.',
   note:'Cuestionario elaborado para este curso a partir de estudios sobre cognición analítica e intuitiva. Las dos modalidades aportan un valor sustancial.',
   scales:{
    an:{name:'Pensamiento analítico', low:'No acostumbras a disfrutar de análisis densos. Una lista básica de control te será de gran utilidad en asuntos relevantes.', mid:'Te detienes a analizar con detenimiento cuando la ocasión entraña consecuencias.', high:'Te agrada sopesar a fondo los asuntos, cotejar posibilidades y verificar la certeza de los hechos.', str:'Juicio analítico y meditado', tip:'En elecciones cruciales, lista un par de alternativas resumiendo sus puntos a favor y en contra.'},
    in:{name:'Pensamiento intuitivo', low:'No sueles fiarte de pálpitos y requieres evidencias tangibles antes de dar un paso.', mid:'Recurres a la intuición en contextos familiares y pasas a contrastarla en entornos novedosos.', high:'Confías plenamente en las corazonadas y en tus primeras impresiones, resolviendo con gran rapidez.', str:'Criterio intuitivo y veloz'}
   },
   items:[
    {t:'Me agrada sopesar los problemas con detenimiento antes de tomar partido.', k:'an'},
    {t:'Tiendo a confiar plenamente en mis primeras impresiones.', k:'in'},
    {t:'Disfruto afrontando tareas que demandan una intensa labor intelectual.', k:'an'},
    {t:'Al adoptar decisiones, con frecuencia me guío por corazonadas.', k:'in'},
    {t:'Verifico los datos de forma crítica antes de asumir algo como cierto.', k:'an'},
    {t:'Mis presentimientos suelen demostrar ser acertados en la práctica.', k:'in'},
    {t:'Tiendo a contrastar las alternativas de forma pormenorizada.', k:'an'},
    {t:'A menudo intuyo cuál es la respuesta idónea antes de saber articular por qué.', k:'in'}
   ]},
  {t:'tip', h:'Cuándo dar paso al Sistema 2', list:['La resolución es trascendental o resulta muy difícil de enmendar a posteriori.','El escenario es por completo inédito para ti.','La conclusión parece evidente, pero alguien informado discrepa abiertamente.','Hay cifras, probabilidades estadísticas o cantidades de dinero en juego.']},
  {t:'sum', points:['El Sistema 1 procesa de forma veloz e intuitiva; el Sistema 2 lo hace de manera pausada y analítica.','Las respuestas atractivas pueden ocultar errores; la actitud reflexiva permite advertirlos.','Las mentes equilibradas aplican intuición en marcos familiares y análisis riguroso en lo desconocido.']}
  ]},
/* ---------------- 5 ---------------- */
{ id:'p5', topic:'thinking', min:10, title:'Decisiones: riesgo, pérdidas y paciencia',
  takeaway:'Casi todo el mundo siente con más fuerza el impacto de las pérdidas que el de las ganancias y prefiere dinero hoy a más dinero mañana. Reconocerlo ayuda a decidir de forma consciente.',
  steps:[
  {t:'text', art:'balance', h:'La elección en escenarios de incertidumbre', body:`<p>La economía clásica presumía que calculamos probabilidades y resultados bajo fría lógica. En 1979, Daniel Kahneman y Amos Tversky desarticularon esa asunción formulando la <b>teoría de las perspectivas</b> (prospect theory).</p><p>En esta lección efectuarás varias elecciones ágiles. No existen elecciones erróneas: dibujan tu particular sesgo decisorio.</p>`},
  {t:'ex', kind:'choices', save:'risk', time:'~2 min', sumLabel:'Estilo decisorio', h:'Elige tus preferencias', resultH:'Tu perfil de toma de decisiones',
   intro:'15 elecciones imaginarias en las que media dinero. Escoge la alternativa que preferirías en la vida real.',
   note:'Basado en experimentos habituales en economía conductual. Muestra tus respuestas para este ejercicio en particular.',
   scales:{
    risk:{name:'Tolerancia al riesgo', lo:'Prudente', hi:'Audaz', low:'Optas por el resultado asegurado, aun cuando apostar prometiera estadísticamente un rendimiento mayor.', mid:'Asumes el riesgo únicamente si las probabilidades juegan de manera ostensible a tu favor.', high:'Convives cómodo con la incertidumbre y vas en pos de compensaciones más abultadas.', str:'Predisposición a asumir riesgos calculados'},
    loss:{name:'Tolerancia a las pérdidas', lo:'Reacio a perder', hi:'Tolerante a la pérdida', low:'Las pérdidas te generan un fuerte disgusto interno; requieres un margen de ganancia muy superior para arriesgarte. Es lo más común.', mid:'Aceptas la contingencia de una pérdida si la eventual compensación es manifiestamente superior.', high:'La posibilidad de perder apenas te intimida siempre que la apuesta sea justa.', tip:'Cuando la aversión a la pérdida te paralice, dibuja en paralelo y a escala los beneficios y costes factibles.'},
    patience:{name:'Paciencia', lo:'Presente', hi:'Futuro', low:'Te atrae con fuerza la recompensa inmediata, aun a sabiendas de que la espera reportaría mayores réditos.', mid:'Aguantas el plazo previsto en cuanto el diferencial ofrecido compensa la demora.', high:'Aguantas de buen grado para acceder a un incentivo más suculento a largo plazo.', str:'Capacidad de espera ante metas a largo plazo', tip:'Visualiza de forma concreta el fruto venidero: detalla para qué servirá exactamente esa cuantía más adelante.'}
   },
   items:[
    {k:'risk', a:'Recibir 20 $ seguros', b:'Lanzar una moneda: 100 $ o nada'},
    {k:'risk', a:'Recibir 35 $ seguros', b:'Lanzar una moneda: 100 $ o nada'},
    {k:'risk', a:'Recibir 50 $ seguros', b:'Lanzar una moneda: 100 $ o nada'},
    {k:'risk', a:'Recibir 65 $ seguros', b:'Lanzar una moneda: 100 $ o nada'},
    {k:'risk', a:'Recibir 80 $ seguros', b:'Lanzar una moneda: 100 $ o nada'},
    {k:'loss', q:'¿Aceptarías jugártela a cara o cruz?', a:'No, prefiero no jugar', b:'Sí: cara ganas 60 $, cruz pierdes 50 $'},
    {k:'loss', q:'¿Aceptarías jugártela a cara o cruz?', a:'No, prefiero no jugar', b:'Sí: cara ganas 80 $, cruz pierdes 50 $'},
    {k:'loss', q:'¿Aceptarías jugártela a cara o cruz?', a:'No, prefiero no jugar', b:'Sí: cara ganas 100 $, cruz pierdes 50 $'},
    {k:'loss', q:'¿Aceptarías jugártela a cara o cruz?', a:'No, prefiero no jugar', b:'Sí: cara ganas 150 $, cruz pierdes 50 $'},
    {k:'loss', q:'¿Aceptarías jugártela a cara o cruz?', a:'No, prefiero no jugar', b:'Sí: cara ganas 200 $, cruz pierdes 50 $'},
    {k:'patience', a:'100 $ hoy mismo', b:'105 $ dentro de 3 meses'},
    {k:'patience', a:'100 $ hoy mismo', b:'115 $ dentro de 3 meses'},
    {k:'patience', a:'100 $ hoy mismo', b:'130 $ dentro de 3 meses'},
    {k:'patience', a:'100 $ hoy mismo', b:'150 $ dentro de 3 meses'},
    {k:'patience', a:'100 $ hoy mismo', b:'200 $ dentro de 3 meses'}
   ]},
  {t:'text', h:'Las pérdidas duelen el doble', body:`<p>Una aportación cardinal de Kahneman y Tversky es la <b>aversión a la pérdida</b>: el disgusto provocado por perder 50 $ resulta prácticamente el doble de intenso que la satisfacción de ganar esos mismos 50 $. De ahí que casi nadie participe en un sorteo al 50 % salvo que el beneficio factible duplique lo que se pone en juego.</p><p>Esta aversión actúa como coraza protectora, pero también nos encadena a empleos poco satisfactorios, posiciones deficitarias o rutinas estériles.</p>`},
  {t:'text', h:'El atractivo de lo inmediato frente a lo aplazado', body:`<p>Tendemos además a descontar el valor de las gratificaciones a medida que se posponen temporalmente. En ciencias económicas esto se denomina <b>descuento hiperbólico o por demora</b>. Priorizar intensamente el instante presente trunca el ahorro, la concentración en el estudio y los hábitos saludables.</p><p>La templanza se puede educar: haciendo muy palpables los beneficios del porvenir, retirando tentaciones inmediatas e instaurando rutinas automáticas, como aportaciones bancarias periódicas.</p>`},
  {t:'quiz', q:'¿Por qué mucha gente rechaza apostar a cara o cruz «ganar 60 $ o perder 50 $» aun siendo matemáticamente favorable?', opts:['Porque no saben calcular probabilidades','Porque una pérdida pesa anímicamente más que una ganancia idéntica','Porque las monedas están trucadas','Porque el ser humano repudia cualquier clase de riesgo'], a:1, why:'Es la aversión a la pérdida en acción: el peso psicológico de perder 50 $ eclipsa la ilusión de ganar 60 $.'},
  {t:'sum', points:['La disposición al riesgo plasma cuánta inseguridad toleras con el objetivo de maximizar beneficios.','El sufrimiento de una pérdida equivale emocionalmente a cerca del doble de la dicha de un beneficio equivalente.','Los premios distantes se perciben devaluados; visualizar metas concretas afianza la perseverancia.']}
  ]},
/* ---------------- 6 ---------------- */
{ id:'p6', topic:'motivation', min:12, title:'Motivación y valores',
  takeaway:'Floreces cuando tres pilares están cubiertos: autonomía, competencia y vinculación afectiva. Tus valores determinan el rumbo que das a esas necesidades.',
  steps:[
  {t:'text', art:'compass', h:'El motor que te impulsa', body:`<p>Edward Deci y Richard Ryan formularon la <b>teoría de la autodeterminación</b>. Expone que el ser humano prospera cuando halla satisfechas tres necesidades primordiales:</p><ul><li><b>Autonomía:</b> constatar que tus iniciativas emanan de tu propia voluntad</li><li><b>Competencia:</b> sentirte resolutivo, diestro y en continua progresión</li><li><b>Relación o pertenencia:</b> sentirte unido e integrado con tu entorno</li></ul>`},
  {t:'ex', kind:'survey', save:'sdt', scale:'agree', time:'~2 min', sumLabel:'Necesidades psicológicas', h:'¿Hasta qué punto cubres tus necesidades?', resultH:'El estado de tus necesidades hoy',
   intro:'9 afirmaciones relativas a cómo te has sentido a lo largo de las semanas recientes.',
   note:'Cuestionario elaborado para este programa basándose en la teoría de la autodeterminación. Refleja tu vivencia actual y no un rasgo inamovible.',
   scales:{
    au:{name:'Autonomía', low:'Percibes a menudo que actúas empujado por compromisos ajenos. Recuperar pequeños ámbitos de decisión devolverá el control.', mid:'Disfrutas de espacios de maniobra propios, aunque no en todos los órdenes de tu vida.', high:'Sientes que tu día a día discurre guiado por tus propias convicciones y preferencias.', str:'Sensación firme de autodeterminación', tip:'Elige esta semana un asunto en el que decidir con pleno albedrío, por modesto que aparente ser.'},
    co:{name:'Competencia', low:'Es posible que albergues dudas acerca de tu capacidad. Plantearte hitos pequeños y factibles restaura la confianza.', mid:'Te desenvuelves con solvencia en ciertos terrenos y experimentas vacilación en otros.', high:'Te percibes competente y aprecias un avance continuado en tus proyectos.', str:'Seguridad en las propias destrezas', tip:'Define una meta modesta que puedas completar en el transcurso del día y saborea la sensación de logro.'},
    re:{name:'Relación', low:'Quizá sientas desconexión de quienes te rodean últimamente. Una conversación sincera puede marcar la diferencia.', mid:'Mantienes ciertos vínculos íntimos, aunque a veces desearías una mayor complicidad.', high:'Te sientes profundamente conectado a otras personas y tienes la seguridad de poder apoyarte en ellas.', str:'Vínculos estrechos y afectuosos', tip:'Escribe o llama esta semana a alguien cercano únicamente por el gusto de conversar, sin que medie ningún motivo funcional.'}
   },
   items:[
    {t:'Tengo libertad para resolver cómo desempeñar mis obligaciones o tareas.', k:'au'},
    {t:'Me siento capaz y habilidoso en la mayor parte de las cosas que emprendo.', k:'co'},
    {t:'Me siento próximo y en sintonía con las personas con las que convivo.', k:'re'},
    {t:'A menudo realizo tareas empujado por la mera obligación externa.', k:'au', r:1},
    {t:'Con frecuencia experimento la impresión de no dar la talla.', k:'co', r:1},
    {t:'A menudo experimento soledad, incluso hallándome rodeado de gente.', k:'re', r:1},
    {t:'Mi discurrir cotidiano se alinea con aquello que verdaderamente anhelo.', k:'au'},
    {t:'En fechas recientes he asimilado o alcanzado un logro del que me siento orgulloso.', k:'co'},
    {t:'Dispongo de personas con las que contar sin dudar si preciso auxilio.', k:'re'}
   ]},
  {t:'text', h:'Valores: tu brújula interior', body:`<p>El investigador Shalom Schwartz evaluó los principios vitales en infinidad de países y determinó la existencia de <b>diez valores humanos fundamentales</b> comunes a todas las culturas. Todo el mundo participa de los diez, pero asignándoles un orden de preferencia singular.</p><p>Determinados valores tiran en direcciones divergentes: <b>independencia y emoción</b> frente a <b>estabilidad y tradición</b>; <b>promoción personal</b> frente a <b>solidaridad y entrega</b>.</p>`},
  {t:'ex', kind:'cardsort', save:'values', time:'~2 min', sumLabel:'Valores primordiales', h:'Jerarquiza tus valores', intro:'Determina los tres valores que te resultan prioritarios y, a continuación, los dos que menos resuenan con tu forma de ser.',
   values:[
    {id:'sd', name:'Autodirección', desc:'Independencia de criterio y actuación, inventiva y libertad'},
    {id:'st', name:'Estimulación', desc:'Búsqueda de novedades, intensidad vital y desafíos'},
    {id:'he', name:'Hedonismo', desc:'Deleite en los placeres cotidianos y disfrute de la vida'},
    {id:'ac', name:'Logro', desc:'Éxito individual y acreditación de la propia valía'},
    {id:'po', name:'Poder', desc:'Prestigio, ascendiente y capacidad de gestión sobre medios'},
    {id:'se', name:'Seguridad', desc:'Resguardo, certidumbre y cohesión social'},
    {id:'cf', name:'Conformidad', desc:'Acatamiento de directrices y adecuación a los cánones'},
    {id:'tr', name:'Tradición', desc:'Respeto hacia los usos consolidados, la cultura o la fe'},
    {id:'be', name:'Benevolencia', desc:'Amparo y entrega hacia el círculo de personas cercanas'},
    {id:'un', name:'Universalismo', desc:'Justicia distributiva, tolerancia y resguardo del entorno y la comunidad'}
   ],
   axes:[
    {a:['sd','st','he'], b:['se','cf','tr'], aTxt:'Te orientas hacia la <b>apertura al cambio</b>: la independencia, lo original y la propia senda priman sobre la fijeza.', bTxt:'Te orientas hacia la <b>conservación</b>: la certidumbre, el cumplimiento normativo y la salvaguarda de lo establecido priman sobre la novedad.', eq:'Mantienes en equilibrio <b>la libertad personal y el sosiego</b>, sin inclinarte de forma decidida por ninguno.'},
    {a:['ac','po'], b:['be','un'], aTxt:'Te orientas hacia la <b>autopromoción</b>: la conquista de metas y la capacidad de influencia actúan como acicate central.', bTxt:'Te orientas hacia la <b>autotrascendencia</b>: la lealtad interpersonal y la búsqueda de equidad vertebran tu rumbo.', eq:'Mantienes en armonía <b>el triunfo personal y la generosidad hacia el entorno</b>.'}
   ]},
  {t:'tip', h:'Materializa tus convicciones en el día a día', list:['Revisa tu terna de valores superiores: ¿cuál de ellos recibe menor dedicación a lo largo de tu semana?','Reserva una acción concreta en los próximos siete días orientada de forma explícita a honrarlo.','Ante decisiones comprometidas, dilucida qué salida refleja de forma más coherente tus principios guía.']},
  {t:'sum', points:['Autonomía, competencia y relación afectiva componen los pilares del bienestar psicológico.','Diez valores elementales vertebran las sociedades, si bien cada ser humano los pondera a su manera.','Existen valores en tensión dialéctica; tus elecciones evidencian qué antepones en la vida.']}
  ]},
/* ---------------- 7 ---------------- */
{ id:'p7', topic:'portrait', min:5, title:'Tu perfil de pensamiento',
  takeaway:'Un perfil describe una instantánea temporal, jamás una condena definitiva. Vuelve a cumplimentar las pruebas en unos meses y constata tus progresos.',
  steps:[
  {t:'text', art:'radar', h:'La síntesis del recorrido', body:`<p>Has recorrido tus rasgos de personalidad, afectos, respuestas ante el estrés, esquemas cognitivos, decisiones, anhelos íntimos y valores. Ha llegado el momento de articular todos esos datos en un retrato articulado.</p><p>Al consultarlo, ten presente: condensa el modo en que te percibes a fecha de hoy, no un veredicto infranqueable.</p>`},
  {t:'portrait'},
  {t:'tip', h:'Cómo rentabilizar tus resultados', list:['Selecciona una fortaleza destacada y aplícala conscientemente a lo largo de estos días.','Escoge una vía de evolución personal y trabaja en ella de manera continuada durante una semana.','Muestra tu perfil a un allegado de confianza: ¿coincide con la imagen que proyectas?','Repite los cuestionarios pasado un trimestre y coteja los desplazamientos de tus métricas.']}
  ]}
]
};