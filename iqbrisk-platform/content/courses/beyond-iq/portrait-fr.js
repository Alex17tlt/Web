window.COURSE = {
id: 'portrait-v1', lang: 'fr',
title: 'Au-delà du QI : votre <em>profil de pensée</em>',
sub: 'Le QI évalue votre aptitude à résoudre des problèmes. Ce cours met en lumière votre fonctionnement intellectuel : personnalité, émotions, modes de raisonnement et décisions. Un test scientifiquement fondé par leçon, et votre profil complet à l’arrivée.',
topics: [
  {id:'personality', name:'Personnalité', c:'#6D3DF2', bg:'linear-gradient(135deg,#7B4DF5,#5A2FD6)'},
  {id:'emotions', name:'Émotions & stress', c:'#D9466F', bg:'linear-gradient(135deg,#F2668B,#D23D67)'},
  {id:'thinking', name:'Pensée & décisions', c:'#4B5BF0', bg:'linear-gradient(135deg,#5B6BF5,#3E46D6)'},
  {id:'motivation', name:'Motivation & valeurs', c:'#0FA88B', bg:'linear-gradient(135deg,#25D0AE,#0E9E83)'},
  {id:'portrait', name:'Votre profil', c:'#6D3DF2', bg:'linear-gradient(115deg,#6D3DF2,#17C3A2)'}
],
ui: {
  course:'Cours', nLessons:'{n} leçons', minutes:'~{n} min', level:'Aucune bonne ou mauvaise réponse', progress:'{n}/{t} terminés',
  startCourse:'Commencer le cours', continueL:'Continuer : leçon {n}', reviewCourse:'Revoir le cours', youLearn:'Ce que révélera votre profil', lessonsH:'Leçons',
  minShort:'{n} min', completed:'Terminé', upNext:'À suivre', reset:'Réinitialiser la progression et le profil', close:'Fermer',
  cont:'Continuer', finish:'Terminer la leçon', skip:'Passer cet exercice', start:'Commencer', check:'Vérifier', tryAgain:'Refaire le test', done:'Terminé', back:'← Retour',
  nextQ:'Question suivante', seeResult:'Voir le résultat', hint:'Afficher un indice', nextStep:'Étape suivante',
  tryToday:'À tester aujourd’hui', quickCheck:'Vérification rapide', keyPoints:'Points clés', recap:'Ce que vous avez appris', exercise:'Test',
  right:'Correct !', notQuite:'Pas tout à fait', yourResult:'Votre résultat', yourScore:'Votre score', qOf:'{n} sur {t}',
  setPerfect:'Résultat remarquable.', setGood:'Bon résultat. Lisez les explications des questions non validées.', setLow:'Ces situations sont piégeuses. Les explications soulignent les points de vigilance.',
  lessonN:'Leçon {n}', lessonDone:'Leçon terminée !', courseDone:'Votre profil de pensée est disponible !', courseDoneTxt:'Vous pouvez le consulter quand vous voulez depuis l’accueil du cours et repasser chaque évaluation pour le mettre à jour.',
  yourResults:'Enregistré dans votre profil', quizScore:'Vérifications rapides', remember:'À retenir', nextLesson:'Suivant : leçon {n}', backCourse:'Retour au cours',
  scales:{
    acc:['Très inexact','Plutôt inexact','Ni exact ni inexact','Plutôt exact','Très exact'],
    agree:['Pas du tout d’accord','Pas d’accord','Neutre','D’accord','Tout à fait d’accord'],
    freq:['Jamais','Rarement','Parfois','Souvent','Presque toujours']
  },
  nStatements:'{n} affirmations · environ {m} min', yourProfile:'Votre profil', savedToPortrait:'enregistré',
  scaleNote:'Les scores situent votre position sur une échelle de 0 à 100. Ils ne constituent pas une comparaison avec autrui.',
  bands:{low:'Faible', mid:'Modéré', high:'Élevé'}, whichPick:'Que choisiriez-vous ?',
  pickTop:'Choisissez les 3 valeurs les plus importantes à vos yeux', pickLow:'Choisissez maintenant les 2 valeurs qui comptent le moins', chosenOf:'Sélectionnés : {n} sur {t}',
  topValues:'Vos valeurs prioritaires', lowValues:'Moins prioritaires à vos yeux', valueAxes:'Ce que cela traduit chez vous',
  myPortrait:'Mon profil de pensée', portraitFilled:'{n} sections sur {t} renseignées', openLesson:'Ouvrir la leçon'
},
portrait: {
  kicker:'Au-delà du QI', h:'Votre <em>profil</em> de pensée', sub:'Généré à partir de vos réponses du {d}. {n} sections sur {t} renseignées.',
  empty:'Terminez la leçon {n} pour renseigner cette section.',
  strengthsH:'Vos atouts', growthH:'Pistes d’évolution',
  disclaimer:'Ce profil est une auto-évaluation éducative. Le volet personnalité repose sur le Mini-IPIP, un outil de recherche ouvert. Les autres sections utilisent des grilles de réflexion conçues pour ce cours ; il ne s’agit pas de tests cliniques validés. Ces résultats ne constituent en aucun cas un diagnostic. Si vous traversez des difficultés, rapprochez-vous d’un psychologue qualifié.',
  sections:[
    {save:'big5', type:'radar', topic:'personality', title:'Traits de personnalité'},
    {save:'ei', type:'bars', topic:'emotions', title:'Intelligence émotionnelle'},
    {save:'emo', type:'score', topic:'emotions', title:'Vocabulaire émotionnel', label:'Termes émotionnels précis', high:'Vous mettez des mots très précis sur vos ressentis. Cela aide grandement à les comprendre et à les canaliser.', mid:'Vous identifiez souvent le terme adéquat. Continuez d’étoffer votre vocabulaire émotionnel.', low:'Entraînez-vous à qualifier vos sentiments avec finesse. « Agacé » et « déçu » n’appellent pas du tout les mêmes réponses.'},
    {save:'coping', type:'bars', topic:'emotions', title:'Votre façon d’affronter le stress'},
    {save:'think', type:'bars', topic:'thinking', title:'Style de pensée'},
    {save:'crt', type:'score', topic:'thinking', title:'Énigmes réflexives', label:'Résolues avec exactitude', lureLabel:'Piégé par la réponse intuitive', high:'Vous déjouez la réponse intuitive trompeuse pour vérifier par le calcul. Esprit critique et réfléchi très développé.', mid:'Vous marquez souvent un temps d’arrêt pour valider votre intuition. Prendre quelques instants de plus vous aidera sur les casse-têtes délicats.', low:'Vos premières impressions dictent vos réponses. Lors de choix d’importance, prenez le temps de vérifier.', risk:'bars', topic:'thinking'},
    {save:'risk', type:'bars', topic:'thinking', title:'Décisions : risque, pertes et patience'},
    {save:'sdt', type:'bars', topic:'motivation', title:'Besoins psychologiques'},
    {save:'values', type:'values', topic:'motivation', title:'Valeurs fondamentales'}
  ]
},
lessons: [
/* ---------------- 1 ---------------- */
{ id:'p1', topic:'personality', min:12, title:'Personnalité : les Big Five',
  takeaway:'Votre personnalité résulte d’une combinaison de cinq grands traits, positionnés sur un spectre continu. Aucun profil n’est supérieur à un autre : chacun possède ses forces propres.',
  steps:[
  {t:'text', art:'radar', h:'Comment les psychologues décrivent la personnalité', body:`<p>Dans le cabinet d’un psychologue, les tests ne cherchent pas à enfermer dans des cases, mais à cerner des <b>schémas réguliers</b> : votre manière habituelle de penser, de ressentir et de vous comporter.</p><p>Dans ce cours, vous allez concevoir votre profil étape par étape. Chaque leçon viendra enrichir un domaine.</p>`},
  {t:'tip', kicker:'Avant de démarrer', h:'Pour obtenir un résultat fidèle', list:['Répondez d’après ce que vous êtes d’ordinaire, et non d’après un idéal.','Privilégiez votre réaction immédiate et sincère, sans trop hésiter.','Il n’y a ni bonne ni mauvaise réponse.','Vos informations restent exclusivement stockées dans votre navigateur.']},
  {t:'text', h:'Le modèle des Big Five', body:`<p>Des spécialistes ont dépouillé des milliers d’adjectifs servant à se qualifier mutuellement pour s’apercevoir qu’ils convergent vers <b>cinq dimensions majeures</b>. Cette grille, connue sous le nom de Big Five, représente aujourd’hui la référence scientifique universelle.</p><ul><li><b>Ouverture :</b> curiosité, imagination, attrait pour les concepts nouveaux</li><li><b>Caractère consciencieux :</b> organisation, fiabilité, sens de la méthode</li><li><b>Extraversion :</b> sociabilité, vitalité puisée au contact d’autrui</li><li><b>Agréabilité :</b> bienveillance, empathie, esprit d’entraide</li><li><b>Stabilité émotionnelle :</b> calme, équilibre intérieur face aux tensions</li></ul>`},
  {t:'ex', kind:'survey', save:'big5', scale:'acc', time:'~3 min', sumLabel:'Traits de personnalité', h:'Votre profil Big Five',
   intro:'20 affirmations issues du Mini-IPIP, un questionnaire de recherche concis mis à disposition par l’International Personality Item Pool. Indiquez à quel point chacune d’elles vous correspond.',
   stem:'Dans quelle mesure cela vous décrit-il fidèlement ?',
   scales:{
    O:{name:'Ouverture', short:'Ouv.', lo:'Pragmatique', hi:'Curieux', low:'Vous privilégiez le concret et le familier plutôt que les théories abstraites ou la rêverie.', mid:'Vous conjuguez curiosité et pragmatisme : ouvert aux concepts novateurs s’ils s’avèrent utiles.', high:'Vous êtes curieux et imaginatif, friand d’idées stimulantes, de création et de découvertes.', str:'Curiosité intellectuelle et inventivité', tip:'Sortez légèrement de votre routine : un nouveau genre littéraire, un chemin différent ou une recette inédite par semaine.'},
    C:{name:'Caractère consciencieux', short:'Consc.', lo:'Spontané', hi:'Organisé', low:'Vous faites preuve de souplesse et de spontanéité. Les plannings et routines strictes peuvent vous peser.', mid:'Vous savez être méthodique quand les enjeux l’exigent, tout en restant décontracté le reste du temps.', high:'Vous êtes méthodique, digne de confiance, soucieux d’anticiper et d’achever ce que vous entreprenez.', str:'Rigueur et autodiscipline', tip:'Adoptez un rituel minimaliste : notez vos trois priorités absolues chaque matin.'},
    E:{name:'Extraversion', short:'Extra.', lo:'Réservé', hi:'Sociable', low:'Vous vous ressourcez dans le calme et privilégiez les échanges profonds en comité restreint.', mid:'Vous appréciez autant les moments partagés que les moments solitaires, selon le contexte.', high:'Le contact humain vous stimule, vous engagez la conversation facilement et appréciez d’être entouré.', str:'Énergie relationnelle et proactivité'},
    A:{name:'Agréabilité', short:'Agréab.', lo:'Direct', hi:'Chaleureux', low:'Vous vous montrez franc et autonome, faisant prévaloir les faits sur la sensibilité.', mid:'Vous faites preuve de gentillesse tout en sachant poser des limites lorsque c’est indispensable.', high:'Vous êtes attentif et chaleureux, sensible aux ressentis d’autrui et attaché à l’harmonie.', str:'Empathie et coopération', tip:'Avant de répliquer lors d’une discussion animée, posez une question sincère sur le point de vue adverse.'},
    S:{name:'Stabilité émotionnelle', short:'Stable', lo:'Sensible', hi:'Serein', low:'Vous ressentez les émotions vivement et pouvez vous inquiéter ou douter plus facilement.', mid:'Vous faites preuve d’un équilibre général, même si le stress peut ponctuellement vous ébranler.', high:'Vous conservez votre sang-froid sous tension et rebondissez sans tarder après un revers.', str:'Sérénité sous la pression', tip:'Consolidez votre assise avec les piliers du quotidien : sommeil réparateur, exercice physique et respirations lentes avant de réagir.'}
   },
   items:[
    {t:'Je suis le boute-en-train des soirées.', k:'E'}, /* CHECK: Mini-IPIP */
    {t:'Je compatis aux sentiments des autres.', k:'A'}, /* CHECK: Mini-IPIP */
    {t:'J’accomplis les corvées immédiatement.', k:'C'}, /* CHECK: Mini-IPIP */
    {t:'J’ai de fréquents sautes d’humeur.', k:'S', r:1}, /* CHECK: Mini-IPIP */
    {t:'J’ai une imagination débordante.', k:'O'}, /* CHECK: Mini-IPIP */
    {t:'Je ne parle pas beaucoup.', k:'E', r:1}, /* CHECK: Mini-IPIP */
    {t:'Je ne m’intéresse pas aux problèmes des autres.', k:'A', r:1}, /* CHECK: Mini-IPIP */
    {t:'J’oublie souvent de remettre les choses à leur place.', k:'C', r:1}, /* CHECK: Mini-IPIP */
    {t:'Je suis détendu la plupart du temps.', k:'S'}, /* CHECK: Mini-IPIP */
    {t:'Je ne m’intéresse pas aux idées abstraites.', k:'O', r:1}, /* CHECK: Mini-IPIP */
    {t:'Je parle à plein de gens différents pendant les fêtes.', k:'E'}, /* CHECK: Mini-IPIP */
    {t:'Je ressens les émotions des autres.', k:'A'}, /* CHECK: Mini-IPIP */
    {t:'J’aime l’ordre.', k:'C'}, /* CHECK: Mini-IPIP */
    {t:'Je me vexe ou m’énerve facilement.', k:'S', r:1}, /* CHECK: Mini-IPIP */
    {t:'J’ai du mal à comprendre les idées abstraites.', k:'O', r:1}, /* CHECK: Mini-IPIP */
    {t:'Je reste en retrait.', k:'E', r:1}, /* CHECK: Mini-IPIP */
    {t:'Je ne m’intéresse pas vraiment aux autres.', k:'A', r:1}, /* CHECK: Mini-IPIP */
    {t:'Je mets du désordre dans ce que je fais.', k:'C', r:1}, /* CHECK: Mini-IPIP */
    {t:'J’ai rarement le cafard.', k:'S'}, /* CHECK: Mini-IPIP */
    {t:'Je n’ai pas une grande imagination.', k:'O', r:1} /* CHECK: Mini-IPIP */
   ]},
  {t:'text', h:'Comment interpréter votre profil', body:`<p>Chaque trait est un <b>continuum</b>, non une étiquette fermée. Une faible extraversion n’est pas un défaut : elle s’accompagne fréquemment de concentration et de profondeur d’analyse. Une agréabilité marquée apporte une grande empathie, mais peut rendre difficile l’affirmation d’un refus.</p><p>Ces traits sont globalement stables à l’âge adulte, tout en évoluant lentement au gré de la vie. Les études de jumeaux révèlent qu’environ la moitié des variations interindividuelles dépend de l’hérédité, le reste provenant de l’expérience vécue.</p>`},
  {t:'quiz', q:'Un proche obtient un score faible en extraversion. Qu’est-ce que cela signifie le plus probablement ?', opts:['Qu’il est timide et malheureux','Qu’il recharge ses batteries seul et apprécie les petits groupes','Qu’il déteste les gens','Qu’il manque de confiance en lui'], a:1, why:'L’introversion concerne la source où l’on puise son énergie mentale, et non l’estime de soi ou l’aversion pour les autres.'},
  {t:'sum', points:['Le modèle des Big Five structure la personnalité selon cinq grands axes continus.','Chaque positionnement s’accompagne de qualités précieuses et de compromis.','Les traits restent relativement stables, mais se modulent lentement au fil de l’existence.']}
  ]},
/* ---------------- 2 ---------------- */
{ id:'p2', topic:'emotions', min:10, title:'Intelligence émotionnelle',
  takeaway:'L’intelligence émotionnelle commence par l’art de nommer précisément ce que l’on ressent. Plus l’analyse est fine, plus la gestion est aisée.',
  steps:[
  {t:'text', art:'wave', h:'Qu’est-ce que l’intelligence émotionnelle ?', body:`<p>Les psychologues Peter Salovey et John Mayer ont posé ce concept en 1990, avant que Daniel Goleman ne le popularise en 1995. C’est la faculté d’<b>observer, comprendre et réguler les émotions</b>, tant en soi que chez les autres.</p><p>Une approche classique la décompose en quatre volets : conscience de soi, empathie, maîtrise de soi et aisance relationnelle.</p>`},
  {t:'ex', kind:'survey', save:'ei', scale:'agree', time:'~2 min', sumLabel:'Intelligence émotionnelle', h:'Vos aptitudes émotionnelles',
   intro:'12 affirmations. Indiquez votre degré d’accord avec chacune.',
   note:'Il s’agit d’une grille de réflexion conçue pour ce cours d’après la structure en quatre piliers. Ce n’est pas un outil de diagnostic clinique.',
   scales:{
    aw:{name:'Conscience de soi', low:'Vos états intérieurs vous paraissent parfois indéchiffrables. Mettre des mots dessus est une compétence qui se développe.', mid:'Vous savez généralement ce qui vous anime, même si certaines humeurs vous prennent au dépourvu.', high:'Vous cernez vos ressentis avec clarté et comprenez comment ils orientent vos arbitrages.', str:'Perception fine de ses propres émotions', tip:'Trois fois par jour, arrêtez-vous un instant pour identifier votre ressenti par un qualificatif précis.'},
    em:{name:'Empathie', low:'Le ressenti d’autrui peut vous sembler nébuleux. Poser directement la question permet de lever le voile.', mid:'Vous captez souvent l’état d’esprit des autres, surtout de ceux qui vous sont chers.', high:'Vous comprenez intuitivement les gens, même lorsqu’ils dissimulent leurs émotions.', str:'Compréhension d’autrui', tip:'Lors d’un échange, reformulez l’émotion perçue : « Ça a dû être frustrant pour toi. »'},
    rg:{name:'Maîtrise de soi', low:'Des émotions violentes peuvent temporairement prendre le dessus. Marquer une pause avant toute réaction constitue un excellent réflexe.', mid:'Vous parvenez habituellement à vous apaiser, bien que certaines contrariétés s’attardent.', high:'Vous retrouvez rapidement votre sérénité et conservez votre assiette sous la pression.', str:'Calme face à l’adversité', tip:'Sous le coup de l’émotion, expirez lentement pendant une minute complète avant de formuler une réponse.'},
    so:{name:'Aisance relationnelle', low:'Les échanges délicats génèrent un malaise qui peut vous pousser à l’évitement.', mid:'Vous négociez la plupart des relations sans encombre, même si certaines discussions restent laborieuses.', high:'Vous pouvez marquer un désaccord sans dégrader le lien et savez réconforter ceux qui vous entourent.', str:'Gestion des relations et régulation des tensions', tip:'Expérimentez cette semaine une phrase sincère et posée : « Je me sens… lorsque… ».'}
   },
   items:[
    {t:'Je parviens généralement à nommer avec précision ce que je ressens.', k:'aw'},
    {t:'Je devine l’état émotionnel de quelqu’un même s’il n’en parle pas.', k:'em'},
    {t:'Sous la colère, je réussis à retrouver mon calme assez vite.', k:'rg'},
    {t:'Je peux exprimer un désaccord sans fragiliser la relation.', k:'so'},
    {t:'Je me sens parfois contrarié sans trop savoir pour quelle raison.', k:'aw', r:1},
    {t:'La réaction des gens me surprend souvent.', k:'em', r:1},
    {t:'Les idées noires ont tendance à me poursuivre longtemps.', k:'rg', r:1},
    {t:'J’arrive facilement à remonter le moral de mon entourage.', k:'so'},
    {t:'Je remarque l’impact de mon humeur sur mes prises de décision.', k:'aw'},
    {t:'On vient souvent se confier à moi à propos de soucis personnels.', k:'em'},
    {t:'Je garde la tête froide face à la pression.', k:'rg'},
    {t:'Je fuis les explications houleuses, même quand elles sont indispensables.', k:'so', r:1}
   ]},
  {t:'text', h:'L’impact du terme exact', body:`<p>La psychologue Lisa Feldman Barrett parle de <b>granularité émotionnelle</b> : l’aptitude à distinguer des ressentis voisins. Les données indiquent que nommer ses états affectifs avec justesse aide à mieux les apaiser.</p><div class="ex-box">« Je me sens mal » ne donne aucune prise d’action.<br>« Je me sens <b>déçu</b> » renvoie à une attente non comblée. « Je me sens <b>inquiet</b> » alerte sur un risque à venir.</div>`},
  {t:'ex', kind:'set', style:'plain', save:'emo', key:'emo', sumLabel:'Vocabulaire émotionnel : <b>{n}/{t}</b>', time:'~2 min', h:'Trouvez le terme adéquat', intro:'Lisez chaque cas et sélectionnez l’émotion qui y correspond le plus fidèlement.', items:[
    {q:'Vous avez fourni un travail acharné sur un projet, et un collègue s’en approprie tout le mérite devant l’équipe.', opts:['Triste','Rancunier','Fatigué','Surpris'], a:1, why:'Le ressentiment traduit la colère issue d’un préjudice ou d’une injustice. Le nommer cible le cœur du sujet : l’équité.'},
    {q:'Vous passez un entretien décisif demain et vous ne cessez de relire vos fiches.', opts:['En colère','Désabusé','Anxieux','Coupable'], a:2, why:'L’anxiété est une appréhension tournée vers un péril futur. Elle conduit fréquemment à sur-vérifier et sur-préparer.'},
    {q:'Vous avez adressé une parole blessante à un ami et vous ne pouvez vous empêcher d’y repenser.', opts:['Coupable','Jaloux','Fier','Seul'], a:0, why:'La culpabilité découle d’une faute que l’on s’impute. Elle pousse à corriger le tir, notamment en formulant des excuses.'},
    {q:'Un ami vous annonce un grand succès, et vous ressentez au fond de vous l’envie d’avoir vécu cela à sa place.', opts:['Joyeux','Serein','Envieux','Craintif'], a:2, why:'L’envie consiste à désirer ce dont bénéficie un autre. Émotion très humaine, elle permet de clarifier ses propres ambitions.'},
    {q:'Vous venez enfin à bout d’un chantier stressant et interminable.', opts:['Soulagé','Gêné','Isolé','Nostalgique'], a:0, why:'Le soulagement est la détente corporelle et mentale qui s’installe dès qu’une menace ou un fardeau disparaît.'},
    {q:'Vous feuilletez de vieux albums photo de vos années d’école.', opts:['Envieux','Nostalgique','Anxieux','Rancunier'], a:1, why:'La nostalgie associe la douceur d’un souvenir au pincement du temps révolu.'}]},
  {t:'tip', h:'Enrichir son registre affectif', list:['Quand vous vous sentez « pas bien », interrogez-vous : tristesse, colère, angoisse, honte ou épuisement ?','Allez un cran plus loin : de la colère, déclinez en contrariété, amertume ou frustration.','Détectez l’appel sous-jacent : repos, assistance, justice ou sécurité ?']},
  {t:'sum', points:['L’intelligence émotionnelle consiste à décoder, comprendre et gérer les états affectifs.','Elle réunit quatre sphères : conscience de soi, empathie, régulation et habiletés sociales.','Des termes affectifs précis rendent les émotions plus faciles à traverser.']}
  ]},
/* ---------------- 3 ---------------- */
{ id:'p3', topic:'emotions', min:10, title:'Stress et mécanismes d’adaptation',
  takeaway:'Le stress ne tient pas qu’aux circonstances, mais à l’évaluation que vous en faites. Planifier, chercher du soutien et recadrer aident sur la durée ; ruminer alimente la tension.',
  steps:[
  {t:'text', art:'focus', h:'Ce que provoque le stress', body:`<p>Face à une menace, l’organisme se mobilise pour <b>combattre ou fuir</b> : accélération cardiaque, crispation musculaire, champ de vision focalisé. Utile pour survivre en milieu hostile, cette mécanique est peu adaptée aux délais professionnels ou aux disputes modernes.</p><p>Les psychologues Richard Lazarus et Susan Folkman ont montré que le stress dépend de l’<b>évaluation cognitive</b> : la dangerosité perçue de l’événement face aux ressources dont on dispose pour y faire face.</p>`},
  {t:'ex', kind:'survey', save:'coping', scale:'freq', time:'~2 min', sumLabel:'Styles d’adaptation', h:'Comment réagissez-vous ?', resultH:'Votre profil de réaction face au stress',
   intro:'15 affirmations sur votre façon d’encaisser le stress. Pensez à vos réactions récentes face aux difficultés.', stem:'Quand survient un coup dur, j’ai tendance à…',
   note:'Questionnaire de réflexion élaboré pour ce cours à partir des stratégies de coping documentées. Ce n’est pas un test clinique.',
   scales:{
    plan:{name:'Résolution active', low:'Vous démarrez rarement par un plan d’action. Séquencer une tâche la rend immédiatement plus accessible.', mid:'Vous affrontez parfois les soucis de façon directe.', high:'Vous passez à l’offensive : méthode, collecte d’informations et traitement méthodique du problème.', str:'Approche structurée des obstacles', tip:'Sous le stress, couchez le problème sur papier et choisissez une micro-action concrète.'},
    support:{name:'Recherche de soutien', low:'Vous avez coutume de porter vos soucis seul. Partager allège pourtant la charge.', mid:'Vous sollicitez ponctuellement un proche quand la situation se corse.', high:'Vous faites spontanément appel à des personnes de confiance pour trouver aide et écoute.', str:'Recours naturel au soutien relationnel', tip:'Identifiez une personne de confiance à joindre en cas de coup dur et faites-lui-en part.'},
    reframe:{name:'Recadrage cognitif', low:'Vous peinez à regarder une situation anxiogène sous un angle favorable.', mid:'Vous réussissez par moments à prendre de la hauteur.', high:'Vous traquez les opportunités d’apprentissage, le sens caché et la vue d’ensemble.', str:'Aptitude à prendre du recul', tip:'Demandez-vous : quelle importance cela aura-t-il dans douze mois ? Que puis-je en tirer ?'},
    avoid:{name:'Fuite et déni', inv:1, low:'Vous fuyez rarement devant l’adversité, ce qui vous aide à régler les dossiers vite.', mid:'Il vous arrive d’atermoyer ou de vous changer les idées. Une pause est saine ; esquiver durablement aggrave la donne.', high:'Vous cherchez l’échappatoire ou remettez au lendemain. Cela soulage sur le moment mais laisse grossir l’obstacle.', tip:'Accordez-vous une vraie pause minutée, puis revenez au travail à l’heure dite.'},
    rum:{name:'Rumination', inv:1, low:'Vous vous enfermez rarement dans des cercles vicieux de pensées.', mid:'Vous repassez parfois le passé en boucle ou redoutez le pire.', high:'Vous ressassez volontiers les incidents ou imaginez les scénarios catastrophes, ce qui alimente l’anxiété.', tip:'Dès que le disque raye, basculez sur l’action : « Quel geste utile puis-je poser maintenant ? »'}
   },
   items:[
    {t:'bâtir un plan et poser le premier geste.', k:'plan'},
    {t:'en parler à un proche en qui j’ai toute confiance.', k:'support'},
    {t:'dégager ce que cette mésaventure peut m’apprendre.', k:'reframe'},
    {t:'faire comme si cela n’existait pas.', k:'avoid'},
    {t:'rejouer la scène sans cesse dans ma tête.', k:'rum'},
    {t:'chercher des données concrètes pour régler la situation.', k:'plan'},
    {t:'solliciter un avis extérieur ou de l’aide.', k:'support'},
    {t:'me rappeler que tout ceci n’aura plus grande importance dans un an.', k:'reframe'},
    {t:'me réfugier sur mon téléphone, la nourriture ou un écran.', k:'avoid'},
    {t:'envisager d’emblée la pire issue possible.', k:'rum'},
    {t:'décomposer la difficulté en petites étapes digestes.', k:'plan'},
    {t:'confier mes tourments à mon entourage intime.', k:'support'},
    {t:'m’efforcer de regarder la scène avec un regard neuf.', k:'reframe'},
    {t:'différer le moment de m’y confronter.', k:'avoid'},
    {t:'me demander en boucle pourquoi cela n’arrive qu’à moi.', k:'rum'}
   ]},
  {t:'text', h:'Quelles solutions s’avèrent payantes ?', body:`<p>Aucun procédé n’est souverain en toute circonstance. Une distraction temporaire permet de reprendre son souffle, et certains impondérables ne peuvent être réparés.</p><p>Sur le long cours, les données relient <b>résolution méthodique, recours aux proches et recadrage</b> à une meilleure santé mentale. La chercheuse Susan Nolen-Hoeksema a mis en évidence que la <b>rumination</b> prolonge les épisodes d’humeur sombre.</p>`},
  {t:'ex', kind:'set', style:'plain', key:'reframe', sumLabel:'Exercice de recadrage : <b>{n}/{t}</b>', time:'~1 min', h:'Entraînez-vous au recadrage', intro:'Déterminez la formulation la plus rationnelle et constructive.', items:[
    {q:'Vous découvrez une erreur dans un document qu’a déjà parcouru votre responsable.', opts:['Je gâche absolument tout ce que je touche.','C’est une coquille. Je la rectifie et je prévois un contrôle de plus à l’avenir.','Ça n’a aucune espèce d’importance.'], a:1, why:'Elle reconnaît la réalité sans dramatiser ni fuir, et oriente directement vers la solution.'},
    {q:'Un ami ne donne pas suite à votre texto depuis deux jours.', opts:['Il m’en veut terriblement.','Il doit être sous l’eau. Je le relancerai plus tard.','De toute façon, je m’en moque.'], a:1, why:'Elle examine des hypothèses plausibles sans sauter sur le pire cas de figure.'},
    {q:'Un poste convoité vient de vous passer sous le nez.', opts:['Je ne vaux rien sur le marché du travail.','C’est dur à encaisser. Quels enseignements pour ma prochaine candidature ?','Cette boîte est incompétente.'], a:1, why:'Elle accueille le dépit tout en le transformant en marchepied pour la suite.'}]},
  {t:'tip', h:'Réinitialisation anti-stress en 3 minutes', list:['Prolongez l’expiration par rapport à l’inspiration durant 60 secondes.','Formulez l’émotion et son facteur déclencheur en une phrase unique.','Interrogez-vous : qu’est-ce qui dépend de mon action immédiate ?','Sélectionnez un acte minime et accomplissez-le sans attendre.']},
  {t:'sum', points:['Le stress découle du regard porté sur la menace et des ressources estimées pour la surmonter.','Planifier, échanger et relativiser sont les leviers les plus bénéfiques au long cours.','Une courte diversion détend ; fuir indéfiniment ou ressasser entretient l’anxiété.']}
  ]},
/* ---------------- 4 ---------------- */
{ id:'p4', topic:'thinking', min:10, title:'Style de pensée : intuition et analyse',
  takeaway:'L’intuition agit vite et fait souvent mouche dans les contextes familiers. L’analyse opère plus lentement pour éviter les leurres. L’intelligence consiste à savoir quand alterner.',
  steps:[
  {t:'text', art:'switch', h:'Deux vitesses de pensée', body:`<p>Le chercheur Daniel Kahneman met en lumière deux régimes intellectuels. Le <b>Système 1</b> fonctionne en pilote automatique : rapide, implicite, spontané. Le <b>Système 2</b> est laborieux : lent, méthodique, consommateur d’énergie.</p><p>Les deux nous sont indispensables. L’instinct brille sur les terrains connus ; le calcul réfléchi nous sauve dès qu’un sujet n’est simple qu’en apparence.</p>`},
  {t:'ex', kind:'set', style:'plain', save:'crt', key:'crt', sumLabel:'Énigmes réflexives : <b>{n}/{t}</b>', time:'~3 min', h:'Petits problèmes à piège', intro:'Cinq casse-têtes conçus sur le modèle du Test de Réflexion Cognitive de Shane Frederick. La première idée qui surgit est souvent un leurre.', items:[
    {q:'Un café et un biscuit coûtent au total 3,30 $. Le café coûte 3,00 $ de plus que le biscuit. Quel est le prix du biscuit ?', opts:['0,30 $','0,15 $','0,10 $','0,20 $'], a:1, lure:0, why:'Passez votre premier réflexe au crible : si le biscuit valait 0,30 $, le café vaudrait 3,30 $, amenant le panier à 3,60 $. C’est faux. La bonne réponse : le biscuit est à 0,15 $ et le café à 3,15 $, soit exactement 3,00 $ d’écart pour un total de 3,30 $.'},
    {q:'4 imprimantes sortent 4 pages en 4 minutes. En combien de temps 50 imprimantes sortiront-elles 50 pages ?', opts:['50 minutes','4 minutes','12,5 minutes','1 minute'], a:1, lure:0, why:'Une imprimante traite une page en 4 minutes. 50 machines traitent 50 pages simultanément en ces mêmes 4 minutes.'},
    {q:'Des nénuphars sur un étang doublent de surface chaque jour. Il faut 30 jours pour recouvrir l’étang tout entier. Combien de temps a-t-il fallu pour en couvrir la moitié ?', opts:['15 jours','29 jours','20 jours','28 jours'], a:1, lure:0, why:'Le doublement quotidien implique que la surface était à moitié couverte la veille de l’invasion complète, soit au 29e jour.'},
    {q:'Au cours d’un cross, vous dépassez le concurrent classé en deuxième position. Quelle place occupez-vous désormais ?', opts:['Premier','Deuxième','Troisième','Ça dépend'], a:1, lure:0, why:'Vous avez ravi la place du deuxième coureur : vous êtes donc vous-même deuxième.'},
    {q:'Anna se classe 15e plus rapide et 15e plus lente d’une course. Combien de participants ont concouru ?', opts:['30','29','31','15'], a:1, lure:0, why:'14 athlètes devant elle, 14 derrière, plus Anna en personne : cela fait 29 coureurs.'}]},
  {t:'text', h:'Pourquoi l’évidence trompeuse séduit', body:`<p>Le Système 1 livre sur-le-champ une solution qui <b>semble</b> s’imposer d’elle-même. Le Système 2 ne peut la passer en revue que si nous décelons un signal d’alerte.</p><p>Ces énigmes quantifient la propension à réfréner son élan : la <b>réflexion cognitive</b>. C’est une habitude qui s’acquiert à force de se demander : « Attends… est-ce si évident ? »</p>`},
  {t:'ex', kind:'survey', save:'think', scale:'agree', time:'~1 min', sumLabel:'Style de pensée', h:'Comment aimez-vous raisonner ?', resultH:'Votre profil de raisonnement',
   intro:'8 affirmations sur votre rapport aux données et votre processus de décision.',
   note:'Questionnaire de réflexion inspiré des travaux sur l’intuition et le raisonnement logique. Les deux styles ont chacun leur force.',
   scales:{
    an:{name:'Pensée analytique', low:'Vous fuyez les longues analyses. Un pense-bête simplifié vous prémunira des erreurs de jugement.', mid:'Vous analysez avec minutie lorsque les retombées sont considérables.', high:'Vous aimez décortiquer les dossiers, peser chaque argument et vérifier les sources.', str:'Examen rigoureux et méthodique', tip:'Pour tout arbitrage lourd, dressez un tableau comparatif de deux options avec avantages et inconvénients.'},
    in:{name:'Pensée intuitive', low:'Vous accordez peu de crédit aux pressentiments et privilégiez les preuves tangibles.', mid:'Vous écoutez votre instinct en terrain familier et recourez au contrôle dans l’inconnu.', high:'Vous vous fiez aux premières impressions et au ressenti instinctif pour décider vite.', str:'Jugement intuitif et instantané'}
   },
   items:[
    {t:'J’aime disséquer les problèmes avant de poser un choix.', k:'an'},
    {t:'Je me fie d’ordinaire à mes premières impressions.', k:'in'},
    {t:'J’apprécie les défis qui demandent un gros effort d’analyse.', k:'an'},
    {t:'Je tranche souvent au feeling face aux dilemmes.', k:'in'},
    {t:'J’examine les preuves matérielles avant d’accorder ma confiance.', k:'an'},
    {t:'Mes intuitions se révèlent exactes la plupart du temps.', k:'in'},
    {t:'Je préfère confronter les options jusque dans le détail.', k:'an'},
    {t:'Je ressens la solution idéale avant de savoir l’argumenter.', k:'in'}
   ]},
  {t:'tip', h:'Quand solliciter le Système 2', list:['La décision est lourde de conséquences ou difficilement réversible.','Le contexte vous est totalement inédit.','La solution paraît limpide, mais un interlocuteur la conteste.','L’enjeu touche à des statistiques, des probabilités ou des investissements financiers.']},
  {t:'sum', points:['Le Système 1 est spontané et instinctif ; le Système 2 est progressif et calculateur.','Les conclusions faciles sont parfois fausses ; la réflexion critique permet de les déjouer.','Un esprit affûté exploite l’instinct dans la routine et l’analyse face à l’inconnu.']}
  ]},
/* ---------------- 5 ---------------- */
{ id:'p5', topic:'thinking', min:10, title:'Décisions : risque, pertes et patience',
  takeaway:'La plupart des gens éprouvent plus vivement une perte qu’un gain comparable et préfèrent une gratification immédiate. Se connaître permet de décider en toute lucidité.',
  steps:[
  {t:'text', art:'balance', h:'Comment nous arbitrons sous l’incertitude', body:`<p>L’économie classique postulait que l’être humain évalue froidement les probabilités et les bénéfices. En 1979, Daniel Kahneman et Amos Tversky ont bouleversé cette idée avec leur <b>théorie des perspectives</b>, prouvant que les choix réels suivent une tout autre logique.</p><p>Dans ce volet, vous allez procéder à des arbitrages rapides. Aucune réponse n’est fautive : elles esquissent votre tempérament.</p>`},
  {t:'ex', kind:'choices', save:'risk', time:'~2 min', sumLabel:'Style de décision', h:'Faites vos choix', resultH:'Votre profil décisionnel',
   intro:'15 dilemmes financiers virtuels. Choisissez ce que vous feriez en situation réelle.',
   note:'Adapté des protocoles traditionnels de l’économie comportementale. Vos résultats traduisent vos choix au cours de ce test spécifique.',
   scales:{
    risk:{name:'Tolérance au risque', lo:'Prudent', hi:'Audacieux', low:'Vous optez pour le gain garanti, quand bien même un pari offrirait une espérance supérieure.', mid:'Vous tentez votre chance dès lors que les probabilités deviennent séduisantes.', high:'Le risque ne vous rebute pas et vous ciblez volontiers les gains substantiels.', str:'Disposition à prendre des risques calculés'},
    loss:{name:'Sensibilité aux pertes', lo:'Averse aux pertes', hi:'Tolérant aux pertes', low:'Les pertes vous heurtent durement ; il vous faut l’espoir d’un gros profit pour accepter l’aléa. C’est très fréquent.', mid:'Vous acceptez une éventuelle déconvenue si la contrepartie positive est manifeste.', high:'L’éventualité d’une perte vous effraie peu dès lors que la partie est équilibrée.', tip:'Quand la peur d’échouer vous paralyse, mettez côte à côte le gain et la perte plausibles.'},
    patience:{name:'Patience temporelle', lo:'Immédiat', hi:'Différé', low:'Vous accordez une prime démesurée au présent, quitte à négliger des intérêts futurs plus généreux.', mid:'Vous différez la récompense dès lors que la plus-value en vaut l’effort.', high:'Vous patientez sans mal afin de récolter un résultat bien supérieur par la suite.', str:'Endurance pour les projets au long cours', tip:'Donnez corps aux rétributions lointaines : visualisez précisément les bénéfices qu’apportera ce capital différé.'}
   },
   items:[
    {k:'risk', a:'Recevoir 20 $ à coup sûr', b:'Pile ou face : 100 $ ou rien'},
    {k:'risk', a:'Recevoir 35 $ à coup sûr', b:'Pile ou face : 100 $ ou rien'},
    {k:'risk', a:'Recevoir 50 $ à coup sûr', b:'Pile ou face : 100 $ ou rien'},
    {k:'risk', a:'Recevoir 65 $ à coup sûr', b:'Pile ou face : 100 $ ou rien'},
    {k:'risk', a:'Recevoir 80 $ à coup sûr', b:'Pile ou face : 100 $ ou rien'},
    {k:'loss', q:'Accepteriez-vous ce tirage à pile ou face ?', a:'Non, je passe', b:'Oui : pile vous gagnez 60 $, face vous perdez 50 $'},
    {k:'loss', q:'Accepteriez-vous ce tirage à pile ou face ?', a:'Non, je passe', b:'Oui : pile vous gagnez 80 $, face vous perdez 50 $'},
    {k:'loss', q:'Accepteriez-vous ce tirage à pile ou face ?', a:'Non, je passe', b:'Oui : pile vous gagnez 100 $, face vous perdez 50 $'},
    {k:'loss', q:'Accepteriez-vous ce tirage à pile ou face ?', a:'Non, je passe', b:'Oui : pile vous gagnez 150 $, face vous perdez 50 $'},
    {k:'loss', q:'Accepteriez-vous ce tirage à pile ou face ?', a:'Non, je passe', b:'Oui : pile vous gagnez 200 $, face vous perdez 50 $'},
    {k:'patience', a:'100 $ aujourd’hui', b:'105 $ dans 3 mois'},
    {k:'patience', a:'100 $ aujourd’hui', b:'115 $ dans 3 mois'},
    {k:'patience', a:'100 $ aujourd’hui', b:'130 $ dans 3 mois'},
    {k:'patience', a:'100 $ aujourd’hui', b:'150 $ dans 3 mois'},
    {k:'patience', a:'100 $ aujourd’hui', b:'200 $ dans 3 mois'}
   ]},
  {t:'text', h:'Les pertes font deux fois plus mal', body:`<p>Un des enseignements phares de Kahneman et Tversky est l’<b>aversion à la perte</b> : égarer 50 $ provoque une douleur psychologique à peu près deux fois plus vive que le plaisir d’empocher 50 $. C’est la raison pour laquelle un tirage équilibré est rejeté tant que l’espérance de gain ne double pas le risque consenti.</p><p>Cette aversion prévient l’inconscience, mais elle nous piège parfois dans un travail pénible, un mauvais investissement ou des schémas obsolètes.</p>`},
  {t:'text', h:'Tout de suite ou plus tard', body:`<p>Les individus déprécient également les récompenses au fur et à mesure qu’elles s’éloignent dans le temps. C’est la <b>dépréciation temporelle</b> (ou actualisation hyperbolique). Privilégier systématiquement le court terme complique l’épargne, l’effort intellectuel et l’hygiène de vie.</p><p>La patience se cultive : matérialisez l’objectif futur, chassez les tentations immédiates et mettez en place des automatismes, tels que des virements programmés.</p>`},
  {t:'quiz', q:'Pourquoi tant de gens refusent-ils le pari « gagner 60 $ ou perdre 50 $ », bien que mathématiquement avantageux ?', opts:['Ils ne savent pas calculer','Les pertes blessent davantage que les gains équivalents ne réjouissent','Les pièces de monnaie sont truquées','Chacun fuit absolument tout danger'], a:1, why:'C’est le mécanisme d’aversion à la perte : le spectre de perdre 50 $ pèse plus lourd dans la balance émotionnelle que l’attrait de remporter 60 $.'},
  {t:'sum', points:['La tolérance au risque reflète le degré d’aléa accepté dans l’espoir d’un profit supérieur.','Perdre fait en moyenne deux fois plus souffrir que gagner n’apporte de satisfaction.','Les bénéfices semblent dérisoires à mesure qu’ils s’éloignent ; rendre le futur palpable soutient la persévérance.']}
  ]},
/* ---------------- 6 ---------------- */
{ id:'p6', topic:'motivation', min:12, title:'Motivation et valeurs',
  takeaway:'Vous donnez le meilleur de vous-même quand trois besoins sont comblés : l’autonomie, la compétence et le lien social. Vos valeurs dictent l’usage de cette énergie.',
  steps:[
  {t:'text', art:'compass', h:'Les moteurs de l’action', body:`<p>Edward Deci et Richard Ryan ont posé les bases de la <b>théorie de l’autodétermination</b>. Elle montre que l’être humain s’épanouit pleinement lorsque trois besoins psychologiques essentiels sont comblés :</p><ul><li><b>Autonomie :</b> sentir que l’on est l’auteur de ses propres actes</li><li><b>Compétence :</b> se vivre efficace, habile et en progression continue</li><li><b>Affiliation sociale :</b> se savoir connecté et attaché à son entourage</li></ul>`},
  {t:'ex', kind:'survey', save:'sdt', scale:'agree', time:'~2 min', sumLabel:'Besoins psychologiques', h:'Vos besoins sont-ils satisfaits ?', resultH:'Le bilan de vos besoins actuels',
   intro:'9 affirmations relatives à votre quotidien ces dernières semaines.',
   note:'Auto-évaluation inspirée de la théorie de l’autodétermination conçue pour ce cours. Elle reflète votre vécu récent et non une disposition figée.',
   scales:{
    au:{name:'Autonomie', low:'Vous avez fréquemment le sentiment d’agir sous la contrainte. Aménager de petites marges de manœuvre redonnera du contrôle.', mid:'Vous jouissez d’une certaine autonomie, sans qu’elle s’étende à tous les pans de votre vie.', high:'Vous sentez que vos journées s’alignent avec vos volontés profondes.', str:'Sentiment prononcé de liberté d’action', tip:'Identifiez cette semaine un domaine, même minime, sur lequel vous exercerez un choix strictement personnel.'},
    co:{name:'Compétence', low:'Il vous arrive de douter de votre valeur ces temps-ci. Des objectifs accessibles et ciblés restaureront votre assurance.', mid:'Vous vous trouvez efficace dans certains domaines, plus hésitant ailleurs.', high:'Vous maîtrisez vos activités et vous voyez grandir en savoir-faire.', str:'Confiance en vos capacités', tip:'Assignez-vous une tâche claire à finaliser en une journée et appréciez le pas franchi.'},
    re:{name:'Affiliation', low:'Vous vous sentez quelque peu isolé ces derniers temps. Un échange authentique peut rétablir le contact.', mid:'Vous comptez des liens solides, même si vous aimeriez davantage d’intimité.', high:'Vous êtes bien entouré et certain de pouvoir vous appuyer sur vos proches.', str:'Attaches relationnelles solides et bienveillantes', tip:'Prenez contact avec une connaissance cette semaine pour le seul plaisir de converser, sans aucun prétexte.'}
   },
   items:[
    {t:'Je me sens libre d’organiser mon travail ou mes études à ma convenance.', k:'au'},
    {t:'Je me sens capable et à la hauteur dans la plupart de mes occupations.', k:'co'},
    {t:'Je me sens profondément proche de ceux qui m’entourent.', k:'re'},
    {t:'J’agis fréquemment uniquement par obligation extérieure.', k:'au', r:1},
    {t:'J’ai souvent l’impression de ne pas être à la hauteur.', k:'co', r:1},
    {t:'Il m’arrive souvent d’éprouver de la solitude, même au milieu des autres.', k:'re', r:1},
    {t:'Mes journées reflètent ce qui m’importe véritablement.', k:'au'},
    {t:'J’ai récemment réussi ou assimilé quelque chose dont je retire de la fierté.', k:'co'},
    {t:'Je dispose de personnes sur qui compter quand j’ai besoin d’un coup de main.', k:'re'}
   ]},
  {t:'text', h:'Les valeurs : votre boussole intérieure', body:`<p>Le chercheur Shalom Schwartz s’est penché sur les principes de vie au sein de multiples nations pour dégager <b>dix valeurs cardinales</b> partagées par toutes les sociétés. Chacun d’entre nous s’y réfère, mais selon une hiérarchie éminemment singulière.</p><p>Certains idéaux s’opposent naturellement : <b>la liberté et l’inédit</b> contre <b>la préservation et la stabilité</b>, <b>la réussite individuelle</b> contre <b>l’attention bienveillante portée aux autres</b>.</p>`},
  {t:'ex', kind:'cardsort', save:'values', time:'~2 min', sumLabel:'Valeurs cardinales', h:'Clarifiez votre échelle de valeurs', intro:'Désignez les trois valeurs qui priment pour vous, puis les deux qui comptent le moins.',
   values:[
    {id:'sd', name:'Autonomie', desc:'Liberté de créer, d’explorer et de tracer sa propre voie'},
    {id:'st', name:'Stimulation', desc:'Recherche d’enthousiasme, de défis et d’expériences inédites'},
    {id:'he', name:'Hédonisme', desc:'Recherche du plaisir personnel et de la joie de vivre'},
    {id:'ac', name:'Accomplissement', desc:'Succès personnel et démonstration éclatante de ses compétences'},
    {id:'po', name:'Pouvoir', desc:'Statut social, autorité et maîtrise des ressources'},
    {id:'se', name:'Sécurité', desc:'Protection, sérénité collective et équilibre durable'},
    {id:'cf', name:'Conformité', desc:'Respect scrupuleux des normes et des engagements collectifs'},
    {id:'tr', name:'Tradition', desc:'Attachement aux coutumes transmises, aux repères et aux croyances'},
    {id:'be', name:'Bienveillance', desc:'Dévouement pour le bien-être de ses proches'},
    {id:'un', name:'Universalisme', desc:'Équité, tolérance, harmonie sociale et protection de la nature'}
   ],
   axes:[
    {a:['sd','st','he'], b:['se','cf','tr'], aTxt:'Vous tendez vers l’<b>ouverture au changement</b> : l’indépendance, la surprise et l’audace l’emportent sur le confort du prévisible.', bTxt:'Vous tendez vers la <b>continuité</b> : la solidité, les règles établies et l’ordre importent plus que les bouleversements.', eq:'Vous maintenez une parité entre <b>autonomie d’action et stabilité</b>, sans domination de l’une sur l’autre.'},
    {a:['ac','po'], b:['be','un'], aTxt:'Vous privilégiez l’<b>affirmation de soi</b> : le rayonnement, l’impact et l’ascendant individuel constituent vos moteurs clés.', bTxt:'Vous privilégiez le <b>dépassement de soi</b> : la compassion, le dévouement et l’altruisme orientent prioritairement vos actes.', eq:'Vous combinez harmonieusement <b>ambition personnelle et considération d’autrui</b>.'}
   ]},
  {t:'tip', h:'Aligner ses actes et ses valeurs', list:['Examinez votre trio de tête : laquelle de ces valeurs a été la plus délaissée ces derniers jours ?','Glissez au cours de la semaine à venir une action délibérée en harmonie avec elle.','Face à un dilemme ardu, posez-vous la question : quel scénario sert le mieux mes principes clés ?']},
  {t:'sum', points:['L’autonomie, le sentiment de compétence et l’affiliation sociale représentent nos besoins vitaux.','Dix grands idéaux transcendent les sociétés humaines selon des priorités qui vous appartiennent.','Certaines valeurs entrent en tension mutuelle ; vos choix révèlent vos arbitrages fondamentaux.']}
  ]},
/* ---------------- 7 ---------------- */
{ id:'p7', topic:'portrait', min:5, title:'Votre profil de pensée',
  takeaway:'Un profil constitue une photographie instantanée, non une sentence immuable. Refaites l’exercice dans quelques mois pour mesurer le chemin parcouru.',
  steps:[
  {t:'text', art:'radar', h:'La vue d’ensemble', body:`<p>Vous avez fait le tour de vos mécanismes de personnalité, émotions, résistance au stress, modes de réflexion, logiques décisionnelles, besoins et valeurs. Synthétisons à présent l’ensemble dans votre profil de pensée global.</p><p>En le découvrant, gardez ceci en tête : il s’agit de votre photographie à date, nullement d’un carcan figé à jamais.</p>`},
  {t:'portrait'},
  {t:'tip', h:'Tirer parti de vos résultats', list:['Sélectionnez un point fort et appuyez-vous dessus sciemment cette semaine.','Retenez un axe d’amélioration et testez une parade concrète pendant sept jours.','Présentez ce diagnostic à un proche qui vous connaît intimement : s’y retrouve-t-il ?','Renouvelez les tests d’ici trois mois pour apprécier vos mouvements intérieurs.']}
  ]}
]
};