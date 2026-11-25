window.COURSE = {
id: 'sharp-mind-v1', lang: 'en',
title: 'Sharp Mind <em>Foundations</em>',
sub: 'Practical techniques for memory, logic and focus, with hands-on exercises in every lesson.',
topics: [{id:'memory', name:'Memory'}, {id:'logic', name:'Logic'}, {id:'attention', name:'Focus & speed'}],
ui: {
  course:'Course', nLessons:'{n} lessons', minutes:'~{n} min', level:'Beginner friendly', progress:'{n}/{t} done',
  startCourse:'Start the course', continueL:'Continue: lesson {n}', reviewCourse:'Review the course', youLearn:'What you will train', lessonsH:'Lessons',
  minShort:'{n} min', completed:'Completed', upNext:'Up next', reset:'Reset progress', close:'Close',
  cont:'Continue', finish:'Finish lesson', skip:'Skip this exercise', start:'Start', check:'Check', tryAgain:'Try again', done:'Done',
  nextRound:'Next round', nextQ:'Next question', seeResult:'See result', hint:'Show a hint',
  tryToday:'Try it today', quickCheck:'Quick check', keyPoints:'Key points', recap:'What you learned', exercise:'Exercise',
  right:'Correct!', notQuite:'Not quite', yourResult:'Your result', yourScore:'Your score', qOf:'Question {n} of {t}',
  setPerfect:'Perfect score. Great work!', setGood:'Good job. Read the explanations for the ones you missed.', setLow:'These take practice. Try again after reading the explanations.',
  digitsN:'{n} digits', typeDigits:'Type the digits in order', itWas:'It was: {x}', yourSpan:'Your digit span',
  spanHigh:'Excellent. That is above the typical range.', spanMid:'Solid. Most adults land between 5 and 7.', spanLow:'A good start. Chunking, coming up next, will help a lot.',
  sumSpan:'Digit span: <b>{n}</b>',
  round1plain:'Round 1: one long row', round2chunk:'Round 2: read it as groups', typeN:'Type all {n} digits',
  noChunks:'No chunks', withChunks:'With chunks', chunkBetter:'Grouping helped. Your brain held fewer, bigger units.', chunkSame:'No difference this time. Try again and say each group out loud in your head.',
  sumChunk:'Chunking: <b>{a} → {b}</b> of {n}',
  memorise:'Memorise the words', imReady:"I'm ready", pickWords:'Tap the {n} words you saw', selected:'Selected: {n}',
  found:'Found', wrongPicks:'Wrong picks', beforeAfter:'Before and after', before:'Before', withStory:'With a story',
  storyBetter:'The story method worked. Linked images are easier to pull back out.', storySame:'Not a big jump yet. Stories get faster to build with a little practice.',
  scoreNote:'Score = words found minus wrong picks. Remember this number.', sumWords:'Words: <b>{n}/{t}</b>',
  stroopB1:'Round 1: words match', stroopB2:'Round 2: words lie', tapInk:'Tap the colour of the ink',
  stroopMid:'Now the words will lie', stroopMidTxt:'The word and the ink colour will be different. Still tap the ink colour.',
  matching:'Matching', conflicting:'Conflicting', ms:'ms', stroopCost:'Extra time when words lie', mistakes:'Mistakes', sumStroop:'Stroop cost: <b>{n} ms</b>',
  colors:[{name:'RED', btn:'Red', hex:'#E5484D'}, {name:'BLUE', btn:'Blue', hex:'#3E63DD'}, {name:'GREEN', btn:'Green', hex:'#1F9D55'}, {name:'YELLOW', btn:'Yellow', hex:'#E0A100'}],
  findAll:'Tap every <b style="font-family:Georgia,serif;font-size:20px">{x}</b>', wrongTaps:'Wrong taps', time:'Time', s:'s', sumCancel:'Targets: <b>{n}/{t}</b> in {s} s',
  find:'Find', yourTime:'Your time', attempts:'Attempts', best:'Best', schFast:'Very fast. Your side vision is doing the work.', schMid:'Good pace. Try the centre trick to go faster.', schSlow:'A fine first try. Times drop quickly with practice.', sumSchulte:'Schulte table: <b>{n} s</b>',
  correct:'Correct', same:'Same', different:'Different', correctIn:'Correct answers in 30 seconds', accuracy:'Accuracy', sdSlow:'Slow down a little: accuracy first, then speed.', sdGood:'Good balance of speed and accuracy.', sumSD:'Same or different: <b>{n}</b> ({a}%)',
  lessonN:'Lesson {n}', lessonDone:'Lesson complete!', courseDone:'Course complete!', courseDoneTxt:'You finished all six lessons. Keep the daily habits going and come back to any exercise to beat your scores.',
  yourResults:'Your results', quizScore:'Quick checks', remember:'Remember', nextLesson:'Next: lesson {n}', backCourse:'Back to course'
},
lessons: [
/* ---------------- 1 ---------------- */
{ id:'l1', topic:'memory', min:10, title:'Working memory: your mental notepad',
  takeaway:'Your notepad holds about four meaningful units. Make each unit bigger by grouping and giving it meaning.',
  steps:[
  {t:'text', art:'brain', h:'Meet your mental notepad', body:`<p>Working memory holds information for a few seconds while you use it: a code from a text message, the start of a long sentence, the numbers in a sum you do in your head.</p><p>It is small for everyone. The good news: you can learn to use it far better.</p>`},
  {t:'ex', kind:'digitspan', key:'span', start:4, max:10, time:'~2 min', h:'How big is your notepad?', intro:'Digits appear one at a time. Then type them in the same order. Each correct round adds one digit. Two misses in a row end the test.'},
  {t:'text', h:'Why it fills up so fast', body:`<p>In 1956 psychologist George Miller described the famous limit of <b>"seven, plus or minus two"</b> items. Later research by Nelson Cowan suggests the real limit is closer to <b>four</b> units.</p><p>The key word is <b>units</b>. A unit does not have to be a single digit or letter.</p>`},
  {t:'text', art:'chunk', h:'Chunking: pack more into each slot', body:`<p>A <b>chunk</b> is a group your brain treats as one item.</p><div class="ex-box"><b>FBICIAUSA</b> is nine letters to hold.<br><b>FBI · CIA · USA</b> is just three.</div><p>Phone numbers, card numbers and postcodes are printed in groups for exactly this reason.</p>`},
  {t:'quiz', q:'You need to remember 2 0 2 6 1 9 4 5. What is the smartest way?', opts:['Hold eight single digits','Turn it into two years: 2026 and 1945','Read it faster','Repeat only the first digit'], a:1, why:'Two familiar years are two chunks instead of eight items. Linking chunks to things you already know makes them even stronger.'},
  {t:'ex', kind:'chunk', key:'chunk', len:12, ms:6000, group:3, time:'~2 min', h:'Feel the difference', intro:'You will see a 12-digit number for 6 seconds, twice. First as one long row, then split into groups of three. Try to recall each one.'},
  {t:'tip', h:'Use chunking every day', list:['Split phone numbers into 3 + 3 + 4 and say them with rhythm.','Give number groups meaning: years, ages, prices, times.','Shopping list? Group it by aisle: dairy, fruit, bakery.','Learning new words? Group them by theme, not alphabet.']},
  {t:'text', h:'An honest note', body:`<p>Practice makes you better at the exact tasks you practise, and strategies like chunking help immediately.</p><p>Whether brain-training games raise general intelligence is still debated by scientists. That is why this course focuses on <b>techniques you can use in real life</b>, not just high scores.</p>`},
  {t:'quiz', q:'What makes a chunk powerful?', opts:['It is short','It means something to you','It is written down','It contains only numbers'], a:1, why:'Meaning is the glue. "1945" is easy because it is a year you know, not because it is four digits.'},
  {t:'sum', points:['Working memory holds about four meaningful units at a time.','Chunking packs several items into one unit.','Meaning and rhythm make chunks stick.']}
  ]},
/* ---------------- 2 ---------------- */
{ id:'l2', topic:'memory', min:12, title:'Remember anything with stories and places',
  takeaway:'Turn items into vivid images, link them into a story or place them along a familiar route, then review on spaced days.',
  steps:[
  {t:'ex', kind:'wordpick', key:'base', sec:30, time:'~1 min', h:'Quick memory check', intro:'Memorise these 10 words in 30 seconds. Use any method you like. Then pick them out of a longer list.',
   words:['piano','banana','rocket','umbrella','lion','candle','bicycle','castle','pillow','clock'],
   decoys:['guitar','apple','planet','raincoat','tiger','lamp','scooter','tower','blanket','watch'], sumLabel:'Before: <b>{n}/{t}</b>'},
  {t:'text', art:'chain', h:'Your brain loves stories', body:`<p>Lists are hard because the items have nothing to do with each other. Stories are easy because each event leads to the next.</p><p>The <b>story method</b> links items into a short, vivid and slightly crazy plot. When you recall one image, it pulls the next one along.</p>`},
  {t:'text', h:'How to build a memory story', body:`<ol><li><b>See it.</b> Picture each item clearly, in colour.</li><li><b>Link it.</b> Make each item do something to the next one.</li><li><b>Exaggerate.</b> Huge, funny, loud or strange beats ordinary.</li></ol><div class="ex-box">Words: piano, banana, rocket, moon.<br>A <b>piano</b> falls on a giant <b>banana</b>. The banana squirts into a <b>rocket</b>, which blasts off and crashes into the <b>moon</b>.</div>`},
  {t:'text', art:'loci', h:'The memory palace', body:`<p>The <b>method of loci</b> is about 2,500 years old. Legend credits the Greek poet Simonides. Memory champions still use it today.</p><p>Pick a route you know well, like your home: front door, hallway, kitchen, sofa, bed. Place one image at each stop. To recall, walk the route in your mind and look around.</p>`},
  {t:'quiz', q:'Which image will you remember best for the word CAT?', opts:['A cat','A giant cat playing drums on your front doorstep','The letters C, A, T','A photo of a cat you saw once'], a:1, why:'It is vivid, unusual and placed in a location you know. Those three things make an image stick.'},
  {t:'tip', kicker:'Your turn', h:'Get ready for round two', body:`<p>Next you will get <b>10 new words</b>. As they appear:</p>`, list:['Choose a route: door, hallway, kitchen, sofa, bed.','Put two words at each stop and make them interact.','Or link all ten into one wild story.','Keep the images big and strange.']},
  {t:'ex', kind:'wordpick', key:'story', compare:'base', sec:30, time:'~1 min', h:'Now with a story', intro:'10 new words, 30 seconds. Link them into a story or place them along your route.',
   words:['anchor','dragon','teapot','ladder','cactus','robot','mirror','pumpkin','whistle','volcano'],
   decoys:['boat','snake','cup','stairs','flower','computer','window','carrot','bell','mountain'], sumLabel:'With a story: <b>{n}/{t}</b>'},
  {t:'text', art:'curve', h:'Make it last: spaced review', body:`<p>In the 1880s Hermann Ebbinghaus showed that we forget fastest in the first days after learning.</p><p>Each time you <b>pull a memory back out</b>, it fades more slowly. Review after 1 day, 3 days and a week. Test yourself instead of rereading.</p>`},
  {t:'quiz', q:'What is the best way to review something you learned?', opts:['Reread your notes many times in one evening','Recall it from memory, spread over several days','Highlight the key words','Play a recording in the background'], a:1, why:'Active recall plus spacing beats rereading. The effort of remembering is what strengthens the memory.'},
  {t:'sum', points:['Linked, vivid images are far easier to recall than a plain list.','A memory palace stores images along a route you already know.','Review on spaced days and test yourself instead of rereading.']}
  ]},
/* ---------------- 3 ---------------- */
{ id:'l3', topic:'logic', min:10, title:'Spotting patterns',
  takeaway:'Check differences, then ratios, then alternating steps, then known series. And always test a guess that could prove you wrong.',
  steps:[
  {t:'text', art:'pattern', h:'Patterns are everywhere', body:`<p>Finding the rule behind data is at the heart of reasoning tests and everyday thinking: prices, schedules, habits, trends.</p><p>Today you will learn a simple routine that cracks most number sequences.</p>`},
  {t:'text', h:'The 4-step routine', body:`<ol><li><b>Differences.</b> Subtract each number from the next. Is the gap constant?</li><li><b>Ratios.</b> If not, check for ×2, ×3 or ÷2.</li><li><b>Two tracks.</b> Maybe two patterns take turns.</li><li><b>Known series.</b> Squares (1, 4, 9), Fibonacci (1, 1, 2, 3, 5), primes (2, 3, 5, 7).</li></ol>`},
  {t:'ex', kind:'set', key:'seq1', sumLabel:'Number sequences: <b>{n}/{t}</b>', time:'~3 min', h:'Crack the sequence', intro:'Find the next number. Use the 4-step routine. A hint is there if you need it.', items:[
    {q:'3, 7, 11, 15, ?', opts:['18','19','20','21'], a:1, hint:'Look at the gap between neighbours.', why:'The gap is always +4: 15 + 4 = 19.'},
    {q:'2, 6, 18, 54, ?', opts:['108','162','72','160'], a:1, hint:'The gaps grow fast. Try dividing.', why:'Each number is ×3: 54 × 3 = 162.'},
    {q:'1, 4, 9, 16, 25, ?', opts:['30','36','35','49'], a:1, hint:'Think of 1×1, 2×2, 3×3…', why:'These are squares: 6 × 6 = 36.'},
    {q:'5, 8, 6, 9, 7, ?', opts:['10','8','5','11'], a:0, hint:'The steps go up, then down.', why:'+3, then −2, repeating: 7 + 3 = 10.'},
    {q:'1, 1, 2, 3, 5, 8, ?', opts:['11','12','13','15'], a:2, hint:'Look at the two numbers before each one.', why:'Each number is the sum of the two before it (Fibonacci): 5 + 8 = 13.'},
    {q:'2, 3, 5, 9, 17, ?', opts:['25','31','33','34'], a:2, hint:'Write down the gaps: 1, 2, 4, 8…', why:'The gaps double: +1, +2, +4, +8, +16. So 17 + 16 = 33.'}]},
  {t:'text', h:'Beware your first idea', body:`<p>In a classic 1960 experiment, Peter Wason showed people the numbers <b>2, 4, 6</b> and asked them to discover his rule by testing their own triples.</p><p>Most guessed "even numbers going up by 2" and only tested examples that fit, like 8, 10, 12. The real rule was simply <b>"any three increasing numbers"</b>.</p><p>Good thinkers also test examples that could prove them <b>wrong</b>.</p>`},
  {t:'quiz', q:'You think the rule is "goes up by 2". Which test tells you the most?', opts:['8, 10, 12','20, 22, 24','1, 5, 30','100, 102, 104'], a:2, why:'It breaks your rule. If it still fits the real rule, you instantly learn your guess was too narrow. The other options only confirm what you already believe.'},
  {t:'ex', kind:'set', key:'seq2', sumLabel:'Letters & mixed: <b>{n}/{t}</b>', time:'~3 min', h:'Level up: letters and mixed rules', intro:'Same routine, new disguises. Letters are just numbers in their place in the alphabet.', items:[
    {q:'A, C, E, G, ?', opts:['H','I','J','K'], a:1, hint:'Count the letters you skip.', why:'Skip one letter each time: G, (H), I.'},
    {q:'Z, X, V, T, ?', opts:['S','R','Q','P'], a:1, hint:'Go backwards through the alphabet.', why:'Backwards, skipping one: T, (S), R.'},
    {q:'2, 4, 3, 6, 5, 10, ?', opts:['9','20','11','15'], a:0, hint:'Two different operations take turns.', why:'×2, then −1, repeating: 10 − 1 = 9.'},
    {q:'J, F, M, A, M, ?', opts:['J','A','S','N'], a:0, hint:'Think about the calendar.', why:'First letters of the months: January, February, March, April, May, June.'},
    {q:'1, 2, 6, 24, ?', opts:['48','96','120','144'], a:2, hint:'Try ratios. Do they change?', why:'×2, ×3, ×4, ×5: 24 × 5 = 120.'}]},
  {t:'tip', h:'Pattern thinking in real life', list:['Before deciding, ask: what is the rule here, and what would break it?','Track a habit for a week and look for the pattern in the numbers.','When a story "obviously" fits, look for one fact that does not.']},
  {t:'sum', points:['Use the routine: differences, ratios, two tracks, known series.','Letters behave like numbers: their position in the alphabet.','Test examples that could prove your idea wrong, not just ones that fit.']}
  ]},
/* ---------------- 4 ---------------- */
{ id:'l4', topic:'logic', min:12, title:'Visual logic and clear reasoning',
  takeaway:'Check one feature at a time in visual puzzles. In arguments, use only what is given: "sounds likely" is not "must be true".',
  steps:[
  {t:'text', art:'matrix', h:'How to read a matrix', body:`<p>Matrix puzzles, like those in Raven's Progressive Matrices from 1938, show a 3 × 3 grid with one cell missing.</p><p>Each row and column follows rules about <b>shape</b>, <b>number</b> and <b>colour</b>. The trick is to check <b>one feature at a time</b> instead of staring at the whole picture.</p>`},
  {t:'tip', kicker:'Method', h:'Three questions for every grid', list:['Shape: is it the same along a row, or does each shape appear once?','Number: does the count grow 1, 2, 3 or stay the same?','Colour: fixed per column, or each style once per row?']},
  {t:'ex', kind:'matrix', key:'mx', sumLabel:'Matrices: <b>{n}/{t}</b>', time:'~3 min', h:'Complete the grid', intro:'Pick the piece that fits the bottom-right cell. Puzzles get harder as you go.', items:[
    {shape:'row', count:'col', fill:'const', hint:'Look at one row. What stays the same? What grows?', why:'Each row keeps one shape, and the number of shapes grows 1, 2, 3 from left to right.'},
    {shape:'row', count:'const', fill:'col', hint:'Compare columns: what does each column share?', why:'Each row keeps one shape, and each column keeps one colour style.'},
    {shape:'latin', count:'col', fill:'const', hint:'Does any shape repeat in a row?', why:'Every shape appears exactly once in each row and column, and the count grows from left to right.'},
    {shape:'latin', count:'row', fill:'latin2', hint:'Check shape, then number, then colour separately.', why:'Shapes and colour styles each appear once per row and column, and the number of shapes is set by the row.'}]},
  {t:'text', art:'logic', h:'From pictures to words: deduction', body:`<p><b>Deduction</b> means reaching a conclusion that <b>must</b> be true if the starting statements are true.</p><div class="ex-box">All roses are flowers. Some flowers fade quickly.<br>So some roses fade quickly?<br><b>Not necessarily.</b> The fast-fading flowers might all be tulips.</div><p>This is the most common trap: a conclusion that sounds right but does not follow.</p>`},
  {t:'tip', kicker:'Method', h:'How to judge an argument', list:['Use only what the statements say, not what you know about the world.','Ask: could the statements be true and the conclusion false?','If yes, the answer is "Can\'t tell". If the statements rule it out, it is "False".']},
  {t:'ex', kind:'set', style:'syl', key:'syl', sumLabel:'Deduction: <b>{n}/{t}</b>', time:'~3 min', h:'True, false or can\'t tell?', intro:'Assume the statements are true. Does the conclusion follow?', items:[
    {q:'All bloops are razzies.<br>All razzies are lazzies.', c:'So all bloops are lazzies.', opts:['True','False',"Can't tell"], a:0, why:'Bloops sit inside razzies, which sit inside lazzies. Nonsense words help you ignore what you "know".'},
    {q:'Some cats are black.<br>Tom is a cat.', c:'So Tom is black.', opts:['True','False',"Can't tell"], a:2, why:'"Some" does not tell us which cats. Tom might be ginger.'},
    {q:'No fish can fly.<br>A salmon is a fish.', c:'So a salmon can fly.', opts:['True','False',"Can't tell"], a:1, why:'The statements directly rule it out.'},
    {q:'All managers at Nova speak French.<br>Ana speaks French.', c:'So Ana is a manager at Nova.', opts:['True','False',"Can't tell"], a:2, why:'Lots of people who are not managers speak French too. The rule only works in one direction.'},
    {q:'If it rains, the match is cancelled.<br>The match was not cancelled.', c:'So it did not rain.', opts:['True','False',"Can't tell"], a:0, why:'If it had rained, the match would have been cancelled. It was not, so it did not rain.'},
    {q:'If it rains, the match is cancelled.<br>The match was cancelled.', c:'So it rained.', opts:['True','False',"Can't tell"], a:2, why:'The match could have been cancelled for another reason. This trap has a name: affirming the consequent.'}]},
  {t:'sum', points:['In visual puzzles, check shape, number and colour one at a time.','A valid conclusion must be true whenever the statements are true.','"All A are B" does not mean "all B are A".']}
  ]},
/* ---------------- 5 ---------------- */
{ id:'l5', topic:'attention', min:10, title:'Focus: train your attention',
  takeaway:'Focus is aiming the spotlight and ignoring the rest. Remove distractions instead of fighting them, and work in single-task blocks.',
  steps:[
  {t:'text', art:'focus', h:'Attention is a spotlight', body:`<p>Your senses take in far more than you can process, so your brain picks a spotlight and dims everything else.</p><p>Strong focus has two parts: <b>aiming</b> the spotlight where you want it, and <b>ignoring</b> what tries to pull it away.</p>`},
  {t:'ex', kind:'stroop', key:'stroop', n:10, time:'~2 min', h:'The colour challenge', intro:'Tap the colour of the ink, not the word you read. Round 1 is easy. In round 2 the words start lying.'},
  {t:'text', h:'What just happened?', body:`<p>You felt the <b>Stroop effect</b>, first published by John Ridley Stroop in 1935.</p><p>Reading is so automatic that the word fights the colour. Your brain needs extra time to hold back the word, and that holding back is a core part of focus.</p>`},
  {t:'text', art:'switch', h:'The myth of multitasking', body:`<p>When you switch tasks, your brain has to reload the rules of each one. Research on task switching shows that work after a switch is slower and has more errors.</p><p>"Doing two things at once" is usually fast switching, and you pay for every switch.</p>`},
  {t:'ex', kind:'cancel', key:'cancel', target:'b', distract:['d','p','q'], targets:12, sec:30, time:'~1 min', h:'Find the targets', intro:'Tap every letter <b>b</b> as fast as you can. Watch out for look-alikes: d, p and q.'},
  {t:'quiz', q:'Which habit protects your focus best?', opts:['Keep notifications on so you miss nothing','Work in 25 to 50 minute blocks with notifications off','Switch tasks whenever you feel bored','Keep the TV on for background noise'], a:1, why:'Blocking distractions removes the need to resist them. Short, single-task blocks keep your spotlight steady.'},
  {t:'tip', h:'Build a focus block', list:['One task, one tab. Close everything else.','Put your phone in another room, not just face down.','Set a timer for 25 minutes and start.','Write stray thoughts on paper and get back to the task.']},
  {t:'sum', points:['Focus means aiming your spotlight and holding back distractions.','The Stroop effect shows how automatic habits fight your intentions.','Task switching costs time and accuracy, so batch similar work.']}
  ]},
/* ---------------- 6 ---------------- */
{ id:'l6', topic:'attention', min:10, title:'Speed: think faster',
  takeaway:'Processing speed grows with practice, sleep and calm. Build a steady pace with few errors, then push the tempo.',
  steps:[
  {t:'text', art:'speed', h:'What is processing speed?', body:`<p>Processing speed is how quickly you take in simple information and respond. It matters when you read, drive, follow a conversation or scan a page.</p><p>It improves with practice on a task and with good sleep, and it drops when you are tired or stressed.</p>`},
  {t:'ex', kind:'schulte', key:'schulte', time:'~2 min', h:'Schulte table', intro:'Tap the numbers from 1 to 25 in order, as fast as you can. Try it twice and see if you get faster.'},
  {t:'text', art:'grid', h:'Why the centre trick works', body:`<p>Your sharp central vision covers only a tiny area. Side vision is blurry, but quick at noticing where things are.</p><p>Schulte tables, named after the German psychiatrist Walter Schulte, train you to keep a <b>wide view</b> instead of hunting cell by cell. Fix your eyes on the centre and let the numbers come to you.</p>`},
  {t:'ex', kind:'samediff', key:'sd', sec:30, time:'30 s', h:'Same or different?', intro:'Two codes appear. Decide quickly whether they are exactly the same. You have 30 seconds.'},
  {t:'tip', kicker:'Speed vs accuracy', h:'Fast is smooth, smooth is fast', list:['Rushing raises errors, and errors cost more time than they save.','Find a pace where you make almost no mistakes.','Then push the tempo a little each session.','Train when you are rested. Speed drops sharply with fatigue.']},
  {t:'quiz', kicker:'Course review', q:'Your friend gives you a 10-digit code to remember. What is your first move?', opts:['Repeat all ten digits again and again','Split it into chunks and give the chunks meaning','Close your eyes and hope','Read it as fast as possible'], a:1, why:'Chunking from lesson 1: fewer, bigger units fit in your mental notepad.'},
  {t:'quiz', q:'"All pilots wear uniforms. Sam wears a uniform. So Sam is a pilot." Is this valid?', opts:['Yes','No, it does not follow','Only if Sam works at an airport'], a:1, why:'Lesson 4: "All A are B" does not mean "all B are A". Nurses and guards wear uniforms too.'},
  {t:'text', art:'finish', h:'Your 10-minute daily plan', body:`<ol><li><b>2 min memory:</b> memorise a list or number with a story or chunks, then recall it an hour later.</li><li><b>3 min logic:</b> one sequence or matrix puzzle, said out loud step by step.</li><li><b>3 min focus:</b> one 25-minute block on your most important task, phone away.</li><li><b>2 min speed:</b> one Schulte table. Note your time.</li></ol>`},
  {t:'sum', h:'What you learned in this course', points:['Chunking and meaning stretch your working memory.','Stories and memory palaces turn lists into images you can recall.','A routine cracks most sequences, and testing your guess beats confirming it.','Check one feature at a time and use only the facts given.','Focus is protecting your spotlight; speed grows with practice and rest.']}
  ]}
]
};
