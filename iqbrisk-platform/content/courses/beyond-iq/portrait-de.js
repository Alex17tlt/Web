// portrait-de.js
window.COURSE = {
id: 'portrait-v1', lang: 'de',
title: 'Jenseits des IQ: Dein <em>Denkprofil</em>',
sub: 'Der IQ zeigt, wie gut du Probleme löst. Dieser Kurs zeigt, wie du denkst: deine Persönlichkeit, Emotionen, Denkstile und Entscheidungen. Ein wissenschaftlich fundierter Test pro Lektion und am Ende dein vollständiges Denkprofil.',
topics: [
  {id:'personality', name:'Persönlichkeit', c:'#6D3DF2', bg:'linear-gradient(135deg,#7B4DF5,#5A2FD6)'},
  {id:'emotions', name:'Emotionen & Stress', c:'#D9466F', bg:'linear-gradient(135deg,#F2668B,#D23D67)'},
  {id:'thinking', name:'Denken & Entscheiden', c:'#4B5BF0', bg:'linear-gradient(135deg,#5B6BF5,#3E46D6)'},
  {id:'motivation', name:'Motivation & Werte', c:'#0FA88B', bg:'linear-gradient(135deg,#25D0AE,#0E9E83)'},
  {id:'portrait', name:'Dein Profil', c:'#6D3DF2', bg:'linear-gradient(115deg,#6D3DF2,#17C3A2)'}
],
ui: {
  course:'Kurs', nLessons:'{n} Lektionen', minutes:'~{n} Min.', level:'Kein Richtig oder Falsch', progress:'{n}/{t} erledigt',
  startCourse:'Kurs starten', continueL:'Weiter: Lektion {n}', reviewCourse:'Kurs wiederholen', youLearn:'Was dein Profil enthalten wird', lessonsH:'Lektionen',
  minShort:'{n} Min.', completed:'Abgeschlossen', upNext:'Als Nächstes', reset:'Fortschritt und Profil zurücksetzen', close:'Schließen',
  cont:'Weiter', finish:'Lektion abschließen', skip:'Diese Übung überspringen', start:'Start', check:'Prüfen', tryAgain:'Nochmal durchführen', done:'Fertig', back:'← Zurück',
  nextQ:'Nächste Frage', seeResult:'Ergebnis ansehen', hint:'Hinweis anzeigen', nextStep:'Nächster Schritt',
  tryToday:'Heute ausprobieren', quickCheck:'Schnellcheck', keyPoints:'Kernpunkte', recap:'Was du gelernt hast', exercise:'Test',
  right:'Richtig!', notQuite:'Nicht ganz', yourResult:'Dein Ergebnis', yourScore:'Deine Punktzahl', qOf:'{n} von {t}',
  setPerfect:'Hervorragendes Ergebnis.', setGood:'Gutes Ergebnis. Lies dir die Erklärungen zu den verpassten Fragen durch.', setLow:'Diese Aufgaben sind knifflig. Die Erklärungen zeigen, worauf es ankommt.',
  lessonN:'Lektion {n}', lessonDone:'Lektion abgeschlossen!', courseDone:'Dein Denkprofil ist fertig!', courseDoneTxt:'Du kannst jederzeit von der Kursseite darauf zugreifen und jeden Test wiederholen, um dein Profil zu aktualisieren.',
  yourResults:'In deinem Profil gespeichert', quizScore:'Schnellchecks', remember:'Merke dir', nextLesson:'Weiter: Lektion {n}', backCourse:'Zurück zum Kurs',
  scales:{
    acc:['Sehr unzutreffend','Eher unzutreffend','Weder zutreffend noch unzutreffend','Eher zutreffend','Sehr zutreffend'],
    agree:['Stimme überhaupt nicht zu','Stimme nicht zu','Neutral','Stimme zu','Stimme voll und ganz zu'],
    freq:['Nie','Selten','Manchmal','Oft','Fast immer']
  },
  nStatements:'{n} Aussagen · ca. {m} Min.', yourProfile:'Dein Profil', savedToPortrait:'gespeichert',
  scaleNote:'Werte zeigen deine Position auf einer Skala von 0 bis 100. Sie sind kein Vergleich mit anderen Personen.',
  bands:{low:'Niedrig', mid:'Mittel', high:'Hoch'}, whichPick:'Was würdest du wählen?',
  pickTop:'Wähle die 3 Werte, die dir am wichtigsten sind', pickLow:'Wähle nun die 2 Werte, die dir am wenigsten wichtig sind', chosenOf:'Ausgewählt: {n} von {t}',
  topValues:'Deine wichtigsten Werte', lowValues:'Am wenigsten wichtig', valueAxes:'Was das über dich aussagt',
  myPortrait:'Mein Denkprofil', portraitFilled:'{n} von {t} Abschnitten ausgefüllt', openLesson:'Lektion öffnen'
},
portrait: {
  kicker:'Jenseits des IQ', h:'Dein <em>Denkprofil</em>', sub:'Erstellt anhand deiner Antworten vom {d}. {n} von {t} Abschnitten ausgefüllt.',
  empty:'Schließe Lektion {n} ab, um diesen Abschnitt auszufüllen.',
  strengthsH:'Deine Stärken', growthH:'Entwicklungsimpulse',
  disclaimer:'Dieses Profil ist eine pädagogische Selbsteinschätzung. Der Persönlichkeitsteil nutzt das Mini-IPIP, einen offenen wissenschaftlichen Fragebogen. Die anderen Abschnitte nutzen Reflexionsfragebögen, die speziell für diesen Kurs verfasst wurden; sie sind keine validierten klinischen Tests. Nichts hier stellt eine Diagnose dar. Wende dich bei persönlichen Belastungen an eine qualifizierte psychologische Fachkraft.',
  sections:[
    {save:'big5', type:'radar', topic:'personality', title:'Persönlichkeitsmerkmale'},
    {save:'ei', type:'bars', topic:'emotions', title:'Emotionale Intelligenz'},
    {save:'emo', type:'score', topic:'emotions', title:'Emotionaler Wortschatz', label:'Präzise Gefühlswörter', high:'Du benennst Gefühle sehr treffend. Das hilft dir, sie zu verstehen und bewusst zu steuern.', mid:'Du findest oft das passende Wort. Baue deinen emotionalen Wortschatz weiter aus.', low:'Versuche, Gefühle präziser zu benennen. „Genervt“ und „enttäuscht“ verlangen nach ganz anderen Reaktionen.'},
    {save:'coping', type:'bars', topic:'emotions', title:'Umgang mit Stress'},
    {save:'think', type:'bars', topic:'thinking', title:'Denkstil'},
    {save:'crt', type:'score', topic:'thinking', title:'Reflexionsaufgaben', label:'Richtig gelöst', lureLabel:'Der Spontanantwort erlegen', high:'Du durchschaust die verlockende Spontanantwort und prüfst nach. Sehr ausgeprägtes reflexives Denken.', mid:'Du hältst oft inne, um deine erste Eingebung zu prüfen. Ein wenig mehr Geduld hilft bei kniffligen Problemen.', low:'Du verlässt dich stark auf den ersten Eindruck. Halte bei wichtigen Entscheidungen kurz inne und prüfe noch einmal nach.'},
    {save:'risk', type:'bars', topic:'thinking', title:'Entscheidungen: Risiko, Verluste, Geduld'},
    {save:'sdt', type:'bars', topic:'motivation', title:'Psychologische Grundbedürfnisse'},
    {save:'values', type:'values', topic:'motivation', title:'Grundwerte'}
  ]
},
lessons: [
/* ---------------- 1 ---------------- */
{ id:'p1', topic:'personality', min:12, title:'Persönlichkeit: Die Big Five',
  takeaway:'Deine Persönlichkeit setzt sich aus fünf Merkmalen zusammen, jedes auf einem Kontinuum. Keine Ausprägung ist besser als eine andere: Jede bringt eigene Stärken mit.',
  steps:[
  {t:'text', art:'radar', h:'Wie die Psychologie Persönlichkeit beschreibt', body:`<p>Wenn Psychologen Tests durchführen, geht es nicht darum, Menschen in Schubladen zu stecken. Das Ziel ist es, <b>stabile Muster</b> zu erfassen: wie du typischerweise denkst, fühlst und handelst.</p><p>In diesem Kurs erstellst du Schritt für Schritt dein eigenes Denkprofil. Jede Lektion ergänzt einen weiteren Baustein.</p>`},
  {t:'tip', kicker:'Vor dem Start', h:'So erhältst du ein aussagekräftiges Profil', list:['Antworte so, wie du wirklich bist – nicht so, wie du gerne wärst.','Entscheide nach der ersten spontanen Reaktion. Grüble nicht zu lange.','Es gibt keine richtigen oder falschen Antworten.','Deine Eingaben verbleiben vollständig in deinem Browser.']},
  {t:'text', h:'Das Modell der Big Five', body:`<p>Forschende analysierten Tausende Begriffe, mit denen sich Menschen gegenseitig beschreiben, und stellten fest, dass sie sich in <b>fünf Hauptdimensionen</b> bündeln. Dieses Modell, die Big Five, ist heute der weltweite Standard in der Persönlichkeitsforschung.</p><ul><li><b>Offenheit:</b> Neugier, Fantasie, Interesse an neuen Ideen</li><li><b>Gewissenhaftigkeit:</b> Organisation, Zuverlässigkeit, Selbstdisziplin</li><li><b>Extraversion:</b> Kontaktfreude, Energie im Beisammensein mit Menschen</li><li><b>Verträglichkeit:</b> Wärme, Empathie, Kooperationsbereitschaft</li><li><b>Emotionale Stabilität:</b> Gelassenheit, psychische Widerstandskraft bei Stress</li></ul>`},
  {t:'ex', kind:'survey', save:'big5', scale:'acc', time:'~3 min', sumLabel:'Persönlichkeitsmerkmale', h:'Dein Big-Five-Profil',
   intro:'20 Aussagen aus dem Mini-IPIP, einem kurzen wissenschaftlichen Fragebogen des International Personality Item Pool. Bewerte, wie zutreffend jede Aussage auf dich ist.',
   stem:'Wie zutreffend beschreibt dich das?',
   scales:{
    O:{name:'Offenheit', short:'Offen', lo:'Praktisch', hi:'Neugierig', low:'Du bevorzugst das Vertraute und Praktische gegenüber abstrakten Theorien und Tagträumereien.', mid:'Du verbindest Neugier mit Pragmatismus: offen für neue Ideen, wenn sie praxistauglich sind.', high:'Du bist neugierig und fantasievoll; du schätzt Denkanstöße, Kunst und neue Erfahrungen.', str:'Neugier und Vorstellungskraft', tip:'Erweitere deine Komfortzone im Kleinen: ein neues Buchgenre, eine andere Route oder ein neues Rezept pro Woche.'},
    C:{name:'Gewissenhaftigkeit', short:'Gewiss.', lo:'Spontan', hi:'Strukturiert', low:'Du bist flexibel und spontan. Feste Pläne und Routinen empfindest du mitunter als einengend.', mid:'Du kannst strukturiert arbeiten, wenn es darauf ankommt, und locker bleiben, wenn nicht.', high:'Du bist organisiert, zuverlässig, planst vorausschauend und bringst Dinge zu Ende.', str:'Zuverlässigkeit und Selbstdisziplin', tip:'Nutze ein einfaches System: Notiere dir jeden Morgen deine drei wichtigsten Prioritäten.'},
    E:{name:'Extraversion', short:'Extra.', lo:'Zurückhaltend', hi:'Kontaktfreudig', low:'Du tankst Energie für dich allein auf und bevorzugst tiefgehende Gespräche im kleinen Kreis.', mid:'Du fühlst dich sowohl in Gesellschaft als auch für dich allein wohl, je nach Situation.', high:'Du ziehst Energie aus dem Kontakt mit Menschen, knüpfst mühelos Kontakte und stehst gern im Mittelpunkt.', str:'Soziale Energie und Initiative'},
    A:{name:'Verträglichkeit', short:'Vertr.', lo:'Direkt', hi:'Herzlich', low:'Du bist direkt und unabhängig; Fakten stehen für dich vor Befindlichkeiten.', mid:'Du bist freundlich, kannst aber deinen Standpunkt vertreten, wenn es nötig ist.', high:'Du bist warmherzig und fürsorglich, nimmst Gefühle anderer wahr und schätzt Harmonie.', str:'Empathie und Kooperation', tip:'Stelle bei Meinungsverschiedenheiten eine echte Nachfrage zur Perspektive deines Gegenübers, bevor du antwortest.'},
    S:{name:'Emotionale Stabilität', short:'Stabil', lo:'Sensibel', hi:'Gelassen', low:'Du erlebst Gefühle intensiv und lässt dich leichter verunsichern oder stressen.', mid:'Du bist im Allgemeinen ausgeglichen, auch wenn Stress dich gelegentlich aus der Bahn werfen kann.', high:'Du bleibst auch unter Druck ruhig und erholst dich nach Rückschlägen schnell wieder.', str:'Gelassenheit unter Druck', tip:'Stärke deine innere Ruhe mit einfachen Alltagsroutinen: Schlaf, Bewegung und ein paar tiefe Atemzüge vor jeder Reaktion.'}
   },
   items:[
    {t:'Ich bin der Mittelpunkt jeder Party.', k:'E'}, /* CHECK: Mini-IPIP */
    {t:'Ich fühle mit anderen mit.', k:'A'}, /* CHECK: Mini-IPIP */
    {t:'Ich erledige Aufgaben sofort.', k:'C'}, /* CHECK: Mini-IPIP */
    {t:'Ich habe häufige Stimmungsschwankungen.', k:'S', r:1}, /* CHECK: Mini-IPIP */
    {t:'Ich habe eine lebhafte Fantasie.', k:'O'}, /* CHECK: Mini-IPIP */
    {t:'Ich rede nicht viel.', k:'E', r:1}, /* CHECK: Mini-IPIP */
    {t:'Die Probleme anderer interessieren mich nicht.', k:'A', r:1}, /* CHECK: Mini-IPIP */
    {t:'Ich vergesse oft, Dinge an ihren Platz zurückzulegen.', k:'C', r:1}, /* CHECK: Mini-IPIP */
    {t:'Ich bin meistens entspannt.', k:'S'}, /* CHECK: Mini-IPIP */
    {t:'Ich habe kein Interesse an abstrakten Ideen.', k:'O', r:1}, /* CHECK: Mini-IPIP */
    {t:'Auf Partys unterhalte ich mich mit vielen verschiedenen Leuten.', k:'E'}, /* CHECK: Mini-IPIP */
    {t:'Ich spüre die Emotionen anderer.', k:'A'}, /* CHECK: Mini-IPIP */
    {t:'Ich mag Ordnung.', k:'C'}, /* CHECK: Mini-IPIP */
    {t:'Ich gerate leicht aus der Fassung.', k:'S', r:1}, /* CHECK: Mini-IPIP */
    {t:'Ich habe Schwierigkeiten, abstrakte Ideen zu verstehen.', k:'O', r:1}, /* CHECK: Mini-IPIP */
    {t:'Ich halte mich im Hintergrund.', k:'E', r:1}, /* CHECK: Mini-IPIP */
    {t:'Ich interessiere mich nicht wirklich für andere.', k:'A', r:1}, /* CHECK: Mini-IPIP */
    {t:'Ich bringe Dinge durcheinander.', k:'C', r:1}, /* CHECK: Mini-IPIP */
    {t:'Ich fühle mich selten niedergeschlagen.', k:'S'}, /* CHECK: Mini-IPIP */
    {t:'Ich habe keine gute Vorstellungskraft.', k:'O', r:1} /* CHECK: Mini-IPIP */
   ]},
  {t:'text', h:'So liest du dein Profil', body:`<p>Jedes Merkmal ist ein <b>Spektrum</b>, kein starrer Stempel. Eine niedrige Extraversion ist keineswegs negativ: Sie geht oft mit Tiefgang und hoher Konzentration einher. Hohe Verträglichkeit bringt Wärme, kann es aber erschweren, Grenzen zu setzen.</p><p>Persönlichkeitsmerkmale sind im Erwachsenenalter recht stabil, verändern sich über die Lebensspanne jedoch langsam weiter. Zwillingsstudien deuten darauf hin, dass etwa die Hälfte der Unterschiede genetisch bedingt ist und die andere Hälfte auf Lebenserfahrungen zurückgeht.</p>`},
  {t:'quiz', q:'Jemand erzielt einen niedrigen Wert bei Extraversion. Was bedeutet das am ehesten?', opts:['Die Person ist schüchtern und unglücklich','Sie lädt ihre Akkus allein auf und schätzt kleinere Runden','Sie mag keine Menschen','Ihr fehlt es an Selbstvertrauen'], a:1, why:'Introversion beschreibt, woraus man mentale Energie schöpft – nicht mangelnde Kontaktfreude oder fehlendes Selbstbewusstsein.'},
  {t:'sum', points:['Die Big Five beschreiben die Persönlichkeit anhand von fünf Dimensionen auf einem Spektrum.','Jede Ausprägung hat spezifische Stärken und Herausforderungen.','Merkmale sind relativ stabil, wandeln sich im Laufe des Lebens aber allmählich.']}
  ]},
/* ---------------- 2 ---------------- */
{ id:'p2', topic:'emotions', min:10, title:'Emotionale Intelligenz',
  takeaway:'Emotionale Intelligenz beginnt damit, Gefühle präzise zu benennen. Je exakter du sie fasst, desto besser kannst du mit ihnen umgehen.',
  steps:[
  {t:'text', art:'wave', h:'Was ist emotionale Intelligenz?', body:`<p>Die Psychologen Peter Salovey und John Mayer prägten den Begriff 1990; Daniel Goleman machte ihn 1995 weltweit bekannt. Es ist die Fähigkeit, <b>eigene und fremde Gefühle wahrzunehmen, zu verstehen und zu regulieren</b>.</p><p>Ein gängiges Modell umfasst vier Bereiche: Selbstwahrnehmung, Empathie, Selbstregulation und soziale Kompetenz.</p>`},
  {t:'ex', kind:'survey', save:'ei', scale:'agree', time:'~2 min', sumLabel:'Emotionale Intelligenz', h:'Deine emotionalen Kompetenzen',
   intro:'12 Aussagen. Gib an, wie sehr du jeder einzelnen zustimmst.',
   note:'Dies ist ein Reflexionsfragebogen für diesen Kurs auf Basis des 4-Komponenten-Modells. Er stellt keinen klinisch validierten Test dar.',
   scales:{
    aw:{name:'Selbstwahrnehmung', low:'Eigene Gefühle sind für dich oft schwer greifbar. Sie präzise zu benennen, ist eine Fähigkeit, die man trainieren kann.', mid:'Du weißt meistens, was du fühlst, auch wenn dich manche Stimmungen unerwartet treffen.', high:'Du erkennst deine Emotionen schnell und verstehst, wie sie deine Entscheidungen beeinflussen.', str:'Klares Gespür für eigene Gefühle', tip:'Halte dreimal am Tag inne und beschreibe dein aktuelles Gefühl mit einem einzigen präzisen Wort.'},
    em:{name:'Empathie', low:'Die Gefühle anderer sind für dich oft schwer einzuschätzen. Direktes Nachfragen verschafft Klarheit.', mid:'Du spürst oft, wie es anderen geht – besonders bei Menschen, die dir nahestehen.', high:'Du kannst andere Menschen sehr gut lesen, selbst wenn sie ihre Gefühle nicht offen aussprechen.', str:'Einfühlungsvermögen in andere', tip:'Versuche im Gespräch das Gefühl des Gegenübers zu spiegeln: „Das klingt wirklich frustrierend.“'},
    rg:{name:'Selbstregulation', low:'Starke Emotionen übernehmen schnell die Kontrolle. Ein kurzes Innehalten vor dem Reagieren ist ein guter erster Schritt.', mid:'Du kannst dich meist beruhigen, auch wenn manche Stimmungen länger nachhallen.', high:'Du gewinnst schnell deine Ruhe zurück und bleibst auch in stressigen Momenten gelassen.', str:'Gelassenheit unter Druck', tip:'Wenn Emotionen hochkochen: Atme eine Minute lang bewusst langsam aus, bevor du antwortest.'},
    so:{name:'Soziale Kompetenz', low:'Schwierige Gespräche sind dir oft unangenehm, weshalb du ihnen womöglich aus dem Weg gehst.', mid:'Du meisterst die meisten sozialen Situationen souverän, auch wenn manche Klärungen Überwindung kosten.', high:'Du kannst Meinungsverschiedenheiten konstruktiv austragen und die Stimmung anderer heben.', str:'Umgang mit Beziehungen und Konflikten', tip:'Übe diese Woche eine ehrliche, aber wohlwollende Formulierung nach dem Muster: „Ich fühle mich…, wenn…“.'}
   },
   items:[
    {t:'Ich kann meistens genau benennen, was ich gerade fühle.', k:'aw'},
    {t:'Ich merke, wie sich jemand fühlt, selbst wenn die Person es nicht ausspricht.', k:'em'},
    {t:'Wenn ich wütend bin, kann ich mich recht schnell wieder beruhigen.', k:'rg'},
    {t:'Ich kann anderer Meinung sein, ohne die Beziehung zu belasten.', k:'so'},
    {t:'Manchmal bin ich bedrückt, ohne zu wissen, warum.', k:'aw', r:1},
    {t:'Ich bin oft überrascht darüber, wie andere reagieren.', k:'em', r:1},
    {t:'Schlechte Stimmungen halten bei mir oft lange an.', k:'rg', r:1},
    {t:'Es fällt mir leicht, andere aufzumuntern.', k:'so'},
    {t:'Ich nehme wahr, wie meine Laune meine Entscheidungen beeinflusst.', k:'aw'},
    {t:'Andere kommen oft zu mir, um über ihre Probleme zu sprechen.', k:'em'},
    {t:'Ich kann auch unter Druck ruhig bleiben.', k:'rg'},
    {t:'Ich gehe schwierigen Gesprächen aus dem Weg, selbst wenn sie wichtig wären.', k:'so', r:1}
   ]},
  {t:'text', h:'Die Kraft des treffenden Begriffs', body:`<p>Die Psychologin Lisa Feldman Barrett nennt es <b>emotionale Granularität</b>: Die Fähigkeit, feine Nuancen zwischen ähnlichen Gefühlen zu unterscheiden. Studien belegen, dass Menschen, die ihre Emotionen präzise benennen, besser mit ihnen umgehen können.</p><div class="ex-box">„Ich fühle mich schlecht“ gibt keinerlei Orientierung.<br>„Ich bin <b>enttäuscht</b>“ verweist auf eine unerfüllte Erwartung. „Ich bin <b>besorgt</b>“ weist auf eine drohende Gefahr hin.</div>`},
  {t:'ex', kind:'set', style:'plain', save:'emo', key:'emo', sumLabel:'Emotionaler Wortschatz: <b>{n}/{t}</b>', time:'~2 min', h:'Finde das präzise Wort', intro:'Lies jede Situation und wähle das Gefühlswort, das am besten dazu passt.', items:[
    {q:'Du hast hart an einem Projekt gearbeitet, und ein Kollege heimst vor allen das Lob dafür ein.', opts:['Traurig','Verbittert','Müde','Überrascht'], a:1, why:'Verbitterung oder Groll entsteht durch ungerechte Behandlung. Das Wort benennt das eigentliche Problem: mangelnde Fairness.'},
    {q:'Du hast morgen ein wichtiges Vorstellungsgespräch und liest deine Notizen ununterbrochen durch.', opts:['Wütend','Gelangweilt','Ängstlich','Schuldig'], a:2, why:'Zukunftsbezogene Ängstlichkeit richtet sich auf eine mögliche Bedrohung. Sie führt oft zu übermäßigem Kontrollieren und Vorbereiten.'},
    {q:'Du hast etwas Unfaires zu einem Freund gesagt und musst immer wieder daran denken.', opts:['Schuldig','Eifersüchtig','Stolz','Einsam'], a:0, why:'Schuldgefühle beziehen sich auf ein eigenes Fehlverhalten. Sie motivieren dazu, etwas wiedergutzumachen – etwa durch eine Entschuldigung.'},
    {q:'Ein Freund erzählt von einem riesigen Erfolg, und ein Teil von dir wünscht sich insgeheim, es wäre dir passiert.', opts:['Glücklich','Gelassen','Neidisch','Besorgt'], a:2, why:'Neid bedeutet, etwas haben zu wollen, das einem anderen gehört. Das ist menschlich und zeigt dir, was dir selbst wichtig ist.'},
    {q:'Du bringst eine langwierige, stressige Aufgabe endlich erfolgreich zu Ende.', opts:['Erleichtert','Verlegen','Einsam','Nostalgisch'], a:0, why:'Erleichterung ist das Loslassen von Anspannung, wenn eine Belastung oder Sorge wegfällt.'},
    {q:'Du schaust dir alte Fotos aus deiner Schulzeit an.', opts:['Neidisch','Nostalgisch','Ängstlich','Verbittert'], a:1, why:'Nostalgie ist ein wehmütig-schönes Sehnen nach vergangenen Zeiten.'}]},
  {t:'tip', h:'Erweitere deinen emotionalen Wortschatz', list:['Wenn du dich „schlecht“ fühlst, frage dich: Ist es Trauer, Wut, Angst, Scham oder Erschöpfung?','Gehe eine Stufe tiefer: Aus Wut wird gereizt, verbittert oder frustriert.','Erkenne das Bedürfnis dahinter: Ruhe, Unterstützung, Gerechtigkeit oder Sicherheit?']},
  {t:'sum', points:['Emotionale Intelligenz bedeutet, Gefühle wahrzunehmen, zu verstehen und zu regulieren.','Sie umfasst vier Dimensionen: Selbstwahrnehmung, Empathie, Selbstregulation und soziale Kompetenz.','Präzise Gefühlswörter machen Emotionen handhabbar.']}
  ]},
/* ---------------- 3 ---------------- */
{ id:'p3', topic:'emotions', min:10, title:'Stress und Bewältigung',
  takeaway:'Stress entsteht nicht allein durch äußere Ereignisse, sondern durch deine Bewertung. Problemlösung, soziale Unterstützung und Neubewertung helfen langfristig am meisten; Grübeln hält den Stress aufrecht.',
  steps:[
  {t:'text', art:'focus', h:'Was Stress im Körper bewirkt', body:`<p>Bei Gefahr bereitet sich dein Körper auf <b>Kampf oder Flucht</b> vor: Das Herz schlägt schneller, Muskeln spannen sich an, der Tunnelblick setzt ein. Unseren Vorfahren sicherte das das Überleben – heutigen Belastungen wie Deadlines oder Streitigkeiten begegnet man jedoch selten durch Wegrennen.</p><p>Die Psychologen Richard Lazarus und Susan Folkman zeigten, dass Stress davon abhängt, wie wir Situationen <b>bewerten</b>: Als wie bedrohlich stufen wir sie ein und trauen wir uns zu, sie zu bewältigen?</p>`},
  {t:'ex', kind:'survey', save:'coping', scale:'freq', time:'~2 min', sumLabel:'Bewältigungsstile', h:'Wie bewältigst du Herausforderungen?', resultH:'Dein Bewältigungsprofil',
   intro:'15 Aussagen zu deinen typischen Reaktionen auf Stress. Denke dabei an stressige Situationen der letzten Zeit.', stem:'Wenn etwas Stressiges passiert, dann…',
   note:'Dies ist ein Reflexionsfragebogen für diesen Kurs auf Basis gängiger Coping-Strategien aus der Forschung. Er ist kein klinischer Test.',
   scales:{
    plan:{name:'Problemlösung', low:'Du beginnst selten mit einem festen Plan. Eine Aufgabe in kleine Teilschritte zu zerlegen, nimmt ihr den Schrecken.', mid:'Du packst Probleme bisweilen direkt an der Wurzel an.', high:'Du wirst aktiv: Du planst, sammelst Informationen und packst das Problem systematisch an.', str:'Strukturierte Problemlösung', tip:'Schreibe bei Stress das Problem auf und lege einen einzigen kleinen nächsten Schritt fest.'},
    support:{name:'Unterstützung suchen', low:'Du neigst dazu, Stress mit dir allein auszumachen. Geteilte Sorgen fühlen sich oft leichter an.', mid:'Manchmal wendest du dich an andere, wenn es brenzlig wird.', high:'Du suchst aktiv Rat und Trost bei Menschen, denen du vertraust.', str:'Aktives Suchen von Unterstützung', tip:'Lege eine Person fest, die du in schwierigen Momenten anrufen kannst, und sprich offen mit ihr darüber.'},
    reframe:{name:'Neubewertung', low:'Es fällt dir mitunter schwer, einer belastenden Situation etwas Positives abzugewinnen.', mid:'Manchmal gelingt es dir, die Dinge aus einer übergeordneten Perspektive zu betrachten.', high:'Du suchst nach Sinn, Lernchancen und einem weiteren Blickwinkel.', str:'Das große Ganze im Blick behalten', tip:'Frage dich: Spielt das in einem Jahr noch eine Rolle? Was kann ich daraus lernen?'},
    avoid:{name:'Vermeidung', inv:1, low:'Du weichst Problemen selten aus – das hilft dir, sie rasch aus der Welt zu schaffen.', mid:'Manchmal schiebst du Dinge auf oder lenkst dich ab. Eine kurze Pause ist gesund; dauerhaftes Vermeiden schadet.', high:'Du lenkst dich häufig ab oder zögerst Aufgaben hinaus. Das verschafft kurze Erleichterung, vergrößert aber die Probleme.', tip:'Gönne dir eine bewusste kurze Pause und setze dir einen festen Zeitpunkt, an dem du weitermachst.'},
    rum:{name:'Grübeln', inv:1, low:'Du verstrickst dich selten in quälenden Gedankenschleifen.', mid:'Mitunter denkst du wiederholt über Vergangenes nach oder malst dir das Schlimmste aus.', high:'Du kaust Probleme oft wieder und wieder durch oder siehst schwarz – das verlängert die Belastung.', tip:'Ertappst du dich bei Gedankenschleifen, wechsle zur Frage: „Was kann ich im Moment konkret tun?“'}
   },
   items:[
    {t:'mache ich einen Plan und tue den ersten Schritt.', k:'plan'},
    {t:'spreche ich mit einer Vertrauensperson darüber.', k:'support'},
    {t:'überlege ich, was ich aus der Situation lernen kann.', k:'reframe'},
    {t:'versuche ich, gar nicht erst daran zu denken.', k:'avoid'},
    {t:'geht mir das Geschehene immer und immer wieder durch den Kopf.', k:'rum'},
    {t:'suche ich nach Informationen, die mir bei der Lösung helfen.', k:'plan'},
    {t:'bitte ich jemanden um Rat oder Unterstützung.', k:'support'},
    {t:'erinnere ich mich daran, dass dies in einem Jahr kaum noch zählen wird.', k:'reframe'},
    {t:'lenke ich mich mit Smartphone, Essen oder Fernsehen ab.', k:'avoid'},
    {t:'male ich mir den schlimmstmöglichen Ausgang aus.', k:'rum'},
    {t:'zerlege ich das Problem in kleinere Teilaufgaben.', k:'plan'},
    {t:'zeige ich nahestehenden Menschen offen, wie es mir geht.', k:'support'},
    {t:'versuche ich, die Angelegenheit aus einem anderen Blickwinkel zu betrachten.', k:'reframe'},
    {t:'schiebe ich es vor mir her, mich darum zu kümmern.', k:'avoid'},
    {t:'frage ich mich immer wieder, warum ausgerechnet mir das passieren musste.', k:'rum'}
   ]},
  {t:'text', h:'Welche Strategien wirklich helfen', body:`<p>Keine Bewältigungsstrategie ist in jeder Lage die richtige. Kurze Ablenkung kann vorübergehend entlasten, und manche Probleme lassen sich nun einmal nicht ändern.</p><p>Auf lange Sicht verknüpft die Forschung <b>Problemlösung, soziale Unterstützung und kognitive Neubewertung</b> mit höherem Wohlbefinden. Die Psychologin Susan Nolen-Hoeksema wies nach, dass <b>Grübeln</b> – das ständige Kreisen um Probleme – gedrückte Stimmungen deutlich verlängert.</p>`},
  {t:'ex', kind:'set', style:'plain', key:'reframe', sumLabel:'Übung zur Neubewertung: <b>{n}/{t}</b>', time:'~1 min', h:'Übe die kognitive Neubewertung', intro:'Wähle den Gedanken, der am realistischsten und hilfreichsten ist.', items:[
    {q:'Dir ist in einem Bericht, den deine Führungskraft bereits gelesen hat, ein Fehler unterlaufen.', opts:['Ich vermassle einfach immer alles.','Es ist ein Fehler. Ich korrigiere ihn und baue beim nächsten Mal eine zusätzliche Prüfung ein.','Das ist doch völlig egal.'], a:1, why:'Dieser Gedanke benennt das Problem nüchtern und führt zum Handeln, ohne in Katastrophendenken oder Verleugnung abzugleiten.'},
    {q:'Ein Freund hat seit zwei Tagen nicht auf deine Nachricht geantwortet.', opts:['Er muss stinksauer auf mich sein.','Er hat wahrscheinlich viel um die Ohren. Ich melde mich später noch einmal.','Ist mir ohnehin egal.'], a:1, why:'Hier werden naheliegende Alternativerklärungen erwogen, statt sofort vom Schlimmsten auszugehen.'},
    {q:'Du hast eine Stelle nicht bekommen, auf die du sehr gehofft hattest.', opts:['Ich tauge einfach für keinen Job.','Das tut weh. Was kann ich für die nächste Bewerbung daraus mitnehmen?','Das Unternehmen hat doch keine Ahnung.'], a:1, why:'Es erkennt die Enttäuschung an und leitet daraus einen konstruktiven nächsten Schritt ab.'}]},
  {t:'tip', h:'3-Minuten-Reset bei Stress', list:['Atme eine Minute lang bewusst länger aus als ein.','Benenne das Gefühl und den Auslöser in einem einzigen Satz.','Frage dich: Was liegt hier und jetzt in meiner Kontrolle?','Wähle eine kleine Handlung aus und setze sie direkt um.']},
  {t:'sum', points:['Stress hängt von deiner subjektiven Bewertung und den wahrgenommenen Bewältigungsmöglichkeiten ab.','Planvolles Handeln, Unterstützung und Neubewertung helfen auf lange Sicht am besten.','Kurzes Abschalten schadet nicht; dauerhafte Vermeidung und Grübeln verlängern den Stress.']}
  ]},
/* ---------------- 4 ---------------- */
{ id:'p4', topic:'thinking', min:10, title:'Denkstil: Intuition und Analyse',
  takeaway:'Intuition arbeitet blitzschnell und liegt in vertrauten Lagen oft richtig. Analyse ist langsamer und schützt vor Denkfallen. Die Kunst liegt im rechtzeitigen Umschalten.',
  steps:[
  {t:'text', art:'switch', h:'Zwei Modi des Denkens', body:`<p>Der Psychologe Daniel Kahneman unterscheidet zwei Denkmodi. <b>System 1</b> arbeitet schnell, automatisch und intuitiv. <b>System 2</b> arbeitet langsam, anstrengend und analytisch.</p><p>Wir brauchen beide: Die Intuition glänzt in vertrauten Umgebungen; die Analyse bewahrt uns vor Fehlern, wenn ein Problem nur oberflächlich einfach wirkt.</p>`},
  {t:'ex', kind:'set', style:'plain', save:'crt', key:'crt', sumLabel:'Reflexionsaufgaben: <b>{n}/{t}</b>', time:'~3 min', h:'Kurze Denkaufgaben mit Haken', intro:'Fünf kurze Denksportaufgaben im Stil des Cognitive Reflection Test von Shane Frederick. Die erste Antwort, die einem in den Sinn kommt, täuscht oft.', items:[
    {q:'Ein Kaffee und ein Keks kosten zusammen 3,30 $. Der Kaffee kostet 3,00 $ mehr als der Keks. Wie viel kostet der Keks?', opts:['0,30 $','0,15 $','0,10 $','0,20 $'], a:1, lure:0, why:'Prüfe den Spontaneinfall nach: Kostete der Keks 0,30 $, läge der Kaffee bei 3,30 $ und die Gesamtsumme bei 3,60 $. Das passt nicht. Die richtige Lösung: Der Keks kostet 0,15 $ und der Kaffee 3,00 $ mehr, also 3,15 $. Zusammen: 0,15 $ + 3,15 $ = 3,30 $.'},
    {q:'4 Drucker drucken 4 Seiten in 4 Minuten. Wie lange brauchen 50 Drucker für 50 Seiten?', opts:['50 Minuten','4 Minuten','12,5 Minuten','1 Minute'], a:1, lure:0, why:'Jeder Drucker druckt eine Seite in 4 Minuten. 50 Drucker drucken 50 Seiten somit in denselben 4 Minuten.'},
    {q:'Die Fläche von Algen auf einem Teich verdoppelt sich jeden Tag. Nach 30 Tagen ist der Teich komplett bedeckt. Wann war er zur Hälfte bedeckt?', opts:['Nach 15 Tagen','Nach 29 Tagen','Nach 20 Tagen','Nach 28 Tagen'], a:1, lure:0, why:'Bei täglicher Verdopplung war der Teich genau einen Tag vor der Vollbedeckung halb voll: An Tag 29.'},
    {q:'Bei einem Wettlauf überholst du die Person auf dem zweiten Platz. An welcher Position liegst du jetzt?', opts:['Erster','Zweiter','Dritter','Kommt darauf an'], a:1, lure:0, why:'Du hast den Platz der zweiten Person eingenommen – liegst also auf Rang zwei.'},
    {q:'Anna ist bei einem Lauf sowohl die 15.-schnellste als auch die 15.-langsamste Läuferin. Wie viele nehmen insgesamt teil?', opts:['30','29','31','15'], a:1, lure:0, why:'14 Personen sind schneller, 14 sind langsamer, plus Anna selbst: 29 Teilnehmende.'}]},
  {t:'text', h:'Warum die Spontanantwort so verführerisch ist', body:`<p>System 1 liefert blitzschnell ein Ergebnis, das sich <b>richtig anfühlt</b>. System 2 kann das überprüfen – aber nur, wenn wir überhaupt bemerken, dass eine Kontrolle nötig ist.</p><p>Diese Aufgaben messen die Neigung zum Innehalten, die sogenannte <b>kognitive Reflexion</b>. Das ist eine trainierbare Haltung, die mit einer simplen Frage wächst: „Moment mal – stimmt das wirklich?“</p>`},
  {t:'ex', kind:'survey', save:'think', scale:'agree', time:'~1 min', sumLabel:'Denkstil', h:'Wie denkst du am liebsten?', resultH:'Dein Denkstil',
   intro:'8 Aussagen darüber, wie du die Welt typischerweise erfasst und Entscheidungen triffst.',
   note:'Dies ist ein Reflexionsfragebogen für diesen Kurs, angelehnt an die Forschung zu intuitivem und analytischem Denken. Beide Stile haben ihren Wert.',
   scales:{
    an:{name:'Analytisches Denken', low:'Lange Analysen liegen dir selten. Bei wichtigen Schritten schützt dich eine knappe Checkliste vor Fehlern.', mid:'Du analysierst gründlich, wenn viel auf dem Spiel steht.', high:'Du durchdenkst Dinge gern systematisch, vergleichst Optionen und prüfst die Faktenlage.', str:'Sorgfältiges, analytisches Abwägen', tip:'Notiere dir bei wichtigen Entscheidungen zwei Optionen und stelle Vor- und Nachteile gegenüber.'},
    in:{name:'Intuitives Denken', low:'Du stützt dich selten auf dein Bauchgefühl und bevorzugst handfeste Belege.', mid:'Du vertraust deiner Intuition in bekannten Situationen und hinterfragst sie bei neuen.', high:'Du verlässt dich auf erste Eindrücke sowie dein Bauchgefühl und entscheidest oft schnell.', str:'Schnelles, intuitives Urteilsvermögen'}
   },
   items:[
    {t:'Ich durchdenke Probleme gern gründlich, bevor ich handle.', k:'an'},
    {t:'Ich vertraue meinem ersten Eindruck.', k:'in'},
    {t:'Aufgaben, die viel Nachdenken erfordern, machen mir Spaß.', k:'an'},
    {t:'Bei Entscheidungen verlasse ich mich oft auf mein Bauchgefühl.', k:'in'},
    {t:'Ich prüfe die Fakten, bevor ich etwas glaube.', k:'an'},
    {t:'Meine Vorahnungen erweisen sich meist als richtig.', k:'in'},
    {t:'Ich ziehe es vor, Optionen detailliert miteinander zu vergleichen.', k:'an'},
    {t:'Ich spüre oft die richtige Antwort, noch bevor ich sie begründen kann.', k:'in'}
   ]},
  {t:'tip', h:'Wann du auf System 2 umschalten solltest', list:['Die Entscheidung hat weitreichende Folgen oder lässt sich schwer rückgängig machen.','Die Situation ist völlig neu für dich.','Die Antwort scheint offensichtlich, doch jemand widerspricht dir.','Es geht um Zahlen, Wahrscheinlichkeiten oder größere Geldbeträge.']},
  {t:'sum', points:['System 1 arbeitet schnell und intuitiv; System 2 arbeitet langsam und analytisch.','Verlockende Spontanantworten können täuschen – kognitive Reflexion deckt das auf.','Kluge Denker nutzen Intuition in vertrauten Feldern und Analyse bei neuen Herausforderungen.']}
  ]},
/* ---------------- 5 ---------------- */
{ id:'p5', topic:'thinking', min:10, title:'Entscheidungen: Risiko, Verluste und Geduld',
  takeaway:'Die meisten Menschen empfinden Verluste schmerzhafter als gleich hohe Gewinne und wollen Belohnungen lieber sofort. Seine Tendenzen zu kennen, hilft, bewusster zu entscheiden.',
  steps:[
  {t:'text', art:'balance', h:'Wie wir unter Unsicherheit entscheiden', body:`<p>Die klassische Ökonomie ging davon aus, dass Menschen Wahrscheinlichkeiten und Erträge rein rational gegeneinander abwägen. 1979 wiesen die Psychologen Daniel Kahneman und Amos Tversky in ihrer <b>Prospect Theory</b> nach, dass reale Entscheidungen ganz anderen Mustern folgen.</p><p>In dieser Lektion triffst du einige kurze Entscheidungen. Es gibt kein Richtig oder Falsch: Sie spiegeln deinen persönlichen Stil wider.</p>`},
  {t:'ex', kind:'choices', save:'risk', time:'~2 min', sumLabel:'Entscheidungsstil', h:'Triff deine Wahl', resultH:'Dein Entscheidungsstil',
   intro:'15 fiktive finanzielle Entscheidungen. Wähle jeweils das, wofür du dich tatsächlich entscheiden würdest.',
   note:'Basiert auf klassischen verhaltensökonomischen Experimenten. Die Auswertung spiegelt dein Verhalten in diesem Test wider.',
   scales:{
    risk:{name:'Risikobereitschaft', lo:'Vorsichtig', hi:'Mutig', low:'Du ziehst den sicheren Betrag vor, selbst wenn ein Wagnis im Schnitt mehr einbrächte.', mid:'Du gehst Risiken ein, wenn die Chancen attraktiv genug sind.', high:'Du fühlst dich mit Risiken wohl und setzt auf die Chance auf größere Gewinne.', str:'Bereitschaft, kalkulierte Risiken einzugehen'},
    loss:{name:'Verlusttoleranz', lo:'Verlustscheu', hi:'Verlusttolerant', low:'Mögliche Verluste wiegen für dich schwer; du verlangst hohe Gewinnchancen, um ein Risiko einzugehen. Das ist weit verbreitet.', mid:'Du nimmst ein Verlustrisiko in Kauf, wenn der mögliche Gewinn deutlich überwiegt.', high:'Mögliche Verluste schrecken dich kaum ab, solange die Wette fair ist.', tip:'Wenn dich Verlustangst lähmt, stelle den realistischen Gewinn und Verlust direkt nebeneinander dar.'},
    patience:{name:'Geduld', lo:'Jetzt', hi:'Später', low:'Du ziehst die sofortige Belohnung stark vor, selbst wenn Warten deutlich mehr einbrächte.', mid:'Du bringst Geduld auf, sobald der Mehrwert des Wartens groß genug ausfällt.', high:'Du wartest gern etwas länger, um am Ende einen spürbar größeren Ertrag zu erzielen.', str:'Ausdauer für langfristige Ziele', tip:'Mach dir spätere Erträge anschaulich: Male dir konkret aus, was dir die größere Summe ermöglichen wird.'}
   },
   items:[
    {k:'risk', a:'Sicher 20 $ erhalten', b:'Münzwurf: 100 $ oder gar nichts'},
    {k:'risk', a:'Sicher 35 $ erhalten', b:'Münzwurf: 100 $ oder gar nichts'},
    {k:'risk', a:'Sicher 50 $ erhalten', b:'Münzwurf: 100 $ oder gar nichts'},
    {k:'risk', a:'Sicher 65 $ erhalten', b:'Münzwurf: 100 $ oder gar nichts'},
    {k:'risk', a:'Sicher 80 $ erhalten', b:'Münzwurf: 100 $ oder gar nichts'},
    {k:'loss', q:'Würdest du diesen Münzwurf annehmen?', a:'Nein, lieber nicht', b:'Ja: Bei Kopf gewinnst du 60 $, bei Zahl verlierst du 50 $'},
    {k:'loss', q:'Würdest du diesen Münzwurf annehmen?', a:'Nein, lieber nicht', b:'Ja: Bei Kopf gewinnst du 80 $, bei Zahl verlierst du 50 $'},
    {k:'loss', q:'Würdest du diesen Münzwurf annehmen?', a:'Nein, lieber nicht', b:'Ja: Bei Kopf gewinnst du 100 $, bei Zahl verlierst du 50 $'},
    {k:'loss', q:'Würdest du diesen Münzwurf annehmen?', a:'Nein, lieber nicht', b:'Ja: Bei Kopf gewinnst du 150 $, bei Zahl verlierst du 50 $'},
    {k:'loss', q:'Würdest du diesen Münzwurf annehmen?', a:'Nein, lieber nicht', b:'Ja: Bei Kopf gewinnst du 200 $, bei Zahl verlierst du 50 $'},
    {k:'patience', a:'100 $ heute', b:'105 $ in 3 Monaten'},
    {k:'patience', a:'100 $ heute', b:'115 $ in 3 Monaten'},
    {k:'patience', a:'100 $ heute', b:'130 $ in 3 Monaten'},
    {k:'patience', a:'100 $ heute', b:'150 $ in 3 Monaten'},
    {k:'patience', a:'100 $ heute', b:'200 $ in 3 Monaten'}
   ]},
  {t:'text', h:'Verluste schmerzen doppelt', body:`<p>Eine zentrale Erkenntnis von Kahneman und Tversky ist die <b>Verlustaversion</b>: Ein Verlust von 50 $ schmerzt etwa doppelt so stark, wie die Freude über einen Gewinn von 50 $ wiegt. Deshalb lehnen viele einen fairen Münzwurf ab, solange der mögliche Gewinn nicht ungefähr doppelt so hoch ist wie der mögliche Verlust.</p><p>Verlustaversion schützt uns vor Leichtsinn – hält uns mitunter auch in einem ungeliebten Job, einer verlustreichen Geldanlage oder alten Mustern gefangen.</p>`},
  {t:'text', h:'Jetzt oder später', body:`<p>Menschen neigen außerdem dazu, Belohnungen geringer zu schätzen, je weiter sie in der Zukunft liegen. In der Verhaltensökonomie spricht man von <b>Gegenwartspräferenz</b> (Delay Discounting). Ein starker Drang zum „Jetzt“ erschwert Sparen, Lernen und gesunde Routinen.</p><p>Geduld lässt sich unterstützen: Indem man zukünftige Ziele greifbar macht, Versuchungen aus dem Weg räumt und Entscheidungen automatisiert – etwa per Sparplan.</p>`},
  {t:'quiz', q:'Warum lehnen viele den Münzwurf „60 $ gewinnen oder 50 $ verlieren“ ab, obwohl der Erwartungswert positiv ist?', opts:['Sie können nicht rechnen','Verluste schmerzen emotional stärker als gleich hohe Gewinne','Münzwürfe sind unberechenbar','Menschen vermeiden grundsätzlich jedes Risiko'], a:1, why:'Das ist Verlustaversion: Der potenzielle Verlust von 50 $ wiegt gefühlt schwerer als der mögliche Gewinn von 60 $.'},
  {t:'sum', points:['Risikobereitschaft beschreibt, wie viel Unsicherheit du für größere Chancen akzeptierst.','Verluste wiegen emotional rund doppelt so schwer wie gleich hohe Gewinne.','Belohnungen wirken schwächer, je weiter sie in der Zukunft liegen; konkrete Ziele erleichtern das Warten.']}
  ]},
/* ---------------- 6 ---------------- */
{ id:'p6', topic:'motivation', min:12, title:'Motivation und Werte',
  takeaway:'Du blühst auf, wenn drei Grundbedürfnisse erfüllt sind: Autonomie, Kompetenz und Verbundenheit. Deine Werte zeigen, wofür du diese Energie einsetzt.',
  steps:[
  {t:'text', art:'compass', h:'Was dich wirklich antreibt', body:`<p>Die Psychologen Edward Deci und Richard Ryan begründeten die <b>Selbstbestimmungstheorie</b>. Sie besagt, dass Menschen aufblühen, wenn drei psychologische Grundbedürfnisse gestillt sind:</p><ul><li><b>Autonomie:</b> Das Gefühl, aus eigenem Antrieb und freiem Willen zu handeln</li><li><b>Kompetenz:</b> Sich fähig und wirksam zu erleben und dazuzulernen</li><li><b>Soziale Eingebundenheit:</b> Sich mit anderen Menschen verbunden und geborgen zu fühlen</li></ul>`},
  {t:'ex', kind:'survey', save:'sdt', scale:'agree', time:'~2 min', sumLabel:'Psychologische Grundbedürfnisse', h:'Wie gut sind deine Bedürfnisse erfüllt?', resultH:'Deine aktuelle Bedürfnislage',
   intro:'9 Aussagen über dein Leben in den vergangenen Wochen.',
   note:'Dies ist ein Reflexionsfragebogen für diesen Kurs auf Basis der Selbstbestimmungstheorie. Er erfasst deine jüngste Zeit, kein starres Merkmal.',
   scales:{
    au:{name:'Autonomie', low:'Du hast oft das Gefühl, Dinge nur aus Zwang zu tun. Kleine Freiräume können das Gefühl von Selbstbestimmung wiederbeleben.', mid:'Du genießt einige Freiheiten, aber noch nicht in allen Lebensbereichen.', high:'Du erlebst dein Leben als weitgehend selbstbestimmt und deinen Wünschen entsprechend.', str:'Ausgeprägtes Gefühl von Selbstbestimmung', tip:'Finde für diese Woche einen Bereich, in dem du eine ganz eigene Entscheidung triffst – und sei sie noch so klein.'},
    co:{name:'Kompetenz', low:'Möglicherweise zweifelst du in letzter Zeit an deinen Fähigkeiten. Kleine, machbare Ziele stärken das Vertrauen wieder.', mid:'In manchen Feldern fühlst du dich kompetent, in anderen noch unsicher.', high:'Du fühlst dich deinen Aufgaben gewachsen und spürst deine Weiterentwicklung.', str:'Vertrauen in das eigene Können', tip:'Setze dir ein kleines Ziel, das du an einem Tag erreichen kannst, und mache dir das Ergebnis bewusst.'},
    re:{name:'Verbundenheit', low:'Womöglich fühlst du dich im Moment wenig mit anderen verbunden. Schon ein ehrliches Gespräch kann viel verändern.', mid:'Du pflegst einige enge Beziehungen, wünschst dir manchmal aber tiefere Verbindungen.', high:'Du fühlst dich anderen nah und weißt, dass du auf sie zählen kannst.', str:'Enge, tragfähige Beziehungen', tip:'Melde dich diese Woche bei einer Person, einfach um dich auszutauschen – ganz ohne besonderen Anlass.'}
   },
   items:[
    {t:'Ich fühle mich frei zu entscheiden, wie ich meine Arbeit oder mein Studium gestalte.', k:'au'},
    {t:'Ich fühle mich den meisten Dingen, die ich tue, gewachsen.', k:'co'},
    {t:'Ich fühle mich den Menschen um mich herum nah.', k:'re'},
    {t:'Ich tue Dinge oft nur, weil ich dazu gezwungen bin.', k:'au', r:1},
    {t:'Ich habe oft das Gefühl, nicht gut genug zu sein.', k:'co', r:1},
    {t:'Ich fühle mich oft einsam, selbst unter Menschen.', k:'re', r:1},
    {t:'Mein Alltag spiegelt wider, was mir wirklich am Herzen liegt.', k:'au'},
    {t:'In letzter Zeit habe ich etwas geleistet oder gelernt, worauf ich stolz bin.', k:'co'},
    {t:'Es gibt Menschen, auf die ich mich verlassen kann, wenn ich Hilfe brauche.', k:'re'}
   ]},
  {t:'text', h:'Werte: Dein innerer Kompass', body:`<p>Der Psychologe Shalom Schwartz untersuchte Wertvorstellungen in dutzenden Ländern und identifizierte <b>zehn universelle Grundwerte</b>, die sich quer durch alle Kulturen finden. Jeder Mensch trägt alle zehn in sich, gewichtet sie jedoch völlig unterschiedlich.</p><p>Manche Werte stehen im Widerspruch zueinander: <b>Freiheit und Neues</b> versus <b>Sicherheit und Tradition</b>, <b>persönlicher Erfolg</b> versus <b>Fürsorge für andere</b>.</p>`},
  {t:'ex', kind:'cardsort', save:'values', time:'~2 min', sumLabel:'Wichtigste Werte', h:'Ordne deine Werte', intro:'Wähle zuerst die drei Werte, die dir am wichtigsten sind – danach die zwei, die dir am wenigsten bedeuten.',
   values:[
    {id:'sd', name:'Selbstbestimmung', desc:'Freiheit zu eigenständigem Denken und Handeln, Kreativität'},
    {id:'st', name:'Stimulation', desc:'Abwechslung, Spannung und neue Herausforderungen'},
    {id:'he', name:'Genuss', desc:'Freude am Leben und sinnliche Genüsse'},
    {id:'ac', name:'Leistung', desc:'Persönlicher Erfolg und das Zeigen von Kompetenz'},
    {id:'po', name:'Macht', desc:'Status, Einfluss und Kontrolle über Ressourcen'},
    {id:'se', name:'Sicherheit', desc:'Schutz, Stabilität und gesellschaftliche Ordnung'},
    {id:'cf', name:'Konformität', desc:'Befolgen von Regeln und Erfüllen von Erwartungen'},
    {id:'tr', name:'Tradition', desc:'Respekt vor Brauchtum, Kultur oder Glauben'},
    {id:'be', name:'Fürsorge', desc:'Wohl und Unterstützung für nahestehende Menschen'},
    {id:'un', name:'Universalismus', desc:'Gerechtigkeit, Toleranz sowie Schutz für Natur und alle Menschen'}
   ],
   axes:[
    {a:['sd','st','he'], b:['se','cf','tr'], aTxt:'Du neigst zu <b>Offenheit für Veränderung</b>: Freiheit, Neues und dein eigener Weg wiegen schwerer als Beständigkeit.', bTxt:'Du neigst zu <b>Bewahrung</b>: Sicherheit, klare Regeln und Verlässlichkeit bedeuten dir mehr als Neuerungen.', eq:'Du hältst <b>Freiheit und Stabilität</b> im Gleichgewicht, ohne klares Übergewicht.'},
    {a:['ac','po'], b:['be','un'], aTxt:'Du neigst zu <b>Selbstbehauptung</b>: Eigener Erfolg, Leistung und Einfluss sind für dich zentrale Antriebe.', bTxt:'Du neigst zu <b>Selbsttranszendenz</b>: Fürsorge, Mitmenschlichkeit und Fairness leiten viele deiner Entscheidungen.', eq:'Du hältst <b>persönlichen Erfolg und Fürsorge für andere</b> im Gleichgewicht.'}
   ]},
  {t:'tip', h:'Werte im Alltag leben', list:['Schau dir deine Top 3 an: Welcher dieser Werte kommt in deiner Woche bisher zu kurz?','Plane für die nächsten sieben Tage eine konkrete Aktivität ein, die diesen Wert stärkt.','Fallen Entscheidungen schwer, frage dich, welche Option besser mit deinen Kernwerten übereinstimmt.']},
  {t:'sum', points:['Autonomie, Kompetenz und Verbundenheit sind psychologische Grundbedürfnisse.','Zehn Grundwerte finden sich in allen Kulturen – die Gewichtung ist individuell.','Manche Werte stehen in Spannung zueinander; deine Wahl zeigt deine persönlichen Prioritäten.']}
  ]},
/* ---------------- 7 ---------------- */
{ id:'p7', topic:'portrait', min:5, title:'Dein Denkprofil',
  takeaway:'Ein Profil ist eine Momentaufnahme, kein endgültiges Urteil. Wiederhole die Tests in ein paar Monaten und beobachte Veränderungen.',
  steps:[
  {t:'text', art:'radar', h:'Das Gesamtbild', body:`<p>Du hast dich mit Persönlichkeit, Emotionen, Stress, Denkweisen, Entscheidungen, Bedürfnissen und Werten beschäftigt. Jetzt führen wir deine Antworten zu einem ganzheitlichen Denkprofil zusammen.</p><p>Behalte beim Lesen im Hinterkopf: Dies beschreibt, wie du dich heute selbst wahrnimmst – es ist kein unabänderliches Urteil.</p>`},
  {t:'portrait'},
  {t:'tip', h:'So nutzt du dein Profil', list:['Wähle eine persönliche Stärke aus und setze sie diese Woche ganz bewusst ein.','Wähle einen Entwicklungsimpuls aus und probiere ihn sieben Tage lang aus.','Zeige das Profil einer Person, die dich gut kennt: Teilt sie diese Einschätzung?','Wiederhole die Tests in drei Monaten und vergleiche die Ergebnisse.']}
  ]}
]
};
