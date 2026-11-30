// portrait-da.js
window.COURSE = {
  "id": "portrait-v1",
  "lang": "da",
  "title": "Ud over IQ: Din <em>tænkeprofil</em>",
  "sub": "IQ viser, hvor god du er til at løse problemer. Dette kursus viser, hvordan du tænker: din personlighed, dine følelser, din ræsonneringsstil og dine beslutninger. Én forskningsbaseret test pr. lektion, og din fulde tænkeprofil til sidst.",
  "topics": [
    {
      "id": "personality",
      "name": "Personlighed",
      "c": "#6D3DF2",
      "bg": "linear-gradient(135deg,#7B4DF5,#5A2FD6)"
    },
    {
      "id": "emotions",
      "name": "Følelser & stress",
      "c": "#D9466F",
      "bg": "linear-gradient(135deg,#F2668B,#D23D67)"
    },
    {
      "id": "thinking",
      "name": "Tænkning & beslutninger",
      "c": "#4B5BF0",
      "bg": "linear-gradient(135deg,#5B6BF5,#3E46D6)"
    },
    {
      "id": "motivation",
      "name": "Motivation & værdier",
      "c": "#0FA88B",
      "bg": "linear-gradient(135deg,#25D0AE,#0E9E83)"
    },
    {
      "id": "portrait",
      "name": "Din profil",
      "c": "#6D3DF2",
      "bg": "linear-gradient(115deg,#6D3DF2,#17C3A2)"
    }
  ],
  "ui": {
    "course": "Kursus",
    "nLessons": "{n} lektioner",
    "minutes": "~{n} min",
    "level": "Ingen rigtige eller forkerte svar",
    "progress": "{n}/{t} færdig",
    "startCourse": "Start kurset",
    "continueL": "Fortsæt: lektion {n}",
    "reviewCourse": "Gennemgå kurset",
    "youLearn": "Hvad din profil vil indeholde",
    "lessonsH": "Lektioner",
    "minShort": "{n} min",
    "completed": "Fuldført",
    "upNext": "Næste",
    "reset": "Nulstil fremskridt og profil",
    "close": "Luk",
    "cont": "Fortsæt",
    "finish": "Afslut lektion",
    "skip": "Spring denne øvelse over",
    "start": "Start",
    "check": "Tjek",
    "tryAgain": "Tag den igen",
    "done": "Færdig",
    "back": "← Tilbage",
    "nextQ": "Næste spørgsmål",
    "seeResult": "Se resultat",
    "hint": "Vis et hint",
    "nextStep": "Næste skridt",
    "tryToday": "Prøv det i dag",
    "quickCheck": "Hurtigt tjek",
    "keyPoints": "Hovedpunkter",
    "recap": "Hvad du har lært",
    "exercise": "Test",
    "right": "Korrekt!",
    "notQuite": "Ikke helt",
    "yourResult": "Dit resultat",
    "yourScore": "Din score",
    "qOf": "{n} ud af {t}",
    "setPerfect": "Fremragende resultat.",
    "setGood": "Godt resultat. Læs forklaringerne til dem, du svarede forkert på.",
    "setLow": "Disse er drilske. Forklaringerne viser, hvad du skal kigge efter.",
    "lessonN": "Lektion {n}",
    "lessonDone": "Lektion fuldført!",
    "courseDone": "Din tænkeprofil er klar!",
    "courseDoneTxt": "Du kan altid vende tilbage til den fra kursets side og tage enhver test igen for at opdatere den.",
    "yourResults": "Gemt på din profil",
    "quizScore": "Hurtige tjek",
    "remember": "Husk",
    "nextLesson": "Næste: lektion {n}",
    "backCourse": "Tilbage til kursus",
    "scales": {
      "acc": [
        "Meget upræcist",
        "Moderat upræcist",
        "Hverken præcist eller upræcist",
        "Moderat præcist",
        "Meget præcist"
      ],
      "agree": [
        "Helt uenig",
        "Uenig",
        "Neutral",
        "Enig",
        "Helt enig"
      ],
      "freq": [
        "Aldrig",
        "Sjældent",
        "Nogle gange",
        "Ofte",
        "Næsten altid"
      ]
    },
    "nStatements": "{n} udsagn · ca. {m} min",
    "yourProfile": "Din profil",
    "savedToPortrait": "gemt",
    "scaleNote": "Resultaterne viser, hvor du ligger på denne skala fra 0 til 100. De er ikke en sammenligning med andre mennesker.",
    "bands": {
      "low": "Lav",
      "mid": "Mellem",
      "high": "Høj"
    },
    "whichPick": "Hvad ville du vælge?",
    "pickTop": "Vælg de 3 værdier, der betyder mest for dig",
    "pickLow": "Vælg nu de 2, der betyder mindst",
    "chosenOf": "Valgt: {n} af {t}",
    "topValues": "Dine vigtigste værdier",
    "lowValues": "Betyder mindst for dig",
    "valueAxes": "Hvad dette siger om dig",
    "myPortrait": "Min tænkeprofil",
    "portraitFilled": "{n} af {t} sektioner udfyldt",
    "openLesson": "Åbn lektion"
  },
  "portrait": {
    "kicker": "Ud over IQ",
    "h": "Din tænke<em>profil</em>",
    "sub": "Baseret på dine svar fra {d}. {n} ud af {t} sektioner udfyldt.",
    "empty": "Gennemfør lektion {n} for at udfylde denne sektion.",
    "strengthsH": "Dine styrker",
    "growthH": "Ideer til vækst",
    "disclaimer": "Denne profil er en pædagogisk selvvurdering. Personlighedssektionen bruger Mini-IPIP, et åbent forskningsspørgeskema. De andre sektioner bruger selvrefleksionsspørgeskemaer skrevet til dette kursus; de er ikke validerede kliniske tests. Intet her er en diagnose. Hvis noget bekymrer dig, så tal med en kvalificeret psykolog.",
    "sections": [
      {
        "save": "big5",
        "type": "radar",
        "topic": "personality",
        "title": "Personlighedstræk"
      },
      {
        "save": "ei",
        "type": "bars",
        "topic": "emotions",
        "title": "Emotionel intelligens"
      },
      {
        "save": "emo",
        "type": "score",
        "topic": "emotions",
        "title": "Emotionelt ordforråd",
        "label": "Præcise følelsesord",
        "high": "Du navngiver følelser præcist. Det hjælper dig med at forstå og håndtere dem.",
        "mid": "Du finder ofte det præcise ord. Fortsæt med at udvide dit følelsesmæssige ordforråd.",
        "low": "Prøv at navngive følelser mere præcist. \"Irriteret\" og \"skuffet\" kræver forskellige handlinger."
      },
      {
        "save": "coping",
        "type": "bars",
        "topic": "emotions",
        "title": "Hvordan du håndterer stress"
      },
      {
        "save": "think",
        "type": "bars",
        "topic": "thinking",
        "title": "Tænkestil"
      },
      {
        "save": "crt",
        "type": "score",
        "topic": "thinking",
        "title": "Refleksionsopgaver",
        "label": "Løst korrekt",
        "lureLabel": "Faldt for det hurtige svar",
        "high": "Du fanger det fristende hurtige svar og tjekker det. Stærk refleksiv tænkning.",
        "mid": "Du stopper ofte op for at tjekke dit første svar. At sætte farten lidt mere ned vil hjælpe på svære problemer.",
        "low": "Dine første indtryk styrer vejen. Ved vigtige beslutninger, hold en pause og dobbelttjek."
      },
      {
        "save": "risk",
        "type": "bars",
        "topic": "thinking",
        "title": "Beslutninger: risiko, tab, tålmodighed"
      },
      {
        "save": "sdt",
        "type": "bars",
        "topic": "motivation",
        "title": "Psykologiske behov"
      },
      {
        "save": "values",
        "type": "values",
        "topic": "motivation",
        "title": "Kerneværdier"
      }
    ]
  },
  "lessons": [
    {
      "id": "p1",
      "topic": "personality",
      "min": 12,
      "title": "Personlighed: De Fem Store",
      "takeaway": "Din personlighed er en blanding af fem træk, hver på en skala. Ingen position er bedre end en anden: hver har sine egne styrker.",
      "steps": [
        {
          "t": "text",
          "art": "radar",
          "h": "Hvordan psykologer beskriver personlighed",
          "body": "<p>Når du tager tests hos en psykolog, er målet ikke at sætte dig i en boks. Det er at beskrive <b>stabile mønstre</b>: hvordan du normalt tænker, føler og handler.</p><p>I dette kursus opbygger du din egen tænkeprofil trin for trin. Hver lektion tilføjer én sektion.</p>"
        },
        {
          "t": "tip",
          "kicker": "Før du starter",
          "h": "Sådan får du en præcis profil",
          "list": [
            "Svar som du normalt er, ikke som du gerne vil være.",
            "Gå med din første ærlige reaktion. Lad være med at overanalysere.",
            "Der er ingen rigtige eller forkerte svar.",
            "Dine svar bliver i din browser."
          ]
        },
        {
          "t": "text",
          "h": "De Fem Store-modellen",
          "body": "<p>Forskere analyserede tusindvis af ord, som folk bruger til at beskrive hinanden, og fandt ud af, at de grupperer sig i <b>fem brede træk</b>. Denne model, kendt som De Fem Store, er den mest anvendte inden for personlighedsforskning i dag.</p><ul><li><b>Åbenhed:</b> nysgerrighed, fantasi, interesse for ideer</li><li><b>Samvittighedsfuldhed:</b> organisering, pålidelighed, selvdisciplin</li><li><b>Ekstroversion:</b> socialitet, energi fra mennesker</li><li><b>Venlighed:</b> varme, empati, samarbejde</li><li><b>Emotionel stabilitet:</b> ro, modstandsdygtighed over for stress</li></ul>"
        },
        {
          "t": "ex",
          "kind": "survey",
          "save": "big5",
          "scale": "acc",
          "time": "~3 min",
          "sumLabel": "Personlighedstræk",
          "h": "Din De Fem Store-profil",
          "intro": "20 udsagn fra Mini-IPIP, et kort forskningsspørgeskema fra det åbne International Personality Item Pool. Vurder hvor præcist hvert udsagn beskriver dig.",
          "stem": "Hvor præcist beskriver dette dig?",
          "scales": {
            "O": {
              "name": "Åbenhed",
              "short": "Åben",
              "lo": "Praktisk",
              "hi": "Nysgerrig",
              "low": "Du foretrækker det velkendte og praktiske frem for abstrakte ideer og fantasi.",
              "mid": "Du kombinerer nysgerrighed med praktisk sans: åben for nye idéer, når de er nyttige.",
              "high": "Du er nysgerrig og fantasifuld, og du nyder idéer, kunst og nye oplevelser.",
              "str": "Nysgerrighed og fantasi",
              "tip": "Udvid din komfortzone en smule: én ny boggenre, rute eller opskrift om ugen."
            },
            "C": {
              "name": "Samvittighedsfuldhed",
              "short": "Samvitt.",
              "lo": "Spontan",
              "hi": "Struktureret",
              "low": "Du er fleksibel og spontan. Planer og rutiner kan føles begrænsende.",
              "mid": "Du kan være struktureret, når det gælder, og afslappet, når det ikke gør.",
              "high": "Du er struktureret, pålidelig og kan lide at planlægge og gøre ting færdige.",
              "str": "Pålidelighed og selvdisciplin",
              "tip": "Brug et simpelt system: skriv dine tre prioriteter ned hver morgen."
            },
            "E": {
              "name": "Ekstroversion",
              "short": "Ekstro.",
              "lo": "Reserveret",
              "hi": "Udadvent",
              "low": "Du lader op alene og foretrækker dybe samtaler med få mennesker.",
              "mid": "Du trives både i selskab med andre og alene, alt efter situationen.",
              "high": "Du får energi fra andre, starter let samtaler og nyder opmærksomhed.",
              "str": "Social energi og initiativ"
            },
            "A": {
              "name": "Venlighed",
              "short": "Venlig",
              "lo": "Direkte",
              "hi": "Varm",
              "low": "Du er direkte og uafhængig og sætter fakta før følelser.",
              "mid": "Du er venlig, men kan stå fast, når det er nødvendigt.",
              "high": "Du er varm og omsorgsfuld, lægger mærke til andres følelser og værdsætter harmoni.",
              "str": "Empati og samarbejde",
              "tip": "Før du svarer i en uenighed, så stil ét spørgsmål om den andens synspunkt."
            },
            "S": {
              "name": "Følelsesmæssig stabilitet",
              "short": "Stabil",
              "lo": "Følsom",
              "hi": "Rolig",
              "low": "Du mærker følelser intenst og kan lettere blive ked af det eller bekymret.",
              "mid": "Du er generelt stabil, selvom stress kan slå dig ud af kurs en gang imellem.",
              "high": "Du forbliver rolig under pres og kommer dig hurtigt over modgang.",
              "str": "Rolig under pres",
              "tip": "Opbyg stabilitet med simple daglige vaner: søvn, bevægelse, et par dybe indåndinger før du reagerer."
            }
          },
          "items": [
            {
              "t": "Jeg er festens midtpunkt.",
              "k": "E"
            },
            {
              "t": "Jeg har medfølelse for andres følelser.",
              "k": "A"
            },
            {
              "t": "Jeg får ordnet mine pligter med det samme.",
              "k": "C"
            },
            {
              "t": "Jeg har hyppige humørsvingninger.",
              "k": "S",
              "r": 1
            },
            {
              "t": "Jeg har en livlig fantasi.",
              "k": "O"
            },
            {
              "t": "Jeg taler ikke så meget.",
              "k": "E",
              "r": 1
            },
            {
              "t": "Jeg er ikke interesseret i andre menneskers problemer.",
              "k": "A",
              "r": 1
            },
            {
              "t": "Jeg glemmer ofte at lægge ting tilbage på deres rette plads.",
              "k": "C",
              "r": 1
            },
            {
              "t": "Jeg er afslappet det meste af tiden.",
              "k": "S"
            },
            {
              "t": "Jeg er ikke interesseret i abstrakte idéer.",
              "k": "O",
              "r": 1
            },
            {
              "t": "Jeg taler med mange forskellige mennesker til fester.",
              "k": "E"
            },
            {
              "t": "Jeg mærker andres følelser.",
              "k": "A"
            },
            {
              "t": "Jeg kan lide orden.",
              "k": "C"
            },
            {
              "t": "Jeg bliver let ked af det.",
              "k": "S",
              "r": 1
            },
            {
              "t": "Jeg har svært ved at forstå abstrakte idéer.",
              "k": "O",
              "r": 1
            },
            {
              "t": "Jeg holder mig i baggrunden.",
              "k": "E",
              "r": 1
            },
            {
              "t": "Jeg er ikke rigtig interesseret i andre.",
              "k": "A",
              "r": 1
            },
            {
              "t": "Jeg roder tingene til.",
              "k": "C",
              "r": 1
            },
            {
              "t": "Jeg føler mig sjældent trist.",
              "k": "S"
            },
            {
              "t": "Jeg har ikke en god fantasi.",
              "k": "O",
              "r": 1
            }
          ]
        },
        {
          "t": "text",
          "h": "Sådan læser du din profil",
          "body": "<p>Hvert træk er et <b>spektrum</b>, ikke en etiket. At være lav på ekstroversion er ikke \"dårligt\": det kommer ofte med fokus og dybde. Høj venlighed bringer varme, men kan gøre det sværere at sige nej.</p><p>Træk er ret stabile hos voksne, men ændrer sig stadig langsomt gennem livet. Tvillingestudier tyder på, at omkring halvdelen af forskellene mellem mennesker er knyttet til gener, og resten til erfaring.</p>"
        },
        {
          "t": "quiz",
          "q": "Din ven scorer lavt på ekstroversion. Hvad betyder det mest sandsynligt?",
          "opts": [
            "De er generte og ulykkelige",
            "De lader op alene og foretrækker mindre grupper",
            "De kan ikke lide mennesker",
            "De mangler selvtillid"
          ],
          "a": 1,
          "why": "Introversion handler om, hvor du får din energi fra, ikke om at kunne lide mennesker eller selvtillid."
        },
        {
          "t": "sum",
          "points": [
            "Big Five beskriver personlighed med fem træk, hver på et spektrum.",
            "Enhver position har styrker og kompromiser.",
            "Træk er stabile, men kan langsomt ændre sig gennem livet."
          ]
        }
      ]
    },
    {
      "id": "p2",
      "topic": "emotions",
      "min": 10,
      "title": "Emotionel intelligens",
      "takeaway": "Emotionel intelligens starter med at navngive følelser præcist. Jo bedre du navngiver dem, jo bedre kan du håndtere dem.",
      "steps": [
        {
          "t": "text",
          "art": "wave",
          "h": "Hvad er emotionel intelligens?",
          "body": "<p>Psykologerne Peter Salovey og John Mayer introducerede idéen i 1990, og Daniel Goleman gjorde den berømt i 1995. Det er evnen til at <b>bemærke, forstå og håndtere følelser</b>, dine egne og andre menneskers.</p><p>En populær model har fire dele: selvindsigt, empati, selvregulering og sociale færdigheder.</p>"
        },
        {
          "t": "ex",
          "kind": "survey",
          "save": "ei",
          "scale": "agree",
          "time": "~2 min",
          "sumLabel": "Emotionel intelligens",
          "h": "Dine emotionelle færdigheder",
          "intro": "12 udsagn. Vurder hvor meget du er enig i hvert enkelt.",
          "note": "Dette er et selvrefleksionsspørgeskema skrevet til dette kursus, baseret på den firedelte model for emotionel intelligens. Det er ikke en valideret klinisk test.",
          "scales": {
            "aw": {
              "name": "Selvindsigt",
              "low": "Dine følelser kan være svære at læse, selv for dig. At navngive dem er en færdighed, du kan træne.",
              "mid": "Du ved normalt, hvad du føler, selvom nogle humørsvingninger kommer bag på dig.",
              "high": "Du genkender hurtigt dine følelser og ser, hvordan de påvirker dine valg.",
              "str": "Klar bevidsthed om egne følelser",
              "tip": "Stop op tre gange om dagen og navngiv din følelse med ét præcist ord."
            },
            "em": {
              "name": "Empati",
              "low": "Andre menneskers følelser kan være svære at læse. At spørge direkte hjælper meget.",
              "mid": "Du fornemmer ofte, hvordan andre har det, især folk tæt på dig.",
              "high": "Du læser folk godt, selv når de ikke siger, hvordan de har det.",
              "str": "At læse andre mennesker",
              "tip": "Prøv at sætte ord på den andens følelse i samtaler: \"Det lyder frustrerende.\""
            },
            "rg": {
              "name": "Selvregulering",
              "low": "Stærke følelser kan tage over et øjeblik. At holde en pause, før du reagerer, er et godt første skridt.",
              "mid": "Du kan som regel falde til ro, selvom visse humørsvingninger kan hænge ved.",
              "high": "Du falder hurtigt til ro og bevarer overblikket under pres.",
              "str": "Bevar roen under pres",
              "tip": "Når følelserne koger, så træk vejret langsomt i et minut, før du svarer."
            },
            "so": {
              "name": "Sociale færdigheder",
              "low": "Svære samtaler kan føles ubehagelige, så du undgår dem måske.",
              "mid": "Du håndterer de fleste sociale situationer godt, selvom visse samtaler føles svære.",
              "high": "Du kan være uenig uden at skade relationen og kan løfte andres humør.",
              "str": "Håndtering af relationer og konflikter",
              "tip": "Øv dig på én ærlig, men venlig \"Jeg føler… når…\"-sætning i denne uge."
            }
          },
          "items": [
            {
              "t": "Jeg kan som regel præcis sætte ord på, hvad jeg føler.",
              "k": "aw"
            },
            {
              "t": "Jeg kan mærke, hvordan andre har det, selvom de ikke siger det.",
              "k": "em"
            },
            {
              "t": "Når jeg er vred, kan jeg falde til ro ret hurtigt.",
              "k": "rg"
            },
            {
              "t": "Jeg kan være uenig med nogen uden at skade relationen.",
              "k": "so"
            },
            {
              "t": "Nogle gange er jeg ked af det uden at vide hvorfor.",
              "k": "aw",
              "r": 1
            },
            {
              "t": "Jeg bliver ofte overrasket over, hvordan andre reagerer.",
              "k": "em",
              "r": 1
            },
            {
              "t": "Dårligt humør har tendens til at hænge ved i lang tid.",
              "k": "rg",
              "r": 1
            },
            {
              "t": "Jeg har let ved at muntre andre op.",
              "k": "so"
            },
            {
              "t": "Jeg lægger mærke til, hvordan mit humør påvirker mine beslutninger.",
              "k": "aw"
            },
            {
              "t": "Folk kommer ofte til mig for at tale om deres problemer.",
              "k": "em"
            },
            {
              "t": "Jeg kan bevare roen under pres.",
              "k": "rg"
            },
            {
              "t": "Jeg undgår svære samtaler, selv når de er vigtige.",
              "k": "so",
              "r": 1
            }
          ]
        },
        {
          "t": "text",
          "h": "Det præcise ords magt",
          "body": "<p>Psykolog Lisa Feldman Barrett kalder det <b>emotionel granularitet</b>: evnen til at skelne mellem lignende følelser. Forskning tyder på, at folk, der sætter præcise ord på følelser, håndterer dem bedre.</p><div class=\"ex-box\">\"Jeg har det dårligt\" giver dig ingen retning.<br>\"Jeg føler mig <b>skuffet</b>\" peger på et håb, der ikke blev indfriet. \"Jeg føler mig <b>ængstelig</b>\" peger på en trussel forude.</div>"
        },
        {
          "t": "ex",
          "kind": "set",
          "style": "plain",
          "save": "emo",
          "key": "emo",
          "sumLabel": "Emotionelt ordforråd: <b>{n}/{t}</b>",
          "time": "~2 min",
          "h": "Find det præcise ord",
          "intro": "Læs hver situation og vælg det følelsesord, der passer bedst.",
          "items": [
            {
              "q": "Du har arbejdet hårdt på et projekt, og en kollega tog æren foran alle.",
              "opts": [
                "Ked af det",
                "Forurettet",
                "Træt",
                "Overrasket"
              ],
              "a": 1,
              "why": "Forurettelse er vrede over uretfærdig behandling. At sætte ord på det peger på det virkelige problem: retfærdighed."
            },
            {
              "q": "Du skal til en vigtig jobsamtale i morgen og læser hele tiden dine noter igennem.",
              "opts": [
                "Vred",
                "Kedelig",
                "Ængstelig",
                "Skyldig"
              ],
              "a": 2,
              "why": "Ængstelse handler om en mulig trussel i fremtiden. Det får os ofte til at tjekke og forberede os."
            },
            {
              "q": "Du sagde noget uvenligt til en ven og bliver ved med at tænke på det.",
              "opts": [
                "Skyldig",
                "Jalu",
                "Stolt",
                "Ensom"
              ],
              "a": 0,
              "why": "Skyldfølelse handler om noget, du har gjort. Det presser dig til at gøre skaden god igen, for eksempel ved at undskylde."
            },
            {
              "q": "En ven deler gode nyheder, og en del af dig ønsker, at det var sket for dig.",
              "opts": [
                "Glad",
                "Rolig",
                "Misundelig",
                "Bange"
              ],
              "a": 2,
              "why": "Misundelse er at ønske sig det, andre har. Det er normalt, og det kan vise dig, hvad du selv ønsker."
            },
            {
              "q": "Du bliver endelig færdig med en lang, stressende opgave.",
              "opts": [
                "Lettet",
                "Forlegen",
                "Ensom",
                "Nostalgisk"
              ],
              "a": 0,
              "why": "Lettelse er den frigørelse, der opstår, når en bekymring eller et pres forsvinder."
            },
            {
              "q": "Du kigger gennem gamle fotos fra din skoletid.",
              "opts": [
                "Misundelig",
                "Nostalgisk",
                "Ængstelig",
                "Forbitret"
              ],
              "a": 1,
              "why": "Nostalgi er en varm, let vemodig længsel efter fortiden."
            }
          ]
        },
        {
          "t": "tip",
          "h": "Udvid dit følelsesmæssige ordforråd",
          "list": [
            "Når du føler dig \"dårlig\", så spørg: er det trist, vredt, ængsteligt, skamfuldt eller træt?",
            "Gå derefter et niveau dybere: vred → irriteret, forbitret, frustreret?",
            "Læg mærke til, hvad følelsen har brug for: hvile, hjælp, retfærdighed, tryghed?"
          ]
        },
        {
          "t": "sum",
          "points": [
            "Emotionel intelligens betyder at lægge mærke til, forstå og håndtere følelser.",
            "Det består af fire dele: selvindsigt, empati, selvregulering og sociale færdigheder.",
            "Præcise følelsesord gør følelser lettere at håndtere."
          ]
        }
      ]
    },
    {
      "id": "p3",
      "topic": "emotions",
      "min": 10,
      "title": "Stress og mestring",
      "takeaway": "Stress handler ikke kun om begivenheder, men om hvordan du vurderer dem. Planlægning, støtte og omramning hjælper mest på lang sigt; grublerier holder stressen i gang.",
      "steps": [
        {
          "t": "text",
          "art": "focus",
          "h": "Hvad stress gør",
          "body": "<p>Når du står over for en trussel, forbereder din krop sig på at <b>kæmpe eller flygte</b>: hjertet banker hurtigere, musklerne spændes, og opmærksomheden snævres ind. Det hjalp vores forfædre med at overleve, men moderne stressfaktorer som deadlines og skænderier kræver sjældent, at man løber.</p><p>Psykologerne Richard Lazarus og Susan Folkman viste, at stress afhænger af, hvordan vi <b>vurderer</b> en situation: hvor truende den virker, og om vi føler, vi kan håndtere den.</p>"
        },
        {
          "t": "ex",
          "kind": "survey",
          "save": "coping",
          "scale": "freq",
          "time": "~2 min",
          "sumLabel": "Mestringsstile",
          "h": "Hvordan mestrer du stress?",
          "resultH": "Din mestringsprofil",
          "intro": "15 udsagn om, hvordan du reagerer på stress. Tænk på et par nylige stressende situationer.",
          "stem": "Når noget stressende sker, så...",
          "note": "Dette er et selvrefleksionsspørgeskema skrevet til dette kursus, baseret på almindelige mestringsstrategier i forskning. Det er ikke en valideret klinisk test.",
          "scales": {
            "plan": {
              "name": "Problemløsning",
              "low": "Du starter sjældent med en plan. At opdele et problem i mindre trin kan gøre det mindre.",
              "mid": "Du tager nogle gange problemerne direkte op.",
              "high": "Du handler: du planlægger, indsamler information og arbejder på problemet.",
              "str": "At løse problemer med en plan",
              "tip": "Når du er stresset, så skriv problemet ned og vælg ét lille næste skridt."
            },
            "support": {
              "name": "Søger støtte",
              "low": "Du har tendens til at håndtere stress alene. At dele det kan gøre det lettere.",
              "mid": "Du rækker nogle gange ud til andre, når tingene bliver svære.",
              "high": "Du vender dig mod folk, du stoler på, for at få råd og trøst.",
              "str": "At række ud efter støtte",
              "tip": "Vælg én person, du kan ringe til, når tingene er svære, og fortæl dem det."
            },
            "reframe": {
              "name": "Omramning",
              "low": "Det kan være svært at se en stressende situation fra en anden vinkel.",
              "mid": "Nogle gange formår du at se det store billede.",
              "high": "Du leder efter mening, læring og et bredere perspektiv.",
              "str": "At se det store billede",
              "tip": "Spørg dig selv: Vil det her betyde noget om et år? Hvad kan jeg lære af det?"
            },
            "avoid": {
              "name": "Undgåelse",
              "inv": 1,
              "low": "Du undgår sjældent problemer, hvilket hjælper dig med at håndtere dem.",
              "mid": "Nogle gange udskyder du ting eller distraherer dig selv. En kort pause er fint; langvarig undgåelse er ikke.",
              "high": "Du distraherer ofte dig selv eller udskyder ting. Det giver hurtig lindring, men problemerne kan vokse.",
              "tip": "Tillad dig selv en kort pause, og sæt derefter et tidspunkt for, hvornår du vender tilbage til problemet."
            },
            "rum": {
              "name": "Ruminering",
              "inv": 1,
              "low": "Du sidder sjældent fast i at gennemspille problemer.",
              "mid": "Nogle gange gennemspiller du, hvad der skete, eller forestiller dig det værste.",
              "high": "Du gennemspiller ofte problemer eller forestiller dig det værste, hvilket kan holde stressen i gang.",
              "tip": "Læg mærke til, når du gentager de samme tanker, og skift til \"hvad kan jeg gøre nu?\""
            }
          },
          "items": [
            {
              "t": "lave en plan og tage det første skridt.",
              "k": "plan"
            },
            {
              "t": "tale med en, jeg stoler på, om det.",
              "k": "support"
            },
            {
              "t": "lede efter, hvad jeg kan lære af situationen.",
              "k": "reframe"
            },
            {
              "t": "prøve slet ikke at tænke på det.",
              "k": "avoid"
            },
            {
              "t": "gennemspille hvad der skete igen og igen i mit hoved.",
              "k": "rum"
            },
            {
              "t": "lede efter information, der hjælper mig med at løse problemet.",
              "k": "plan"
            },
            {
              "t": "bede nogen om hjælp eller råd.",
              "k": "support"
            },
            {
              "t": "minde mig selv om, at det betyder mindre om et år.",
              "k": "reframe"
            },
            {
              "t": "distrahere mig selv med min telefon, mad eller TV.",
              "k": "avoid"
            },
            {
              "t": "forestille mig det værst tænkelige resultat.",
              "k": "rum"
            },
            {
              "t": "opdele problemet i mindre dele.",
              "k": "plan"
            },
            {
              "t": "lade folk tæt på mig vide, hvordan jeg har det.",
              "k": "support"
            },
            {
              "t": "prøve at se situationen fra en anden vinkel.",
              "k": "reframe"
            },
            {
              "t": "udskyde at håndtere det.",
              "k": "avoid"
            },
            {
              "t": "blive ved med at spørge mig selv, hvorfor det skete for mig.",
              "k": "rum"
            }
          ]
        },
        {
          "t": "text",
          "h": "Hvilke strategier hjælper?",
          "body": "<p>Ingen strategi er altid rigtig. Distraktion kan være nyttig i kort tid, og nogle problemer kan vitterligt ikke løses.</p><p>På lang sigt forbinder forskning <b>problemløsning, støtte og omramning</b> med bedre trivsel. Psykolog Susan Nolen-Hoeksema viste, at <b>ruminering</b>, hvor man gennemspiller problemer igen og igen, har tendens til at få dårligt humør til at vare længere.</p>"
        },
        {
          "t": "ex",
          "kind": "set",
          "style": "plain",
          "key": "reframe",
          "sumLabel": "Øvelse i omramning: <b>{n}/{t}</b>",
          "time": "~1 min",
          "h": "Øv omramning",
          "intro": "Vælg den tanke, der er mest realistisk og hjælpsom.",
          "items": [
            {
              "q": "Du lavede en fejl i en rapport, som din leder så.",
              "opts": [
                "Jeg ødelægger altid alt.",
                "Det er en fejl. Jeg retter den og tjekker efter næste gang.",
                "Det betyder ingenting."
              ],
              "a": 1,
              "why": "Det er ærligt omkring fejlen og fokuserer på handling uden at katastrofere eller benægte."
            },
            {
              "q": "En ven har ikke svaret på din besked i to dage.",
              "opts": [
                "De må være sure på mig.",
                "De har sikkert travlt. Jeg kan tjekke ind senere.",
                "Jeg er ligeglad alligevel."
              ],
              "a": 1,
              "why": "Det overvejer andre forklaringer i stedet for at springe til den værste."
            },
            {
              "q": "Du fik ikke et job, du gerne ville have.",
              "opts": [
                "Jeg er ikke god nok til noget job.",
                "Det gør ondt. Hvad kan jeg lære til næste ansøgning?",
                "Virksomheden er dum."
              ],
              "a": 1,
              "why": "Det accepterer følelsen og gør den til et næste skridt."
            }
          ]
        },
        {
          "t": "tip",
          "h": "Et 3-minutters stress-nulstilling",
          "list": [
            "Pust ud i længere tid, end du trækker vejret ind, i ét minut.",
            "Sæt ord på følelsen og udløseren i én sætning.",
            "Spørg: hvad er under min kontrol lige nu?",
            "Vælg én lille handling og gør den."
          ]
        },
        {
          "t": "sum",
          "points": [
            "Stress afhænger af, hvordan vi vurderer en situation og vores evne til at håndtere den.",
            "Planlægning, støtte og omramning hjælper ofte på lang sigt.",
            "Kort distraktion er fint; langvarig undgåelse og grublerier holder stressen i gang."
          ]
        }
      ]
    },
    {
      "id": "p4",
      "topic": "thinking",
      "min": 10,
      "title": "Tænkestil: intuition og analyse",
      "takeaway": "Intuition er hurtig og ofte rigtig i kendte situationer. Analyse er langsommere og fanger fælder. Kunsten er at vide, hvornår man skal skifte.",
      "steps": [
        {
          "t": "text",
          "art": "switch",
          "h": "To måder at tænke på",
          "body": "<p>Psykolog Daniel Kahneman beskriver to tænkemåder. <b>System 1</b> er hurtigt, automatisk og intuitivt. <b>System 2</b> er langsomt, krævende og analytisk.</p><p>Vi har brug for begge. Intuition er fantastisk i kendte situationer; analyse beskytter os, når et problem kun ser enkelt ud.</p>"
        },
        {
          "t": "ex",
          "kind": "set",
          "style": "plain",
          "save": "crt",
          "key": "crt",
          "sumLabel": "Refleksionsopgaver: <b>{n}/{t}</b>",
          "time": "~3 min",
          "h": "Hurtige opgaver med et twist",
          "intro": "Fem korte opgaver i stil med Cognitive Reflection Test af Shane Frederick. Det første svar, der falder dig ind, er ofte forkert.",
          "items": [
            {
              "q": "En kop kaffe og en småkage koster $3.30 tilsammen. Kaffen koster $3.00 mere end småkagen. Hvad koster småkagen?",
              "opts": [
                "$0.30",
                "$0.15",
                "$0.10",
                "$0.20"
              ],
              "a": 1,
              "lure": 0,
              "why": "Tjek det hurtige svar: hvis småkagen kostede $0.30, ville kaffen koste $3.30 og totalen $3.60. Det passer ikke. Det rigtige svar: småkagen koster $0.15 og kaffen koster $3.00 mere, altså $3.15. Tilsammen $0.15 + $3.15 = $3.30, og kaffen koster præcis $3.00 mere."
            },
            {
              "q": "4 printere printer 4 sider på 4 minutter. Hvor lang tid tager det 50 printere at printe 50 sider?",
              "opts": [
                "50 minutter",
                "4 minutter",
                "12,5 minutter",
                "1 minut"
              ],
              "a": 1,
              "lure": 0,
              "why": "Hver printer printer én side på 4 minutter. 50 printere printer 50 sider på de samme 4 minutter."
            },
            {
              "q": "Alger i en dam fordobles i areal hver dag. Det tager 30 dage at dække hele dammen. Hvor lang tid tog det at dække halvdelen?",
              "opts": [
                "15 dage",
                "29 dage",
                "20 dage",
                "28 dage"
              ],
              "a": 1,
              "lure": 0,
              "why": "Fordobling betyder, at den var halvt dækket én dag før, den var helt dækket: dag 29."
            },
            {
              "q": "I et løb overhaler du løberen på andenpladsen. Hvilken plads er du på nu?",
              "opts": [
                "Første",
                "Anden",
                "Tredje",
                "Det kommer an på"
              ],
              "a": 1,
              "lure": 0,
              "why": "Du overtog pladsen fra den anden løber, så du er nu nummer to."
            },
            {
              "q": "Anna er den 15. hurtigste og også den 15. langsomste løber i et løb. Hvor mange løbere er der?",
              "opts": [
                "30",
                "29",
                "31",
                "15"
              ],
              "a": 1,
              "lure": 0,
              "why": "14 løbere er hurtigere, 14 er langsommere, plus Anna: 29."
            }
          ]
        },
        {
          "t": "text",
          "h": "Hvorfor det hurtige svar frister os",
          "body": "<p>System 1 springer til et svar, der <b>føles</b> rigtigt. System 2 kan tjekke det, men kun hvis vi bemærker, at noget skal tjekkes.</p><p>Disse gåder måler vanen med at stoppe op og tjekke, kaldet <b>kognitiv refleksion</b>. Det er en færdighed, og den vokser med vanen at spørge: \"Vent, er det virkelig rigtigt?\"</p>"
        },
        {
          "t": "ex",
          "kind": "survey",
          "save": "think",
          "scale": "agree",
          "time": "~1 min",
          "sumLabel": "Tænkestil",
          "h": "Hvordan foretrækker du at tænke?",
          "resultH": "Din tænkestil",
          "intro": "8 udsagn om, hvordan du normalt forstår ting og beslutter dig.",
          "note": "Dette er et selvrefleksionsspørgeskema skrevet til dette kursus, inspireret af forskning i intuitiv og analytisk tænkning. Begge stilarter er værdifulde.",
          "scales": {
            "an": {
              "name": "Analytisk tænkning",
              "low": "Du nyder sjældent lange analyser. En simpel tjekliste hjælper ved store beslutninger.",
              "mid": "Du analyserer, når der er meget på spil.",
              "high": "Du kan lide at gennemtænke ting, sammenligne muligheder og tjekke fakta.",
              "str": "Forsigtig, analytisk tænkning",
              "tip": "Ved vigtige beslutninger, skriv to muligheder ned og deres fordele og ulemper."
            },
            "in": {
              "name": "Intuitiv tænkning",
              "low": "Du stoler ikke meget på mavefornemmelser og foretrækker beviser.",
              "mid": "Du bruger intuition i kendte situationer og tjekker den i nye.",
              "high": "Du stoler på førstehåndsindtryk og mavefornemmelser, og beslutter dig ofte hurtigt.",
              "str": "Hurtig, intuitiv vurdering"
            }
          },
          "items": [
            {
              "t": "Jeg kan lide at gennemtænke problemer grundigt, før jeg handler.",
              "k": "an"
            },
            {
              "t": "Jeg stoler på mine førstehåndsindtryk.",
              "k": "in"
            },
            {
              "t": "Jeg nyder opgaver, der kræver meget tænkning.",
              "k": "an"
            },
            {
              "t": "Jeg følger ofte min mavefornemmelse, når jeg tager beslutninger.",
              "k": "in"
            },
            {
              "t": "Jeg tjekker fakta, før jeg tror på noget.",
              "k": "an"
            },
            {
              "t": "Mine fornemmelser er som regel rigtige.",
              "k": "in"
            },
            {
              "t": "Jeg foretrækker at sammenligne muligheder i detaljer.",
              "k": "an"
            },
            {
              "t": "Jeg kan mærke det rigtige svar, før jeg kan forklare det.",
              "k": "in"
            }
          ]
        },
        {
          "t": "tip",
          "h": "Hvornår skal man skifte til System 2",
          "list": [
            "Beslutningen er vigtig eller svær at fortryde.",
            "Situationen er ny for dig.",
            "Svaret føles indlysende, men nogen er uenige.",
            "Tal, sandsynligheder eller penge er involveret."
          ]
        },
        {
          "t": "sum",
          "points": [
            "System 1 er hurtigt og intuitivt; System 2 er langsomt og analytisk.",
            "Fristende hurtige svar kan være forkerte; refleksion fanger dem.",
            "Stærke tænkere bruger intuition i kendte situationer og analyse i nye."
          ]
        }
      ]
    },
    {
      "id": "p5",
      "topic": "thinking",
      "min": 10,
      "title": "Beslutninger: risiko, tab og tålmodighed",
      "takeaway": "De fleste mennesker føler tab stærkere end gevinster og foretrækker penge nu frem for flere penge senere. At kende dine egne tendenser hjælper dig med at beslutte med vilje.",
      "steps": [
        {
          "t": "text",
          "art": "balance",
          "h": "Hvordan vi beslutter under usikkerhed",
          "body": "<p>Klassisk økonomi antog, at folk vejer odds og udfald rationelt. I 1979 viste psykologerne Daniel Kahneman og Amos Tversky med deres <b>prospektteori</b>, at virkelige beslutninger følger andre regler.</p><p>I denne lektion skal du træffe et par hurtige valg. Der er ingen rigtige svar: De viser din personlige stil.</p>"
        },
        {
          "t": "ex",
          "kind": "choices",
          "save": "risk",
          "time": "~2 min",
          "sumLabel": "Beslutningsstil",
          "h": "Træf dine valg",
          "resultH": "Din beslutningsstil",
          "intro": "15 imaginære valg med penge. Vælg det, du rent faktisk ville vælge.",
          "note": "Baseret på klassiske beslutningsopgaver fra adfærdsøkonomi. Resultaterne viser kun dine valg i denne test.",
          "scales": {
            "risk": {
              "name": "Risikovillighed",
              "lo": "Forsigtig",
              "hi": "Modig",
              "low": "Du foretrækker det sikre, selvom et sats måske kan give mere.",
              "mid": "Du tager risici, når oddsene ser gode nok ud.",
              "high": "Du er tryg ved risiko og går efter større mulige gevinster.",
              "str": "Vilje til at tage chancer"
            },
            "loss": {
              "name": "Tryghed ved tab",
              "lo": "Tabs-avers",
              "hi": "Tabs-tolerant",
              "low": "Tab vejer tungt for dig, så du har brug for en stor mulig gevinst for at acceptere en risiko. Dette er meget almindeligt.",
              "mid": "Du accepterer et muligt tab, når gevinsten er klart større.",
              "high": "Mulige tab skræmmer dig ikke meget, når væddemålet er fair.",
              "tip": "Når frygten for at tabe stopper dig, så sammenlign den realistiske gevinst og det realistiske tab side om side."
            },
            "patience": {
              "name": "Tålmodighed",
              "lo": "Nu",
              "hi": "Senere",
              "low": "Du foretrækker stærkt belønninger nu, selv når det kan betale sig at vente.",
              "mid": "Du venter, når den ekstra belønning er stor nok.",
              "high": "Du venter gerne på en større belønning senere.",
              "str": "Tålmodighed med langsigtede mål",
              "tip": "Gør fremtidige belønninger konkrete: Forestil dig, hvad det større beløb vil give dig."
            }
          },
          "items": [
            {
              "k": "risk",
              "a": "Få $20 sikkert",
              "b": "Kast en mønt: $100 eller intet"
            },
            {
              "k": "risk",
              "a": "Få $35 sikkert",
              "b": "Kast en mønt: $100 eller intet"
            },
            {
              "k": "risk",
              "a": "Få $50 sikkert",
              "b": "Kast en mønt: $100 eller intet"
            },
            {
              "k": "risk",
              "a": "Få $65 sikkert",
              "b": "Kast en mønt: $100 eller intet"
            },
            {
              "k": "risk",
              "a": "Få $80 sikkert",
              "b": "Kast en mønt: $100 eller intet"
            },
            {
              "k": "loss",
              "q": "Vil du acceptere dette møntkast?",
              "a": "Nej, spring over",
              "b": "Ja: plat du vinder $60, krone du taber $50"
            },
            {
              "k": "loss",
              "q": "Vil du acceptere dette møntkast?",
              "a": "Nej, spring over",
              "b": "Ja: plat du vinder $80, krone du taber $50"
            },
            {
              "k": "loss",
              "q": "Vil du acceptere dette møntkast?",
              "a": "Nej, spring over",
              "b": "Ja: plat du vinder $100, krone du taber $50"
            },
            {
              "k": "loss",
              "q": "Vil du acceptere dette møntkast?",
              "a": "Nej, spring over",
              "b": "Ja: plat du vinder $150, krone du taber $50"
            },
            {
              "k": "loss",
              "q": "Vil du acceptere dette møntkast?",
              "a": "Nej, spring over",
              "b": "Ja: plat du vinder $200, krone du taber $50"
            },
            {
              "k": "patience",
              "a": "$100 i dag",
              "b": "$105 om 3 måneder"
            },
            {
              "k": "patience",
              "a": "$100 i dag",
              "b": "$115 om 3 måneder"
            },
            {
              "k": "patience",
              "a": "$100 i dag",
              "b": "$130 om 3 måneder"
            },
            {
              "k": "patience",
              "a": "$100 i dag",
              "b": "$150 om 3 måneder"
            },
            {
              "k": "patience",
              "a": "$100 i dag",
              "b": "$200 om 3 måneder"
            }
          ]
        },
        {
          "t": "text",
          "h": "Tab gør mere ondt",
          "body": "<p>En af Kahneman og Tverskys vigtigste opdagelser er <b>tabsaversion</b>: at tabe $50 føles omtrent dobbelt så dårligt, som det føles godt at vinde $50. Det er derfor, mange mennesker afviser et fair møntkast, medmindre den mulige gevinst er cirka dobbelt så stor som det mulige tab.</p><p>Tabsaversion beskytter os, men den kan også holde os fast i et dårligt job, en dårlig investering eller en gammel vane.</p>"
        },
        {
          "t": "text",
          "h": "Nu eller senere",
          "body": "<p>Folk har også en tendens til at vurdere belønninger lavere, jo længere ude i fremtiden de ligger. Økonomer kalder dette <b>tidspræference</b> (delay discounting). En stærk præference for \"nu\" gør det sværere at spare op, studere og opretholde sunde vaner.</p><p>Tålmodighed kan støttes: gør fremtidige belønninger konkrete, fjern fristelser og opsæt automatiske valg, såsom automatiske opsparinger.</p>"
        },
        {
          "t": "quiz",
          "q": "Hvorfor afviser mange mennesker et møntkast om at \"vinde $60 eller tabe $50\", selvom det i gennemsnit kan betale sig?",
          "opts": [
            "De kan ikke regne",
            "Tab føles stærkere end tilsvarende gevinster",
            "Mønter er uretfærdige",
            "Folk undgår altid enhver risiko"
          ],
          "a": 1,
          "why": "Det er tabsaversion: det mulige tab på $50 føles større end den mulige gevinst på $60."
        },
        {
          "t": "sum",
          "points": [
            "Risikovillighed beskriver, hvor meget usikkerhed du accepterer for en større gevinst.",
            "Tab føles normalt omkring dobbelt så stærkt som tilsvarende gevinster.",
            "Belønninger føles mindre, jo længere væk de er; konkrete mål hjælper dig med at vente."
          ]
        }
      ]
    },
    {
      "id": "p6",
      "topic": "motivation",
      "min": 12,
      "title": "Motivation og værdier",
      "takeaway": "Du trives, når tre behov er opfyldt: autonomi, kompetence og samhørighed. Dine værdier viser, hvad disse behov betyder for dig.",
      "steps": [
        {
          "t": "text",
          "art": "compass",
          "h": "Hvad driver dig",
          "body": "<p>Psykologerne Edward Deci og Richard Ryan udviklede <b>selvbestemmelsesteorien</b>. Den siger, at mennesker trives, når tre grundlæggende behov er opfyldt:</p><ul><li><b>Autonomi:</b> følelsen af, at dine handlinger er dit eget valg</li><li><b>Kompetence:</b> følelsen af at være dygtig og udvikle sig</li><li><b>Samhørighed:</b> følelsen af at være forbundet med andre mennesker</li></ul>"
        },
        {
          "t": "ex",
          "kind": "survey",
          "save": "sdt",
          "scale": "agree",
          "time": "~2 min",
          "sumLabel": "Psykologiske behov",
          "h": "Hvor godt er dine behov opfyldt?",
          "resultH": "Dine behov lige nu",
          "intro": "9 udsagn om dit liv i de seneste uger.",
          "note": "Dette er et selvrefleksionsspørgeskema skrevet til dette kursus, baseret på selvbestemmelsesteorien. Det afspejler dine seneste uger, ikke et fast personlighedstræk.",
          "scales": {
            "au": {
              "name": "Autonomi",
              "low": "Du føler måske ofte, at du gør ting, fordi du er nødt til det. Små valg kan genoprette en følelse af kontrol.",
              "mid": "Du har en vis valgfrihed, men ikke på alle områder.",
              "high": "Du føler, at dit liv afspejler dine egne valg.",
              "str": "En stærk følelse af valg",
              "tip": "Find et område, hvor du kan træffe dit eget valg i denne uge, selv et lille et."
            },
            "co": {
              "name": "Kompetence",
              "low": "Du tvivler måske på dine evner for tiden. Små, opnåelige mål genopbygger selvtilliden.",
              "mid": "Du føler dig kompetent på nogle områder og mindre sikker på andre.",
              "high": "Du føler dig kompetent og ser dig selv vokse.",
              "str": "Tillid til dine evner",
              "tip": "Sæt et lille mål, du kan nå på en dag, og læg mærke til fremskridtet."
            },
            "re": {
              "name": "Tilhørsforhold",
              "low": "Du føler dig måske mindre forbundet med andre for tiden. En ærlig samtale kan gøre en forskel.",
              "mid": "Du har nogle tætte forbindelser, selvom du måske ønsker flere.",
              "high": "Du føler dig tæt på folk og ved, at du kan regne med dem.",
              "str": "Tætte, støttende relationer",
              "tip": "Ræk ud til én person i denne uge bare for at tale sammen, uden at der behøver være en grund."
            }
          },
          "items": [
            {
              "t": "Jeg føler mig fri til at bestemme, hvordan jeg gør mit arbejde eller mine studier.",
              "k": "au"
            },
            {
              "t": "Jeg føler mig kompetent til det meste af det, jeg gør.",
              "k": "co"
            },
            {
              "t": "Jeg føler mig tæt på menneskene omkring mig.",
              "k": "re"
            },
            {
              "t": "Jeg gør ofte ting, kun fordi jeg er nødt til det.",
              "k": "au",
              "r": 1
            },
            {
              "t": "Jeg føler ofte, at jeg ikke er god nok.",
              "k": "co",
              "r": 1
            },
            {
              "t": "Jeg føler mig ofte ensom, selv blandt andre mennesker.",
              "k": "re",
              "r": 1
            },
            {
              "t": "Min hverdag afspejler det, jeg virkelig ønsker.",
              "k": "au"
            },
            {
              "t": "For nylig lærte eller gjorde jeg noget, jeg er stolt af.",
              "k": "co"
            },
            {
              "t": "Der er mennesker, jeg kan regne med, når jeg har brug for hjælp.",
              "k": "re"
            }
          ]
        },
        {
          "t": "text",
          "h": "Værdier: dit indre kompas",
          "body": "<p>Psykologen Shalom Schwartz studerede værdier i dusinvis af lande og fandt <b>ti grundlæggende værdier</b>, der optræder på tværs af kulturer. Alle har alle ti, men i en forskellig rækkefølge af betydning.</p><p>Nogle værdier trækker i modsatte retninger: <b>frihed og fornyelse</b> over for <b>tryghed og tradition</b>, <b>personlig succes</b> over for <b>omsorg for andre</b>.</p>"
        },
        {
          "t": "ex",
          "kind": "cardsort",
          "save": "values",
          "time": "~2 min",
          "sumLabel": "Topværdier",
          "h": "Sortér dine værdier",
          "intro": "Vælg de tre værdier, der betyder mest for dig, og derefter de to, der betyder mindst.",
          "values": [
            {
              "id": "sd",
              "name": "Selvstændighed",
              "desc": "Frihed til at tænke og handle uafhængigt, kreativitet"
            },
            {
              "id": "st",
              "name": "Stimulering",
              "desc": "Fornyelse, spænding og udfordring"
            },
            {
              "id": "he",
              "name": "Nydelse",
              "desc": "At nyde livet og dets glæder"
            },
            {
              "id": "ac",
              "name": "Præstation",
              "desc": "Personlig succes og at vise kompetence"
            },
            {
              "id": "po",
              "name": "Magt",
              "desc": "Status, indflydelse og kontrol over ressourcer"
            },
            {
              "id": "se",
              "name": "Tryghed",
              "desc": "Sikkerhed, stabilitet og orden"
            },
            {
              "id": "cf",
              "name": "Konformitet",
              "desc": "At følge regler og leve op til forventninger"
            },
            {
              "id": "tr",
              "name": "Tradition",
              "desc": "Respekt for skikke, kultur eller tro"
            },
            {
              "id": "be",
              "name": "Venlighed",
              "desc": "Omsorg for dine nærmeste"
            },
            {
              "id": "un",
              "name": "Universalisme",
              "desc": "Retfærdighed, tolerance og omsorg for naturen og alle mennesker"
            }
          ],
          "axes": [
            {
              "a": [
                "sd",
                "st",
                "he"
              ],
              "b": [
                "se",
                "cf",
                "tr"
              ],
              "aTxt": "Du hælder mod <b>åbenhed for forandring</b>: frihed, nyheder og din egen vej betyder mere end stabilitet.",
              "bTxt": "Du hælder mod <b>stabilitet</b>: tryghed, regler og kontinuitet betyder mere end nyheder.",
              "eq": "Du balancerer <b>frihed og stabilitet</b>, uden at nogen af delene dominerer."
            },
            {
              "a": [
                "ac",
                "po"
              ],
              "b": [
                "be",
                "un"
              ],
              "aTxt": "Du hælder mod <b>personlig succes</b>: præstation og indflydelse er stærke drivkræfter for dig.",
              "bTxt": "Du hælder mod <b>omsorg for andre</b>: venlighed og retfærdighed guider mange af dine valg.",
              "eq": "Du balancerer <b>personlig succes og omsorg for andre</b>."
            }
          ]
        },
        {
          "t": "tip",
          "h": "Lev efter dine værdier",
          "list": [
            "Se på dine tre vigtigste værdier. Hvilken får mindst tid i din uge?",
            "Planlæg én handling, der støtter den i løbet af de næste syv dage.",
            "Når valg føles svære, så spørg dig selv, hvilken mulighed der passer bedst til dine værdier."
          ]
        },
        {
          "t": "sum",
          "points": [
            "Autonomi, kompetence og samhørighed er grundlæggende psykologiske behov.",
            "Ti grundlæggende værdier findes på tværs af kulturer, i forskellig rækkefølge for hver person.",
            "Nogle værdier trækker i hver sin retning; dine valg viser dine prioriteter."
          ]
        }
      ]
    },
    {
      "id": "p7",
      "topic": "portrait",
      "min": 5,
      "title": "Din tænkeprofil",
      "takeaway": "En profil er et øjebliksbillede, ikke en dom. Tag testene igen om et par måneder og se, hvad der har ændret sig.",
      "steps": [
        {
          "t": "text",
          "art": "radar",
          "h": "Samlet set",
          "body": "<p>Du har udforsket personlighed, følelser, stress, tænkning, beslutninger, behov og værdier. Lad os nu samle dine svar i én tænkeprofil.</p><p>Når du læser den, så husk: dette er en beskrivelse af, hvordan du ser dig selv i dag, ikke en fastlåst dom.</p>"
        },
        {
          "t": "portrait"
        },
        {
          "t": "tip",
          "h": "Sådan bruger du din profil",
          "list": [
            "Vælg én styrke og brug den bevidst i denne uge.",
            "Vælg én idé til vækst og prøv den i syv dage.",
            "Vis profilen til en, der kender dig godt. Er de enige?",
            "Tag testene igen om tre måneder og sammenlign."
          ]
        }
      ]
    }
  ]
};
