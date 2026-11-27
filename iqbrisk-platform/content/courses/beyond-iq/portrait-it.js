// portrait-it.js
window.COURSE = {
id: 'portrait-v1', lang: 'it',
title: 'Oltre il QI: Il tuo <em>Profilo di Pensiero</em>',
sub: 'Il QI indica con quale efficacia risolvi problemi astratti. Questo corso illustra come pensi: personalità, emozioni, stile di ragionamento e decisioni. Un test con basi scientifiche per ogni lezione e il tuo profilo di pensiero completo al termine.',
topics: [
  {id:'personality', name:'Personalità', c:'#6D3DF2', bg:'linear-gradient(135deg,#7B4DF5,#5A2FD6)'},
  {id:'emotions', name:'Emozioni e stress', c:'#D9466F', bg:'linear-gradient(135deg,#F2668B,#D23D67)'},
  {id:'thinking', name:'Pensiero e decisioni', c:'#4B5BF0', bg:'linear-gradient(135deg,#5B6BF5,#3E46D6)'},
  {id:'motivation', name:'Motivazione e valori', c:'#0FA88B', bg:'linear-gradient(135deg,#25D0AE,#0E9E83)'},
  {id:'portrait', name:'Il tuo profilo', c:'#6D3DF2', bg:'linear-gradient(115deg,#6D3DF2,#17C3A2)'}
],
ui: {
  course:'Corso', nLessons:'{n} lezioni', minutes:'~{n} min', level:'Nessuna risposta giusta o sbagliata', progress:'{n}/{t} completate',
  startCourse:'Inizia il corso', continueL:'Continua: lezione {n}', reviewCourse:'Rivedi il corso', youLearn:'Cosa comprenderà il tuo profilo', lessonsH:'Lezioni',
  minShort:'{n} min', completed:'Completato', upNext:'Prossima lezione', reset:'Azzera progressi e profilo', close:'Chiudi',
  cont:'Continua', finish:'Completa la lezione', skip:'Salta questo esercizio', start:'Inizia', check:'Verifica', tryAgain:'Ripeti il test', done:'Fatto', back:'← Indietro',
  nextQ:'Prossima domanda', seeResult:'Vedi il risultato', hint:'Mostra un indizio', nextStep:'Passaggio successivo',
  tryToday:'Mettilo in pratica oggi', quickCheck:'Verifica rapida', keyPoints:'Punti chiave', recap:'Cosa hai imparato', exercise:'Test',
  right:'Esatto!', notQuite:'Non proprio', yourResult:'Il tuo risultato', yourScore:'Il tuo punteggio', qOf:'{n} di {t}',
  setPerfect:'Risultato eccellente.', setGood:'Buon risultato. Leggi le spiegazioni per gli errori commessi.', setLow:'Questi quesiti sono insidiosi. Le spiegazioni mostrano a cosa prestare attenzione.',
  lessonN:'Lezione {n}', lessonDone:'Lezione completata!', courseDone:'Il tuo profilo di pensiero è pronto!', courseDoneTxt:'Puoi tornarci quando vuoi dalla pagina principale del corso e ripetere qualunque test per aggiornarlo.',
  yourResults:'Salvati nel tuo profilo', quizScore:'Verifiche rapide', remember:'Ricorda', nextLesson:'Successiva: lezione {n}', backCourse:'Torna al corso',
  scales:{
    acc:['Molto inaccurata','Abbastanza inaccurata','Né accurata né inaccurata','Abbastanza accurata','Molto accurata'],
    agree:['Fortemente in disaccordo','In disaccordo','Neutrale','D\'accordo','Fortemente d\'accordo'],
    freq:['Mai','Raramente','A volte','Spesso','Quasi sempre']
  },
  nStatements:'{n} affermazioni · circa {m} min', yourProfile:'Il tuo profilo', savedToPortrait:'salvato',
  scaleNote:'I punteggi mostrano dove ti collochi su una scala da 0 a 100. Non rappresentano un confronto con altre persone.',
  bands:{low:'Basso', mid:'Medio', high:'Alto'}, whichPick:'Quale sceglieresti?',
  pickTop:'Scegli i 3 valori che contano di più per te', pickLow:'Ora scegli i 2 che contano di meno', chosenOf:'Scelti: {n} di {t}',
  topValues:'I tuoi valori principali', lowValues:'Valori per te meno prioritari', valueAxes:'Cosa rivela su di te',
  myPortrait:'Il mio profilo di pensiero', portraitFilled:'{n} di {t} sezioni compilate', openLesson:'Apri la lezione'
},
portrait: {
  kicker:'Oltre il QI', h:'Il tuo <em>profilo</em> di pensiero', sub:'Elaborato in base alle tue risposte del {d}. {n} di {t} sezioni compilate.',
  empty:'Completa la lezione {n} per compilare questa sezione.',
  strengthsH:'I tuoi punti di forza', growthH:'Spunti di crescita',
  disclaimer:'Questo profilo è un\'autovalutazione a scopo formativo. La sezione sulla personalità impiega il Mini-IPIP, un questionario scientifico aperto. Le altre sezioni utilizzano questionari di autoriflessione creati per questo percorso; non si tratta di strumenti diagnostici clinici validati. Nulla di quanto riportato costituisce una diagnosi. Per qualsiasi dubbio o disagio emotivo, rivolgiti a un professionista qualificato.',
  sections:[
    {save:'big5', type:'radar', topic:'personality', title:'Tratti di personalità'},
    {save:'ei', type:'bars', topic:'emotions', title:'Intelligenza emotiva'},
    {save:'emo', type:'score', topic:'emotions', title:'Vocabolario emotivo', label:'Parole emotive precise', high:'Sai dare un nome esatto alle emozioni. Questo ti aiuta a comprenderle e a gestirle con lucidità.', mid:'Trovi spesso la parola giusta. Continua ad ampliare il tuo vocabolario emotivo.', low:'Prova a definire ciò che provi con maggiore precisione. „Infastidito“ e „deluso“ richiedono risposte molto diverse.'},
    {save:'coping', type:'bars', topic:'emotions', title:'Come affronti lo stress'},
    {save:'think', type:'bars', topic:'thinking', title:'Stile di pensiero'},
    {save:'crt', type:'score', topic:'thinking', title:'Quesiti di riflessione', label:'Risolti correttamente', lureLabel:'Tratto in inganno dalla prima intuizione', high:'Intercetti la risposta intuitiva e ne verifichi la correttezza. Spiccata attitudine al pensiero riflessivo.', mid:'Ti fermi spesso a ricontrollare la prima impressione. Rallentare ancora un attimo ti aiuterà nei problemi più ingannevoli.', low:'Ti affidi molto al primo istinto. Nelle scelte importanti, concediti una pausa per un doppio controllo.'},
    {save:'risk', type:'bars', topic:'thinking', title:'Decisioni: rischio, perdite e pazienza'},
    {save:'sdt', type:'bars', topic:'motivation', title:'Bisogni psicologici'},
    {save:'values', type:'values', topic:'motivation', title:'Valori cardine'}
  ]
},
lessons: [
/* ---------------- 1 ---------------- */
{ id:'p1', topic:'personality', min:12, title:'Personalità: i Big Five',
  takeaway:'La tua personalità è una sintesi di cinque tratti, ciascuno misurato lungo una scala continua. Nessuna posizione è migliore di un\'altra: ognuna presenta vantaggi specifici.',
  steps:[
  {t:'text', art:'radar', h:'Come la psicologia descrive la personalità', body:`<p>Nello studio di uno psicologo, i test non mirano a rinchiuderti in una categoria rigida, bensì a delineare <b>schemi stabili</b>: come tendi a pensare, sentire e agire nel quotidiano.</p><p>In questo corso costruirai il tuo profilo di pensiero passo dopo passo. Ogni lezione aggiungerà una nuova sezione.</p>`},
  {t:'tip', kicker:'Prima di cominciare', h:'Come ottenere un profilo accurato', list:['Rispondi in base a come sei realmente, non a come vorresti essere.','Segui la tua prima reazione spontanea, senza rimuginare troppo.','Non esistono risposte giuste o sbagliate.','Le tue risposte restano memorizzate esclusivamente nel tuo browser.']},
  {t:'text', h:'Il modello dei Big Five', body:`<p>I ricercatori hanno esaminato migliaia di aggettivi usati dalle persone per descriversi, scoprendo che si concentrano in <b>cinque grandi fattori</b>. Questo modello, noto come i Big Five, è oggi il più utilizzato nella ricerca scientifica sulla personalità.</p><ul><li><b>Apertura mentale:</b> curiosità, immaginazione, interesse per le idee</li><li><b>Coscienziosità:</b> organizzazione, affidabilità, autodisciplina</li><li><b>Estroversione:</b> socievolezza, energia tratta dalle relazioni con gli altri</li><li><b>Amicalità:</b> calore, empatia, cooperazione</li><li><b>Stabilità emotiva:</b> calma, resilienza di fronte allo stress</li></ul>`},
  {t:'ex', kind:'survey', save:'big5', scale:'acc', time:'~3 min', sumLabel:'Tratti di personalità', h:'Il tuo profilo Big Five',
   intro:'20 affermazioni tratte dal Mini-IPIP, un breve questionario di ricerca dell\'International Personality Item Pool. Valuta con quanta accuratezza ciascuna frase ti descrive.',
   stem:'Quanto accuratamente ti descrive questa affermazione?',
   scales:{
    O:{name:'Apertura mentale', short:'Aperto', lo:'Pragmatico', hi:'Curioso', low:'Prediligi ciò che è concreto e familiare rispetto a speculazioni astratte o fantasie.', mid:'Combini curiosità e senso pratico: ti apri alle novità quando mostrano un\'utilità tangibile.', high:'Sei curioso, aperto e creativo; apprezzi il dibattito d\'idee, l\'arte e le nuove esperienze.', str:'Curiosità e immaginazione', tip:'Allarga la tua zona di comfort a piccoli passi: sperimenta un nuovo genere di lettura, un percorso insolito o una ricetta diversa a settimana.'},
    C:{name:'Coscienziosità', short:'Cosc.', lo:'Spontaneo', hi:'Organizzato', low:'Sei flessibile e spontaneo. Talvolta percepisci pianificazioni rigide e routine come un freno.', mid:'Sai essere metodico quando serve davvero e più rilassato nelle questioni secondarie.', high:'Sei organizzato, affidabile, pianifichi con cura e porti a compimento ciò che inizi.', str:'Affidabilità e autodisciplina', tip:'Adotta un\'abitudine semplice: definisci ogni mattina le tue tre priorità assolute.'},
    E:{name:'Estroversione', short:'Estrov.', lo:'Riservato', hi:'Socievole', low:'Ricarichi le tue energie nei momenti di solitudine e prediligi conversazioni intime con poche persone fidate.', mid:'Ti trovi a tuo agio sia in compagnia sia per conto tuo, a seconda del contesto.', high:'Trai vitalità dal contatto con gli altri, avvii facilmente conversazioni e apprezzi l\'attenzione.', str:'Energia sociale e iniziativa'},
    A:{name:'Amicalità', short:'Amic.', lo:'Schietto', hi:'Premuroso', low:'Sei diretto, indipendente e anteponi la concretezza dei fatti alle reazioni emotive.', mid:'Sei cordiale e disponibile, ma sai farti valere con fermezza quando occorre.', high:'Sei caloroso e attento, cogli gli stati d\'animo altrui e ricerchi l\'armonia relazionale.', str:'Empatia e spirito di cooperazione', tip:'Durante un disaccordo, formula una domanda sincera sul punto di vista dell\'altro prima di controbattere.'},
    S:{name:'Stabilità emotiva', short:'Stabile', lo:'Sensibile', hi:'Calmo', low:'Vivi le emozioni con grande intensità e puoi lasciarti abbattere o preoccupare più facilmente.', mid:'Sei tendenzialmente equilibrato, anche se momenti di forte stress possono talvolta destabilizzarti.', high:'Mantieni la calma sotto pressione e recuperi rapidamente dopo una battuta d\'arresto.', str:'Lucidità ed equilibrio sotto pressione', tip:'Sostieni la tua stabilità con sane abitudini quotidiane: sonno adeguato, attività fisica e respiri lenti prima di reagire.'}
   },
   items:[
    {t:'Sono l\'anima della festa.', k:'E'}, /* CHECK: Mini-IPIP */
    {t:'Comprendo a fondo i sentimenti altrui.', k:'A'}, /* CHECK: Mini-IPIP */
    {t:'Svolgo i miei compiti immediatamente.', k:'C'}, /* CHECK: Mini-IPIP */
    {t:'Ho frequenti sbalzi d\'umore.', k:'S', r:1}, /* CHECK: Mini-IPIP */
    {t:'Ho una fervida immaginazione.', k:'O'}, /* CHECK: Mini-IPIP */
    {t:'Non parlo molto.', k:'E', r:1}, /* CHECK: Mini-IPIP */
    {t:'Non mi interessano i problemi degli altri.', k:'A', r:1}, /* CHECK: Mini-IPIP */
    {t:'Dimentico spesso di rimettere le cose al loro posto.', k:'C', r:1}, /* CHECK: Mini-IPIP */
    {t:'Sono rilassato per la maggior parte del tempo.', k:'S'}, /* CHECK: Mini-IPIP */
    {t:'Non provo interesse per i concetti astratti.', k:'O', r:1}, /* CHECK: Mini-IPIP */
    {t:'Parlo con molte persone diverse alle feste.', k:'E'}, /* CHECK: Mini-IPIP */
    {t:'Sento le emozioni delle altre persone.', k:'A'}, /* CHECK: Mini-IPIP */
    {t:'Amo l\'ordine.', k:'C'}, /* CHECK: Mini-IPIP */
    {t:'Mi agito o mi abbatto facilmente.', k:'S', r:1}, /* CHECK: Mini-IPIP */
    {t:'Faccio fatica a capire le idee astratte.', k:'O', r:1}, /* CHECK: Mini-IPIP */
    {t:'Tendo a restare in secondo piano.', k:'E', r:1}, /* CHECK: Mini-IPIP */
    {t:'Non mi curo molto degli altri.', k:'A', r:1}, /* CHECK: Mini-IPIP */
    {t:'Faccio disordine o pasticci.', k:'C', r:1}, /* CHECK: Mini-IPIP */
    {t:'Raramente mi sento giù di corda.', k:'S'}, /* CHECK: Mini-IPIP */
    {t:'Non ho una grande immaginazione.', k:'O', r:1} /* CHECK: Mini-IPIP */
   ]},
  {t:'text', h:'Come interpretare il tuo profilo', body:`<p>Ciascun tratto rappresenta uno <b>spettro continuo</b>, non un\'etichetta rigida. Avere un punteggio basso in estroversione non è un difetto: spesso coincide con grande profondità e capacità di concentrazione. Un\'elevata amicalità dona calore, ma può rendere difficile dire di no.</p><p>I tratti si mantengono piuttosto stabili in età adulta, pur evolvendosi lentamente con il tempo. Gli studi sui gemelli indicano che circa metà delle differenze individuali è legata a basi genetiche, mentre il resto dipende dalle esperienze di vita.</p>`},
  {t:'quiz', q:'Un tuo conoscente ottiene un punteggio basso in estroversione. Cosa significa più verosimilmente?', opts:['Che è timido e insoddisfatto','Che ricarica le energie in solitudine e predilige gruppi ristretti','Che detesta stare con le persone','Che manca di sicurezza in se stesso'], a:1, why:'L\'introversione riguarda la fonte da cui si attinge energia mentale, non il disprezzo per gli altri né la mancanza di autostima.'},
  {t:'sum', points:['I Big Five descrivono la personalità attraverso cinque dimensioni su una scala continua.','Ogni collocazione lungo la scala comporta specifici punti di forza e compromessi.','I tratti sono stabili, ma possono maturare gradualmente nel corso della vita.']}
  ]},
/* ---------------- 2 ---------------- */
{ id:'p2', topic:'emotions', min:10, title:'Intelligenza emotiva',
  takeaway:'L\'intelligenza emotiva nasce dalla capacità di nominare con precisione gli stati d\'animo. Più sei accurato, più sarai in grado di gestirli.',
  steps:[
  {t:'text', art:'wave', h:'Cos\'è l\'intelligenza emotiva?', body:`<p>I ricercatori Peter Salovey e John Mayer formularono il concetto nel 1990, e Daniel Goleman lo rese celebre nel 1995. È la facoltà di <b>riconoscere, comprendere e gestire le emozioni</b>, sia in noi stessi sia negli altri.</p><p>Un modello molto diffuso identifica quattro aree cardine: autoconsapevolezza, empatia, autoregolazione e competenze relazionali.</p>`},
  {t:'ex', kind:'survey', save:'ei', scale:'agree', time:'~2 min', sumLabel:'Intelligenza emotiva', h:'Le tue competenze emotive',
   intro:'12 affermazioni. Indica il tuo grado di accordo con ciascuna di esse.',
   note:'Questo è un questionario di autoriflessione elaborato per questo corso e ispirato al modello a quattro componenti. Non è un test diagnostico.',
   scales:{
    aw:{name:'Autoconsapevolezza', low:'I tuoi stati d\'animo possono apparirti poco chiari. Imparare a definirli è un\'abilità che puoi allenare.', mid:'Sai per lo più cosa provi, anche se qualche improvviso cambio d\'umore può coglierti alla sprovvista.', high:'Individui con rapidità le tue emozioni e noti in che modo orientano le tue scelte.', str:'Chiara consapevolezza dei propri vissuti emotivi', tip:'Tre volte al giorno, fermati un istante e definisci ciò che senti con una sola parola precisa.'},
    em:{name:'Empatia', low:'Comprendere gli stati d\'animo altrui può risultarti complesso. Chiedere spiegazioni dirette ti aiuta molto.', mid:'Intuisci spesso le sensazioni degli altri, specialmente delle persone che ti sono vicine.', high:'Decifri le persone con facilità, anche quando evitano di esprimere chiaramente ciò che provano.', str:'Sensibilità nel cogliere gli stati d\'animo altrui', tip:'Nelle conversazioni, prova a rispecchiare verbalmente il vissuto dell\'altro: „Sembra davvero frustrante.“'},
    rg:{name:'Autoregolazione', low:'Emozioni intense rischiano di travolgerti per un po\'. Fare una pausa prima di reagire è un ottimo punto di partenza.', mid:'Riesci solitamente a ritrovare la calma, sebbene certi stati d\'animo tendano a persistere.', high:'Ti rassereni con prontezza e rimani lucido anche nelle situazioni di forte tensione.', str:'Controllo e calma sotto pressione', tip:'Quando la tensione sale, espira lentamente per un intero minuto prima di formulare qualsiasi risposta.'},
    so:{name:'Competenze relazionali', low:'I confronti impegnativi ti mettono a disagio, al punto che potresti tendere a rimandarli.', mid:'Gestisci con disinvoltura la maggioranza delle relazioni, pur trovando faticosi alcuni chiarimenti.', high:'Sai esprimere il tuo dissenso senza incrinare il rapporto e sai risollevare il morale altrui.', str:'Capacità di gestire relazioni e mediare conflitti', tip:'Sperimenta questa settimana una frase assertiva e rispettosa del tipo: „Mi sento… quando…“.'}
   },
   items:[
    {t:'Riesco quasi sempre a dare un nome esatto a ciò che sto provando.', k:'aw'},
    {t:'Capisco lo stato d\'animo di qualcuno anche se non lo esprime a parole.', k:'em'},
    {t:'Quando provo rabbia, riesco a calmarmi con relativa rapidità.', k:'rg'},
    {t:'Posso manifestare il mio disaccordo con qualcuno senza compromettere il legame.', k:'so'},
    {t:'A volte mi sento turbato senza comprenderne il motivo.', k:'aw', r:1},
    {t:'Spesso rimango sorpreso dal modo in cui reagiscono le altre persone.', k:'em', r:1},
    {t:'Il cattivo umore tende a persistere a lungo dentro di me.', k:'rg', r:1},
    {t:'Mi riesce naturale tirare su il morale agli altri.', k:'so'},
    {t:'Noto come il mio stato d\'animo condizioni le decisioni che prendo.', k:'aw'},
    {t:'Le persone si confidano spesso con me per parlare delle loro difficoltà.', k:'em'},
    {t:'Riesco a mantenere la compostezza anche sotto forte pressione.', k:'rg'},
    {t:'Evito i confronti difficili, anche quando sarebbero indispensabili.', k:'so', r:1}
   ]},
  {t:'text', h:'Il valore di una parola accurata', body:`<p>La psicologa Lisa Feldman Barrett parla di <b>granularità emotiva</b>: la capacità di cogliere le sfumature distintive tra stati d\'animo affini. Le evidenze scientifiche mostrano che chi sa etichettare le emozioni con accuratezza riesce ad affrontarle in modo assai più efficace.</p><div class="ex-box">„Sto male“ non offre alcuna indicazione d\'azione.<br>„Mi sento <b>deluso</b>“ evidenzia un\'aspettativa rimasta disattesa. „Mi sento <b>in ansia</b>“ segnala la percezione di un ostacolo imminente.</div>`},
  {t:'ex', kind:'set', style:'plain', save:'emo', key:'emo', sumLabel:'Vocabolario emotivo: <b>{n}/{t}</b>', time:'~2 min', h:'Trova la parola precisa', intro:'Leggi ciascun contesto e seleziona il termine emotivo più appropriato.', items:[
    {q:'Ti sei impegnato a fondo in un progetto, e un collega si prende tutti i meriti davanti a tutti.', opts:['Triste','Risentito','Stanco','Sorpreso'], a:1, why:'Il risentimento è una forma di rabbia provocata da un trattamento iniquo. Individuarlo permette di affrontare la questione centrale: la correttezza.'},
    {q:'Domani hai un colloquio decisivo e continui a rileggere i tuoi appunti a ripetizione.', opts:['Arrabbiato','Annoiato','In ansia','In colpa'], a:2, why:'L\'ansia riguarda una potenziale minaccia futura. Spesso induce a verificare continuamente e a voler controllare ogni dettaglio.'},
    {q:'Hai risposto in modo sgradevole a un amico e il pensiero non smette di tormentarti.', opts:['In colpa','Geloso','Orgoglioso','Solo'], a:0, why:'Il senso di colpa scaturisce da una specifica azione compiuta. Spinge a riparare il legame, ad esempio chiedendo scusa.'},
    {q:'Un amico condivide un traguardo eccezionale e, dentro di te, vorresti essere stato tu al suo posto.', opts:['Felice','Sereno','Invidioso','Spaventato'], a:2, why:'L\'invidia consiste nel desiderare ciò che appartiene a un altro. È una reazione comune e può chiarirti quali traguardi desideri davvero per te.'},
    {q:'Porti finalmente a termine un lavoro lungo, faticoso e stressante.', opts:['Sollevato','Imbarazzato','Solo','Nostalgico'], a:0, why:'Il sollievo è la liberazione che si prova nel momento in cui una pressione o una fonte di preoccupazione si estingue.'},
    {q:'Riguardi vecchie fotografie dei tuoi anni scolastici.', opts:['Invidioso','Nostalgico','In ansia','Risentito'], a:1, why:'La nostalgia è un rimpianto dolce e leggermente malinconico per momenti passati.'}]},
  {t:'tip', h:'Arricchisci il tuo lessico delle emozioni', list:['Quando dici di sentirti „male“, chiediti: è tristezza, rabbia, ansia, vergogna o spossatezza?','Fai un passo ulteriore: trasforma la rabbia generica in irritazione, risentimento o frustrazione.','Identifica il bisogno sottostante: riposo, supporto, giustizia o protezione?']},
  {t:'sum', points:['L\'intelligenza emotiva consiste nel cogliere, comprendere e orientare le emozioni.','Si struttura su quattro pilastri: consapevolezza di sé, empatia, autoregolazione e abilità sociali.','Parole emotive precise rendono i sentimenti più comprensibili e governabili.']}
  ]},
/* ---------------- 3 ---------------- */
{ id:'p3', topic:'emotions', min:10, title:'Stress e strategie di adattamento',
  takeaway:'Lo stress non dipende solo dalle circostanze, ma dal modo in cui le interpreti. Pianificazione, supporto e ristrutturazione aiutano nel tempo; il rimuginio prolunga il malessere.',
  steps:[
  {t:'text', art:'focus', h:'Cosa scatena lo stress', body:`<p>Davanti a una minaccia percepita, il corpo si predispone all\'<b>attacco o alla fuga</b>: il battito cardiaco accelera, i muscoli si irrigidiscono, la visuale si restringe. Questo meccanismo ha protetto i nostri antenati, ma le fonti di stress contemporanee, come scadenze o litigi, raramente si risolvono scappando.</p><p>Gli psicologi Richard Lazarus e Susan Folkman hanno evidenziato come lo stress derivi dalla nostra <b>valutazione</b>: quanto reputiamo insidioso l'evento e quanto ci sentiamo in grado di fronteggiarlo.</p>`},
  {t:'ex', kind:'survey', save:'coping', scale:'freq', time:'~2 min', sumLabel:'Stili di coping', h:'Come reagisci alle difficoltà?', resultH:'Il tuo profilo di coping',
   intro:'15 affermazioni sulle tue modalità di reazione allo stress. Fai riferimento a situazioni impegnative vissute di recente.', stem:'Quando accade qualcosa di stressante…',
   note:'Questo è un questionario di autoriflessione basato sulle principali strategie di coping studiate in psicologia. Non ha finalità diagnostiche.',
   scales:{
    plan:{name:'Risoluzione dei problemi', low:'Raramente parti impostando un piano. Suddividere una difficoltà in piccoli passaggi la rende molto più abbordabile.', mid:'Talvolta affronti gli ostacoli di petto e in modo strutturato.', high:'Passi subito all\'azione: pianifichi, cerchi indicazioni e intervieni sul problema reale.', str:'Affrontare gli ostacoli con metodo', tip:'Nelle situazioni critiche, metti per iscritto la difficoltà e fissa un\'unica micro-azione immediata.'},
    support:{name:'Ricerca di supporto', low:'Tendi a gestire il carico emotivo in totale solitudine. Condividere le difficoltà le rende spesso più leggere.', mid:'Di tanto in tanto ti rivolgi a qualcuno quando le circostanze si fanno complesse.', high:'Cerchi volentieri il consiglio e la vicinanza delle persone di cui ti fidi.', str:'Capacità di cercare ascolto e supporto', tip:'Individua una persona a cui poterti rivolgere nei momenti tosti e parlale con sincerità.'},
    reframe:{name:'Ristrutturazione cognitiva', low:'Ti riesce difficile osservare un evento stressante sotto una luce alternativa.', mid:'A volte riesci a prendere le distanze e a cogliere il quadro d\'insieme.', high:'Cerchi un senso, un insegnamento costruttivo e una prospettiva più ampia.', str:'Capacità di cogliere la visione d\'insieme', tip:'Chiediti: avrà davvero importanza tra un anno? Cosa posso apprendere da questo momento?'},
    avoid:{name:'Evitamento', inv:1, low:'Raramente rifuggi dalle questioni, il che ti consente di affrontarle per tempo.', mid:'A volte rimandi o cerchi distrazioni. Staccare per poco è sano; procrastinare a lungo amplifica il disagio.', high:'Tendi a distrarti spesso o a posticipare i problemi. Ti dona un sollievo istantaneo, ma le difficoltà rischiano di ingigantirsi.', tip:'Concediti una pausa programmata, ma stabilisci fin da subito l\'ora precisa in cui riprenderai in mano la questione.'},
    rum:{name:'Rimuginio', inv:1, low:'Raramente rimani intrappolato a rigirare i problemi nella mente.', mid:'Talvolta ripercorri ossessivamente l\'accaduto o anticipi gli scenari peggiori.', high:'Spesso ripensi all\'infinito ai guai o prefiguri catastrofi, alimentando e prolungando la tensione.', tip:'Se ti accorgi di girare in tondo sui medesimi pensieri, chiediti: „Cosa posso fare concretamente adesso?“'}
   },
   items:[
    {t:'preparo un piano d\'azione e compio il primo passo.', k:'plan'},
    {t:'ne parlo con qualcuno di cui mi fido.', k:'support'},
    {t:'cerco di capire cosa posso imparare dalla situazione.', k:'reframe'},
    {t:'tento di non pensarci affatto.', k:'avoid'},
    {t:'ripasso continuamente nella mente ciò che è successo.', k:'rum'},
    {t:'cerco informazioni utili a risolvere il problema.', k:'plan'},
    {t:'chiedo a qualcuno consiglio o supporto.', k:'support'},
    {t:'ricordo a me stesso che tra un anno tutto questo conterà molto meno.', k:'reframe'},
    {t:'mi distraggo con lo smartphone, il cibo o la televisione.', k:'avoid'},
    {t:'mi figuro lo scenario peggiore possibile.', k:'rum'},
    {t:'scompongo il problema in passaggi più gestibili.', k:'plan'},
    {t:'condivido ciò che provo con le persone a me care.', k:'support'},
    {t:'cerco di guardare la vicenda da un\'angolazione diversa.', k:'reframe'},
    {t:'rimando il momento di affrontare la questione.', k:'avoid'},
    {t:'continuo a domandarmi perché sia capitato proprio a me.', k:'rum'}
   ]},
  {t:'text', h:'Quali approcci funzionano davvero?', body:`<p>Nessun comportamento è perfetto in assoluto. Una distrazione temporanea può dare respiro nell'immediato, e vi sono eventi che non possono essere modificati.</p><p>Nel lungo periodo, la letteratura scientifica associa <b>soluzione dei problemi, confronto sociale e ristrutturazione positiva</b> a un miglior equilibrio interiore. La psicologa Susan Nolen-Hoeksema ha accertato che il <b>rimuginio</b> prolunga e aggrava gli stati d'animo negativi.</p>`},
  {t:'ex', kind:'set', style:'plain', key:'reframe', sumLabel:'Esercizio di ristrutturazione: <b>{n}/{t}</b>', time:'~1 min', h:'Esercitati a cambiare prospettiva', intro:'Scegli il pensiero più lucido, realistico e costruttivo.', items:[
    {q:'Hai commesso una svista in un documento già esaminato dal tuo responsabile.', opts:['Rovino sempre tutto.','È uno sbaglio. Lo sistemo e la prossima volta imposterò un controllo in più.','Non ha la minima importanza.'], a:1, why:'Riconosce l\'errore con obiettività e orienta all\'azione, senza cedere a catastrofismi o a un finto disinteresse.'},
    {q:'Un amico non risponde a un tuo messaggio da due giorni interi.', opts:['Ce l\'ha sicuramente a morte con me.','Probabilmente è preso da mille impegni. Proverò a sentirlo più tardi.','Tanto non mi interessa affatto.'], a:1, why:'Valuta spiegazioni alternative e plausibili senza saltare frettolosamente all\'ipotesi più allarmante.'},
    {q:'Non hai superato la selezione per un posto a cui tenevi moltissimo.', opts:['Non valgo nulla per nessun tipo di impiego.','È una delusione. Cosa posso trarne per rendere migliore la prossima candidatura?','L\'azienda è del tutto incompetente.'], a:1, why:'Accoglie il dispiacere e lo trasforma in una risorsa costruttiva per il futuro.'}]},
  {t:'tip', h:'Un riallineamento dallo stress in 3 minuti', list:['Per un minuto intero espira più a lungo di quanto inspiri.','Definisci in una singola frase l\'emozione che provi e l\'evento scatenante.','Chiediti: su cosa posso intervenire davvero in questo preciso istante?','Seleziona un\'azione circoscritta e portala subito a termine.']},
  {t:'sum', points:['Lo stress dipende da come interpretiamo l\'evento e dalla fiducia nei nostri mezzi di gestione.','Pianificazione, ascolto e rielaborazione costruttiva offrono i benefici più solidi nel tempo.','Una pausa breve è legittima; l\'evitamento cronico e il rimuginio perpetuano la tensione.']}
  ]},
/* ---------------- 4 ---------------- */
{ id:'p4', topic:'thinking', min:10, title:'Stile di pensiero: intuizione e analisi',
  takeaway:'L\'intuito è rapido ed efficace nei contesti familiari. L\'analisi è più lenta e rileva i trabocchetti. L\'abilità consiste nel sapere quando passare all\'una o all\'altra.',
  steps:[
  {t:'text', art:'switch', h:'Due modalità di ragionamento', body:`<p>Lo psicologo Daniel Kahneman teorizza due sistemi di pensiero distinti. Il <b>Sistema 1</b> è celere, automatico e intuitivo. Il <b>Sistema 2</b> è riflessivo, faticoso e analitico.</p><p>Servono entrambi. L'intuito è formidabile nei territori conosciuti; l'analisi ci protegge quando una questione sembra semplice solo in apparenza.</p>`},
  {t:'ex', kind:'set', style:'plain', save:'crt', key:'crt', sumLabel:'Quesiti di riflessione: <b>{n}/{t}</b>', time:'~3 min', h:'Quesiti veloci con trabocchetto', intro:'Cinque brevi enigmi modellati sul Cognitive Reflection Test di Shane Frederick. La risposta spontanea che salta in mente è spesso scorretta.', items:[
    {q:'Un caffè e un biscotto costano insieme 3,30 $. Il caffè costa 3,00 $ più del biscotto. Quanto costa il biscotto?', opts:['0,30 $','0,15 $','0,10 $','0,20 $'], a:1, lure:0, why:'Verifica la risposta d\'impulso: se il biscotto costasse 0,30 $, il caffè costerebbe 3,30 $ per una spesa complessiva di 3,60 $. I conti non tornano. Il calcolo corretto: il biscotto costa 0,15 $ e il caffè 3,00 $ in più, cioè 3,15 $. La somma: 0,15 $ + 3,15 $ = 3,30 $.'},
    {q:'4 stampanti stampano 4 pagine in 4 minuti. Quanto impiegheranno 50 stampanti per produrre 50 pagine?', opts:['50 minuti','4 minuti','12,5 minuti','1 minuto'], a:1, lure:0, why:'Ciascuna stampante realizza una pagina in 4 minuti. Di conseguenza, 50 stampanti produrranno 50 pagine sempre negli stessi 4 minuti.'},
    {q:'Le alghe in uno stagno raddoppiano la propria superficie ogni giorno. Impiegano 30 giorni a coprire l\'intero stagno. Quanto ci hanno messo a coprirne la metà?', opts:['15 giorni','29 giorni','20 giorni','28 giorni'], a:1, lure:0, why:'Poiché raddoppiano a ogni passaggio, lo stagno era coperto a metà esattamente il giorno prima del completamento totale: il giorno 29.'},
    {q:'In una corsa a piedi superi l\'atleta che si trova in seconda posizione. In quale posizione ti trovi adesso?', opts:['Primo','Secondo','Terzo','Dipende'], a:1, lure:0, why:'Hai preso il posto del secondo concorrente, perciò adesso occupi la seconda posizione.'},
    {q:'Anna è sia la 15ª più veloce sia la 15ª più lenta tra i partecipanti a una gara. Quanti corridori ci sono in totale?', opts:['30','29','31','15'], a:1, lure:0, why:'Ci sono 14 corridori più veloci, 14 più lenti, oltre ad Anna stessa: in totale 29.'}]},
  {t:'text', h:'Perché la risposta d\'impulso attrae così tanto', body:`<p>Il Sistema 1 formula fulmineamente un risultato che <b>sembra convincente</b>. Il Sistema 2 possiede gli strumenti per verificarlo, a patto però di accorgersi che serve un controllo.</p><p>Questi quesiti misurano la propensione a fermarsi per esaminare l'evidenza, definita <b>riflessione cognitiva</b>. È una competenza allenabile, nutrita dall'abitudine di interrogarsi: „Aspetta: è davvero così?“</p>`},
  {t:'ex', kind:'survey', save:'think', scale:'agree', time:'~1 min', sumLabel:'Stile di pensiero', h:'Quale modalità prediligi?', resultH:'Il tuo stile di pensiero',
   intro:'8 affermazioni su come interpreti abitualmente la realtà e definisci le tue decisioni.',
   note:'Questionario di riflessione formulato per questo corso e ispirato alle teorie sul pensiero intuitivo e analitico. Entrambe le modalità hanno un grande valore.',
   scales:{
    an:{name:'Pensiero analitico', low:'Non ami le disamine troppo prolungate. Nelle decisioni cruciali, una checklist essenziale ti protegge dagli errori.', mid:'Applichi l\'analisi quando le conseguenze in gioco sono considerevoli.', high:'Ami analizzare a fondo le questioni, soppesare le alternative e vagliare i riscontri oggettivi.', str:'Ragionamento meticoloso e analitico', tip:'Nelle scelte rilevanti, elenca due opzioni principali confrontandone pro e contro.'},
    in:{name:'Pensiero intuitivo', low:'Non ti affidi quasi mai a sensazioni viscerali e cerchi riscontri concreti.', mid:'Usi l\'intuito negli ambiti noti e lo sottoponi a verifica nei contesti sconosciuti.', high:'Dai fiducia al primo impatto e all\'istinto, prendendo decisioni in tempi molto rapidi.', str:'Giudizio immediato e intuitivo'}
   },
   items:[
    {t:'Amo analizzare con cura i problemi prima di intraprendere un\'azione.', k:'an'},
    {t:'Mi fido delle mie prime impressioni.', k:'in'},
    {t:'Trovo stimolanti le attività che richiedono un grande sforzo mentale.', k:'an'},
    {t:'Quando prendo decisioni, mi affido spesso all\'istinto.', k:'in'},
    {t:'Verifico i fatti con cura prima di considerare vera una notizia.', k:'an'},
    {t:'Le mie sensazioni a pelle si dimostrano quasi sempre esatte.', k:'in'},
    {t:'Preferisco esaminare e confrontare le varie opzioni nel dettaglio.', k:'an'},
    {t:'Spesso sento quale sia la risposta corretta prima ancora di poterla spiegare.', k:'in'}
   ]},
  {t:'tip', h:'Quando attivare il Sistema 2', list:['La scelta ha un forte impatto o è complessa da revocare.','Ti muovi in un territorio del tutto inesplorato.','La soluzione appare scontata, ma qualcuno è in disaccordo.','Entrano in gioco stime, percentuali o somme di denaro considerevoli.']},
  {t:'sum', points:['Il Sistema 1 è celere e intuitivo; il Sistema 2 è ponderato e riflessivo.','Le risposte intuitive possono rivelarsi ingannevoli; la riflessione consente di smascherarle.','Chi pensa con lucidità usa l\'intuito nelle circostanze note e l\'analisi negli scenari nuovi.']}
  ]},
/* ---------------- 5 ---------------- */
{ id:'p5', topic:'thinking', min:10, title:'Decisioni: rischio, perdite e pazienza',
  takeaway:'Quasi tutti avvertono il peso di una perdita più intensamente rispetto a una vincita identica e vogliono gratificazioni immediate. Conoscere le proprie tendenze aiuta a scegliere con lucidità.',
  steps:[
  {t:'text', art:'balance', h:'Come decidiamo nell\'incertezza', body:`<p>L'economia tradizionale assumeva che le persone calcolassero guadagni e probabilità con fredda logica razionale. Nel 1979 Daniel Kahneman e Amos Tversky, con la celebre <b>teoria del prospetto</b>, dimostrarono che le decisioni reali seguono percorsi profondamente differenti.</p><p>In questa lezione affronterai brevi scelte simulate. Non esistono opzioni corrette: descriveranno semplicemente il tuo approccio.</p>`},
  {t:'ex', kind:'choices', save:'risk', time:'~2 min', sumLabel:'Stile decisionale', h:'Compi le tue scelte', resultH:'Il tuo stile decisionale',
   intro:'15 scelte immaginarie con importi di denaro. Indica cosa sceglieresti sul serio nella realtà.',
   note:'Esercizio strutturato a partire dagli esperimenti classici di economia comportamentale. Il riscontro descrive le tue risposte in questa prova.',
   scales:{
    risk:{name:'Propensione al rischio', lo:'Cauto', hi:'Audace', low:'Prediligi la certezza del guadagno, anche se una scommessa potrebbe fruttare mediamente di più.', mid:'Ti assumi il rischio quando le probabilità appaiono convenienti.', high:'Ti trovi a tuo agio con l\'incertezza e punti a vincite potenzialmente più elevate.', str:'Disponibilità a mettersi in gioco'},
    loss:{name:'Tolleranza alle perdite', lo:'Avverso alle perdite', hi:'Tollerante alle perdite', low:'Le perdite pesano molto sul tuo stato d\'animo; pretendi un potenziale guadagno cospicuo per rischiare. È una reazione frequentissima.', mid:'Accetti la possibilità di una perdita quando il guadagno potenziale è palesemente superiore.', high:'La prospettiva di una perdita non ti spaventa, purché il gioco sia statisticamente equo.', tip:'Quando il timore di perdere ti blocca, metti a confronto nero su bianco perdite e guadagni realistici.'},
    patience:{name:'Pazienza', lo:'Adesso', hi:'Dopo', low:'Preferisci nettamente una gratificazione immediata, persino quando l\'attesa porterebbe un vantaggio ben maggiore.', mid:'Sai attendere quando l\'incremento futuro giustifica lo sforzo.', high:'Accetti di buon grado di aspettare pur di conseguire un risultato più sostanzioso.', str:'Costanza per gli obiettivi di lungo termine', tip:'Rendi tangibili i benefici futuri: immagina nei dettagli ciò che la somma maggiore ti permetterà di realizzare.'}
   },
   items:[
    {k:'risk', a:'Ricevi 20 $ certi', b:'Lancio della moneta: 100 $ o niente'},
    {k:'risk', a:'Ricevi 35 $ certi', b:'Lancio della moneta: 100 $ o niente'},
    {k:'risk', a:'Ricevi 50 $ certi', b:'Lancio della moneta: 100 $ o niente'},
    {k:'risk', a:'Ricevi 65 $ certi', b:'Lancio della moneta: 100 $ o niente'},
    {k:'risk', a:'Ricevi 80 $ certi', b:'Lancio della moneta: 100 $ o niente'},
    {k:'loss', q:'Accetteresti questo lancio della moneta?', a:'No, rinuncio', b:'Sì: testa vinci 60 $, croce perdi 50 $'},
    {k:'loss', q:'Accetteresti questo lancio della moneta?', a:'No, rinuncio', b:'Sì: testa vinci 80 $, croce perdi 50 $'},
    {k:'loss', q:'Accetteresti questo lancio della moneta?', a:'No, rinuncio', b:'Sì: testa vinci 100 $, croce perdi 50 $'},
    {k:'loss', q:'Accetteresti questo lancio della moneta?', a:'No, rinuncio', b:'Sì: testa vinci 150 $, croce perdi 50 $'},
    {k:'loss', q:'Accetteresti questo lancio della moneta?', a:'No, rinuncio', b:'Sì: testa vinci 200 $, croce perdi 50 $'},
    {k:'patience', a:'100 $ subito', b:'105 $ tra 3 mesi'},
    {k:'patience', a:'100 $ subito', b:'115 $ tra 3 mesi'},
    {k:'patience', a:'100 $ subito', b:'130 $ tra 3 mesi'},
    {k:'patience', a:'100 $ subito', b:'150 $ tra 3 mesi'},
    {k:'patience', a:'100 $ subito', b:'200 $ tra 3 mesi'}
   ]},
  {t:'text', h:'Le perdite pesano il doppio', body:`<p>Uno dei cardini individuati da Kahneman e Tversky è l\'<b>avversione alle perdite</b>: perdere 50 $ brucia all\'incirca il doppio rispetto alla gioia provata vincendo gli stessi 50 $. È la ragione per cui molte persone rifiutano una scommessa equilibrata a meno che la vincita potenziale non sia circa il doppio della possibile perdita.</p><p>Questo meccanismo difende dalle imprudenze, ma può trattenerci intrappolati in un lavoro non appagante, in investimenti improduttivi o in abitudini usurate.</p>`},
  {t:'text', h:'Subito o più tardi', body:`<p>Tendiamo inoltre ad attribuire minor valore a una ricompensa man mano che essa si allontana nel tempo. In economia questo fenomeno è denominato <b>svalutazione temporale</b> (delay discounting). La costante ricerca del „tutto e subito“ ostacola il risparmio, lo studio e il mantenimento di buone abitudini fisiche.</p><p>La pazienza può essere sostenuta: rendi vivido il beneficio differito, allontana le tentazioni repentine e automatizza i processi virtuosi, ad esempio con piani di accumulo automatici.</p>`},
  {t:'quiz', q:'Per quale motivo molti rifiutano la scommessa „vinci 60 $ o perdi 50 $“, sebbene il valore atteso sia favorevole?', opts:['Hanno lacune nei calcoli matematici','La sofferenza della perdita è psicologicamente più forte del piacere di un pari guadagno','I lanci della moneta non sono mai casuali','Le persone tendono sempre a rifuggire qualsiasi rischio'], a:1, why:'È l\'avversione alle perdite: la prospettiva di perdere 50 $ genera un impatto emotivo superiore rispetto alla soddisfazione di incassarne 60 $.'},
  {t:'sum', points:['La propensione al rischio riflette quanta incertezza tolleri in cambio di un beneficio maggiore.','Le perdite risultano a livello emotivo circa due volte più intense rispetto a pari guadagni.','I vantaggi lontani nel tempo appaiono meno attraenti; prefigurarsi scopi tangibili sostiene l\'attesa.']}
  ]},
/* ---------------- 6 ---------------- */
{ id:'p6', topic:'motivation', min:12, title:'Motivazione e valori',
  takeaway:'Raggiungi la piena realizzazione quando tre bisogni primari sono soddisfatti: autonomia, competenza e relazione. I tuoi valori definiscono a cosa destinare queste risorse.',
  steps:[
  {t:'text', art:'compass', h:'Cosa ti muove nel profondo', body:`<p>Gli psicologi Edward Deci e Richard Ryan hanno formulato la <b>teoria dell\'autodeterminazione</b>. Essa stabilisce che le persone fioriscono quando trovano appagamento tre bisogni psicologici essenziali:</p><ul><li><b>Autonomia:</b> sentire che le proprie azioni dipendono da una scelta autentica</li><li><b>Competenza:</b> sentirsi capaci, efficaci e in costante crescita</li><li><b>Relazione:</b> sentirsi legati, compresi e vicini agli altri</li></ul>`},
  {t:'ex', kind:'survey', save:'sdt', scale:'agree', time:'~2 min', sumLabel:'Bisogni psicologici', h:'In che misura sono soddisfatti i tuoi bisogni?', resultH:'La tua situazione attuale',
   intro:'9 affermazioni relative alla tua vita nelle ultime settimane.',
   note:'Questionario di riflessione creato per questo corso sulla scorta della teoria dell\'autodeterminazione. Fotografa la tua condizione attuale, non un tratto immutabile.',
   scales:{
    au:{name:'Autonomia', low:'Potresti avvertire di agire troppo spesso per dovere. Recuperare piccole scelte personali aiuta a ristabilire il controllo.', mid:'Godi di una discreta libertà di decisione, sebbene non in tutti i campi del tuo quotidiano.', high:'Senti che la tua vita rispecchia pienamente le tue reali convinzioni e desideri.', str:'Spiccata percezione di libertà e autodeterminazione', tip:'Individua questa settimana un ambito, anche piccolo, in cui compiere una scelta del tutto personale.'},
    co:{name:'Competenza', low:'Potresti attraversare una fase di dubbi sulle tue capacità. Fissare traguardi realistici e circoscritti riaccende la fiducia.', mid:'Ti percepisci sicuro ed efficace in alcune aree, mentre in altre avverti incertezza.', high:'Ti senti competente e all\'altezza dei tuoi compiti, percependo una crescita tangibile.', str:'Fiducia e padronanza delle proprie capacità', tip:'Stabilisci un obiettivo semplice da chiudere nell\'arco di una sola giornata e concediti di riconoscerne il completamento.'},
    re:{name:'Relazione', low:'Potresti sentirti poco connesso con le persone nell\'ultimo periodo. Anche una sola chiacchierata autentica può fare la differenza.', mid:'Intrattieni legami affettivi solidi, pur sentendo talvolta il desiderio di relazioni più profonde.', high:'Vivi una vicinanza calorosa con le persone a te care e sai di poter contare sulla loro presenza.', str:'Relazioni autentiche, profonde e supportive', tip:'Scrivi o telefona a una persona questa settimana con il semplice intento di scambiare due parole, senza un motivo formale.'}
   },
   items:[
    {t:'Mi sento libero di decidere come impostare il mio lavoro o il mio studio.', k:'au'},
    {t:'Mi sento competente e all\'altezza nella maggioranza delle cose che svolgo.', k:'co'},
    {t:'Avverto una sincera vicinanza con le persone che ho attorno.', k:'re'},
    {t:'Mi ritrovo spesso a fare cose unicamente perché vi sono costretto.', k:'au', r:1},
    {t:'Provo spesso la sensazione di non essere all\'altezza.', k:'co', r:1},
    {t:'Mi capita di sentirmi solo, persino in mezzo ad altra gente.', k:'re', r:1},
    {t:'La mia vita quotidiana rispecchia ciò che desidero nel profondo.', k:'au'},
    {t:'Di recente ho realizzato o imparato qualcosa di cui vado fiero.', k:'co'},
    {t:'Ci sono persone sulle quali posso contare in caso di bisogno.', k:'re'}
   ]},
  {t:'text', h:'I valori: la tua bussola interiore', body:`<p>Lo psicologo Shalom Schwartz ha mappato i sistemi di valori in decine di culture diverse, individuando <b>dieci valori fondamentali</b> universali. Ognuno di noi li riconosce tutti, ma li dispone secondo una specifica scala di priorità.</p><p>Alcuni valori si collocano in polarità opposte: <b>libertà e novità</b> contro <b>sicurezza e tradizione</b>; <b>affermazione personale</b> contro <b>cura del prossimo</b>.</p>`},
  {t:'ex', kind:'cardsort', save:'values', time:'~2 min', sumLabel:'Valori cardine', h:'Ordina i tuoi valori', intro:'Scegli i tre valori che consideri prioritari, poi individua i due a cui dai minore importanza.',
   values:[
    {id:'sd', name:'Autonomia', desc:'Libertà di pensare e agire con indipendenza, creatività'},
    {id:'st', name:'Stimolazione', desc:'Novità, dinamismo, entusiasmo e sfide aperte'},
    {id:'he', name:'Edonismo', desc:'Piacere personale e gratificazione dei sensi'},
    {id:'ac', name:'Successo', desc:'Realizzazione individuale e dimostrazione di competenza'},
    {id:'po', name:'Potere', desc:'Prestigio, influenza e guida delle risorse'},
    {id:'se', name:'Sicurezza', desc:'Incolumità, armonia e stabilità dell\'ambiente circostante'},
    {id:'cf', name:'Conformismo', desc:'Rispetto delle norme ed evitamento di azioni dannose o sgradite'},
    {id:'tr', name:'Tradizione', desc:'Rispetto, devozione e accettazione di usanze, cultura o fedi'},
    {id:'be', name:'Benevolenza', desc:'Premura e attenzione per il benessere delle persone vicine'},
    {id:'un', name:'Universalismo', desc:'Giustizia, tolleranza, cura del creato e di tutti gli esseri umani'}
   ],
   axes:[
    {a:['sd','st','he'], b:['se','cf','tr'], aTxt:'Mostri un orientamento verso l\'<b>apertura al cambiamento</b>: libertà, esplorazione e percorsi individuali contano per te più della stabilità.', bTxt:'Mostri un orientamento verso la <b>conservazione</b>: sicurezza, regole chiare e continuità pesano più della novità.', eq:'Mantieni un bilanciamento tra <b>libertà e stabilità</b>, senza che una polarità prenda il sopravvento sull\'altra.'},
    {a:['ac','po'], b:['be','un'], aTxt:'Mostri un orientamento verso l\'<b>autoaffermazione</b>: successo personale e autorevolezza sono per te potenti motori di spinta.', bTxt:'Mostri un orientamento verso l\'<b>autotrascendenza</b>: premura per gli altri ed equità orientano gran parte delle tue decisioni.', eq:'Trovi una sintesi equilibrata tra <b>autoaffermazione e dedizione agli altri</b>.'}
   ]},
  {t:'tip', h:'Vivi secondo i tuoi valori', list:['Guarda i tuoi tre valori primari: a quale di essi dedichi meno spazio durante la settimana?','Pianifica una singola azione nei prossimi sette giorni per alimentarlo concretamente.','Di fronte a una decisione incerta, domandati quale scelta risuona meglio con i tuoi valori essenziali.']},
  {t:'sum', points:['Autonomia, competenza e relazione sono bisogni psicologici indispensabili per realizzarsi.','Dieci valori cardine attraversano le diverse culture, con gerarchie uniche per ogni individuo.','I valori presentano tensioni reciproche; le tue scelte concrete riflettono le tue reali priorità.']}
  ]},
/* ---------------- 7 ---------------- */
{ id:'p7', topic:'portrait', min:5, title:'Il tuo profilo di pensiero',
  takeaway:'Un profilo è una fotografia del presente, non una sentenza immutabile. Ripeti le verifiche tra qualche mese per osservare cosa è cambiato.',
  steps:[
  {t:'text', art:'radar', h:'Un quadro coerente', body:`<p>Hai approfondito personalità, emozioni, gestione dello stress, modalità di ragionamento, scelte, bisogni e valori. Ora integriamo le tue risposte in un quadro unitario.</p><p>Nel consultarlo, tieni a mente questo: è la fotografia di come osservi te stesso oggi, non un verdetto definitivo sul tuo potenziale.</p>`},
  {t:'portrait'},
  {t:'tip', h:'Come valorizzare il tuo profilo', list:['Scegli uno dei tuoi punti di forza e impiegalo intenzionalmente durante questa settimana.','Individua un suggerimento di crescita e sperimental conquesta prospettiva per sette giorni.','Mostra l\'esito a qualcuno che ti conosce intimamente. Condivide questo ritratto?','Ripeti le misurazioni tra tre mesi per valutare le tue evoluzioni.']}
  ]}
]
};