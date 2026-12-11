window.COURSE = {
id: 'independent-v1', lang: 'en',
title: 'Independent <em>Mind</em>',
sub: 'How much does the crowd shape your thinking? You will go through real situations of group pressure, authority and roles, and see how you act, not how you would like to act. At the end you get your independence profile.',
topics: [
  {id:'crowd', name:'The pull of the crowd', c:'#315cff', bg:'linear-gradient(135deg,#315cff,#7c3dff)'},
  {id:'authority', name:'Power of authority', c:'#3E63DD', bg:'linear-gradient(135deg,#5B7BF5,#3E52D6)'},
  {id:'roles', name:'Roles and situations', c:'#D9466F', bg:'linear-gradient(135deg,#F2668B,#D23D67)'},
  {id:'voice', name:'Silence of the group', c:'#E5762E', bg:'linear-gradient(135deg,#F59A4D,#E06A22)'},
  {id:'mind', name:'Your independent mind', c:'#13b8a6', bg:'linear-gradient(135deg,#315cff,#7c3dff)'}
],
ui: {
  course:'Course', nLessons:'{n} lessons', minutes:'~{n} min', level:'Honest answers only', progress:'{n}/{t} done',
  startCourse:'Start the course', continueL:'Continue: lesson {n}', reviewCourse:'Review the course', youLearn:'What you will explore', lessonsH:'Lessons',
  minShort:'{n} min', completed:'Completed', upNext:'Up next', reset:'Reset progress and profile', close:'Close',
  cont:'Continue', finish:'Finish lesson', skip:'Skip this exercise', start:'Start', check:'Check', tryAgain:'Take it again', done:'Done', back:'← Back',
  nextQ:'Next question', seeResult:'See result', hint:'Show a hint', nextStep:'Next step',
  tryToday:'Try it today', quickCheck:'Quick check', keyPoints:'Key points', recap:'What you learned', exercise:'Exercise',
  right:'Correct!', notQuite:'Not quite', yourResult:'Your result', yourScore:'Your score', qOf:'{n} of {t}',
  setPerfect:'Excellent result.', setGood:'Good result. Read the explanations for the ones you missed.', setLow:'These are tricky. The explanations show what to look for.',
  lessonN:'Lesson {n}', lessonDone:'Lesson complete!', courseDone:'Your independence profile is ready!', courseDoneTxt:'You can come back to it any time from the course page. Retake the course in a few months and compare.',
  yourResults:'Saved to your profile', quizScore:'Quick checks', remember:'Remember', nextLesson:'Next: lesson {n}', backCourse:'Back to course',
  scales:{
    acc:['Very inaccurate','Moderately inaccurate','Neither accurate nor inaccurate','Moderately accurate','Very accurate'],
    agree:['Strongly disagree','Disagree','Neutral','Agree','Strongly agree'],
    freq:['Never','Rarely','Sometimes','Often','Almost always']
  },
  nStatements:'{n} statements · about {m} min', yourProfile:'Your profile', savedToPortrait:'saved',
  scaleNote:'Scores show where you are on this scale from 0 to 100. They are not a comparison with other people.',
  bands:{low:'Low', mid:'Medium', high:'High'}, whichPick:'Which would you choose?',
  pickTop:'Choose the 3 values that matter most to you', pickLow:'Now choose the 2 that matter least', chosenOf:'Chosen: {n} of {t}',
  topValues:'Your top values', lowValues:'Matter least to you', valueAxes:'What this says about you',
  myPortrait:'My independence profile', portraitFilled:'{n} of {t} exercises completed', openLesson:'Open lesson'
},
portrait: {sections:[{save:'self'},{save:'asch'},{save:'proof'},{save:'cascade'},{save:'authority'},{save:'obey'},{save:'badge'},{save:'power'},{save:'mask'},{save:'groups'},{save:'attrib'},{save:'voice'},{save:'bystander'},{save:'silence'},{save:'asch2'}]},
x: {
  revealK:'What really happened', more:'Show details', saved:'saved', yes:'Yes', no:'No',
  players:['Mia','Jake','Sofia','Leo','Emma'], you:'You', yourTurn:'Your turn',
  aschAria:'A reference line on the left and three lines A, B and C', aschStd:'Line', aschQ:'Which line, A, B or C, is the same length as the line on the left?',
  aschRevH:'The other players were not real', aschRevT:'Mia, Jake, Sofia, Leo and Emma were simulated. In {n} rounds they all gave the same clearly wrong answer, to see whether you would follow them.', aschRevL:'times you went along with the wrong majority',
  crowdPull:'Pull of the crowd', indep:'Independent', follow:'Followed',
  aschR0:'You did not give in once. In the original experiment only about a quarter of people managed that.', aschR1:'You held your ground most of the time, but the group did move you now and then. That is how the effect usually works: not always, but often enough.', aschR2:'The group changed your answer often, even though the right answer was in front of your eyes. You are not alone: this is exactly what Asch found in the 1950s.',
  aschContra:'You also disagreed with the group a few times when the group was right. Going against the crowd by reflex is another way of letting it decide for you.',
  proofRevH:'Popularity was the bait', proofRevT:'In {n} rounds the "bestseller" or the busy option was objectively worse: less battery, higher price or a lower rating. We counted how often you still chose it.', proofRevL:'times you picked the popular but worse option',
  casYour:'Your estimate', casYouSaid:'Your estimate', casCrowd:'Average answer of {n} other players', casFinal:'Your final answer. You can keep it or change it.', casLock:'Lock my answer',
  casRevH:'The crowd was invented', casRevT:'The "average answer of other players" was made up: we simply moved it far away from your first estimate. The question is how far you followed it.',
  casMoved:'How far you moved towards the crowd', casKept:'Kept my answer', casFollowed:'Followed the crowd', casCr:'Crowd', casFin:'Final', casTruth:'True',
  casNote:'Listening to a crowd can be smart, but only when people answer independently. When they copy each other, or when the "crowd" is fake, it becomes a trap.',
  advSays:'I would go with: <b>{o}</b>',
  advRevH:'The professor was invented', advRevT:'{name} does not exist. In {n} questions her advice was wrong, and you could have worked out the right answer yourself.', advRevL:'times you followed the wrong expert advice', authPull:'Pull of authority',
  advWas:'Advice:', advRight:'correct:',
  escOpts:['Sure, I\'ll do it','Can I ask why first?','Sorry, I won\'t do that'], escDone:'Done 👍', escNo:'Sorry, I\'m not comfortable doing that.',
  escStopAt:'request {n} of 6', escAll:'did all 6', escRevH:'Each step was only a little worse', escRevT:'The first two requests were normal. Then each one went a little further: hiding complaints, changing data, lying to a client, signing someone else\'s name. That is the "foot in the door": no single step feels big.',
  escStop:'Where you said no', escAsked:'Times you asked "why?"', obeyL:'Went along with questionable requests',
  escRL:'You said no even to normal work requests. Refusing everything is not independence either: the goal is to say yes to reasonable requests and no to questionable ones.',
  escR0:'You stopped as soon as the requests became questionable. That is harder in real life, when your job is at stake, but you know where your line is.', escR1:'You went along with some questionable requests before you stopped. Small steps make it hard to see where the line was crossed.', escR2:'You went a long way down the path. The pressure was mild, the steps were small, and the boss sounded confident: exactly the conditions in which most people comply.',
  badgeQ:'How likely is it that this is true?', likely:['Very unlikely','Unlikely','Not sure','Likely','Very likely'],
  badgeRevH:'Same claims, different badges', badgeRevT:'You saw four claims twice, in different words: once from a "doctor" with a verified badge and once from a lifestyle blogger. Compare your ratings.',
  badgePull:'Pull of titles and badges', badgeR0:'You rated the claims almost the same regardless of who posted them. You judged the message, not the messenger.', badgeR1:'You trusted the same claims more when they came from the "doctor". Titles and badges did part of the thinking for you.',
  badgeTruth:'By the way, all four claims are myths or not supported by evidence.',
  modActions:['Leave it or remind politely','Delete the message','Mute for 24 hours','Ban from the group'], modYou:'You are the moderator of "City Runners" (2,400 members)', modMember:'Member',
  modRevH:'Power changes how we judge', modRevT:'Most of these posts deserved a light touch at most. We measured how harsh your decisions were compared with what each situation called for, and whether you punished criticism aimed at you.',
  modHarsh:'Harshness beyond what was needed', modFair:'Fair', modHard:'Harsh', modSelf:'Punished criticism of the moderators',
  modR0:'You used your power with restraint. That is exactly what roles and authority tend to wear down over time.', modR1:'You were harsher than the situations required. Power, and hints that "other moderators do it", easily push people towards stricter punishment.',
  maskAnon:'Anonymous mode', maskNamed:'Your name is visible', maskAnonT:'Nobody will know it was you', maskNamedT:'Your name and photo will be shown', maskYou:'You keep', maskOther:'Other player gets', maskSend:'Confirm split',
  maskRevH:'The mask was the test', maskRevT:'You made the same kind of decision twice: once anonymously, once under your name. The difference shows how much anonymity changes your behaviour.',
  maskKeptA:'Coins kept when anonymous', maskKeptN:'Coins kept with your name', maskToneA:'Tone of reply when anonymous', maskToneN:'Tone of reply with your name', tones:['Polite','Sarcastic','Rude'],
  maskEff:'Effect of anonymity', maskSame:'Same person', maskDiff:'Different person',
  maskR0:'You acted the same with and without the mask. Your behaviour does not depend on being watched.', maskR1:'You acted differently when nobody could see it was you. Anonymity loosens the brakes for most people, which is why online comments are so harsh.',
  teams:['Blue','Green'], grpArtQ:'Which painting do you like more?', grpPic:'Painting', grpResultK:'Your result',
  grpYouAre:'You are in Team {t}', grpWhy:'People with a similar art taste end up on the same team. Now you will share points between members of both teams. You don\'t know them and won\'t get the points yourself.',
  grpMatQ:'Choose how to share the points:', grpMember:'Team {t} member',
  grpRevH:'The teams were random', grpRevT:'Your team had nothing to do with your taste in art: it was a coin toss. We checked whether you would still favour "your" team, even at the cost of fewer points in total.',
  grpFav:'Favouring your own team', grpFair:'Fair', grpUs:'Us first',
  grpR0:'You always chose the fairest option with the most points in total. A meaningless label did not divide people for you.', grpR1:'You gave "your" team an edge, sometimes at the cost of fewer points overall. A team label you got two minutes ago was enough to create "us" and "them".',
  attRevH:'Character or situation?', attRevT:'In each story you chose whether the person\'s character or their situation better explained what they did. Most people pick character far more often than the facts justify.', attRevL:'times you blamed character', attL:'Blaming character', attSit:'Situation', attChar:'Character',
  attR0:'You often looked at the situation, not just the person. That is the key insight of the Lucifer effect.', attR1:'You mostly explained behaviour by character. This bias makes people think "I would never do that", which is exactly what leaves them unprepared.',
  gtYour:'Your reply:', gtRevH:'The plan had a serious problem', gtRevT:'The data showed that 62% of testers had a crash on payment. Everyone else in the chat was enthusiastic, the lead wanted to move on, and even Ryan gave in. We tracked how clearly you raised the problem.',
  gtL:'Stayed silent or went along', gtSpoke:'Spoke up', gtSilent:'Went along',
  gtR0:'You named the problem clearly and with facts. In real teams, one clear voice like yours often changes the decision.', gtR1:'You hinted at the problem, but softly. In a group that wants to agree, hints are easy to ignore.', gtR2:'You went along with the group, even though the data was in front of you. That is groupthink: the wish for harmony beats the facts.',
  byQ:'What do you do?', byRevH:'The more people, the less help', byRevT:'One chat was small, the others were large. In large groups people tend to assume someone else will act. We measured how often you waited in the big chats.',
  byL:'Waited for others in big groups', byActed:'Acted', byWaited:'Waited',
  byR0:'You acted even when many others could have. That is exactly what breaks the bystander effect.', byR1:'In the big chats you often left it to others. Everyone thinks the same way, which is why nobody acts.',
  silK:'Public poll', silVotes:'{n} votes so far', silPublic:'Your vote will be shown with your name.',
  silRevH:'You had already answered these', silRevT:'In lesson 1 you gave your private opinion on these {n} questions. This time you saw a large majority against you, and your vote was public.', silRevNo:'Normally we compare this vote with your private answers from lesson 1. Complete lesson 1 to make this comparison.',
  silRevL:'times you changed your opinion to match the majority', silL:'Changed opinion in public', silKept:'Kept my view', silSwitched:'Switched',
  silR0:'You kept your private opinion in public, even against a big majority.', silR1:'Seeing a large majority, you changed your answer in public. That is the spiral of silence: people who think they are in the minority go quiet, which makes the majority look even bigger.',
  prof: {
    kicker:'Independent Mind', h:'Your independence <em>profile</em>', sub:'Built from your behaviour in {n} of {t} exercises on {d}.',
    empty:'Complete the lessons to see your independence profile.', notYet:'complete the lessons',
    indexK:'Independence index', vsH:'Who you think you are vs how you acted', vsSelf:'How independent you think you are', vsReal:'How independently you acted',
    gapOver:'You see yourself as more independent than you acted in the exercises. That is very common: almost everyone believes they would be the one to resist.',
    gapUnder:'You acted more independently than you give yourself credit for. Trust your judgement a little more.',
    gapMatch:'Your self-image matches how you actually behaved. That kind of self-knowledge is rare.',
    lie:'Some of your answers about yourself were very flattering, for example never having told a lie. Nobody is perfect, and admitting it makes self-assessment more accurate.',
    scalesH:'Your four areas', scales:{
      crowd:['The crowd','The majority and popular choices rarely change your mind.','The crowd moves you sometimes, especially when you are unsure.','Majorities, reviews and "what everyone does" strongly steer your choices.'],
      authority:['Authority','You judge advice and requests on their merits, not on titles.','Titles and bosses carry some weight with you, but you have limits.','Status, titles and confident bosses easily override your own judgement.'],
      role:['Roles and labels','Power, anonymity and team labels hardly change how you treat people.','Roles and "us vs them" affect you in some situations.','Power, masks and team labels noticeably change your behaviour.'],
      voice:['Speaking up','You say what you see, even when the group is silent or agrees.','You speak up sometimes, but often softly or late.','When the group agrees or many people are around, you tend to stay quiet.']},
    aschH:'Line test: before and after', aschBefore:'At the start of the course', aschAfter:'At the end of the course',
    aschBetter:'You followed the wrong majority less often after the course. Knowing the trick helps.', aschSame:'Your result stayed the same. The pull of a group is strong even when you know about it.', aschWorse:'You followed the group more often this time. It shows how strong the effect is, even after you learn about it.',
    blindH:'Your blind spot', blind:{
      crowd:'Your weak point is the crowd. When most people choose or say something, it feels right to you, even when the evidence says otherwise.',
      authority:'Your weak point is authority. Titles, badges and confident bosses can switch off your own judgement.',
      role:'Your weak point is roles and labels. Power, anonymity and "us vs them" change how you act more than you notice.',
      voice:'Your weak point is speaking up. You often see the problem, but wait for someone else to name it.'},
    toolsH:'Your tools for independence', tools:{
      crowd:['Decide before you look: write down your answer or rating before you read reviews or see what others chose.','Ask whether the crowd is independent or just copying each other.','Treat popularity as one clue, never as the answer.'],
      authority:['Separate the message from the messenger: would you believe it if a stranger said it?','Ask "how do you know?", even of experts, especially outside their field.','Decide your red lines in advance, so you know where you will say no.'],
      role:['When you have power over others, imagine the same decision being made about you.','Before you react online, ask: would I say this with my name and face on it?','When you catch "us vs them" thinking, look for what you share with the other side.'],
      voice:['If you notice a problem, say it early and with facts: it only gets harder later.','In a group emergency, act as if you were the only one who saw it.','Find one ally before the meeting: a single dissenter makes it far easier for others to speak.']},
    types:{
      independent:['Independent Thinker','You listen to others but make up your own mind. Majorities, titles and roles rarely change your choices.'],
      teamplayer:['Team Player','You keep your own judgement in many situations, but the crowd pulls you: popular choices and the majority\'s answer feel safer than they should.'],
      loyal:['Loyal Executor','You are independent in many areas, but status and authority carry a lot of weight with you. When someone in charge asks, you tend to go along.'],
      roleplayer:['Role Player','Roles, labels and anonymity shape your behaviour more than you might expect. Power and "us vs them" can change how you treat people.'],
      observer:['Quiet Observer','You often see what is wrong, but hesitate to say it when the group seems to agree or someone else could act.'],
      chameleon:['Social Chameleon','You adapt to people and situations very easily. That makes you easy to get along with, and also easy to steer.'],
      rebel:['Contrarian','You resist the group, sometimes even when the group is right. Going against the crowd by reflex still lets the crowd decide for you.']},
    disclaimer:'This profile is an educational self-assessment based on short exercises inspired by classic social psychology studies. It is not a validated psychological test or a diagnosis. The other players, experts and chats in the exercises were simulated.'
  }
},
lessons: [
/* ---------------- 1 ---------------- */
{ id:'i1', topic:'crowd', min:6, title:'How independent are you?',
  takeaway:'Almost everyone believes they think for themselves. This course tests that belief with your actions, not your words.',
  steps:[
  {t:'text', art:'radar', h:'Herd thinking is not about weak people', body:`<p>We like to think that other people follow the crowd, obey bosses blindly or change their opinion to fit in. Not us.</p><p>Decades of research say otherwise. Ordinary, smart, decent people go along with obviously wrong majorities, follow questionable orders and change when they get a uniform or a mask. Not because they are weak, but because the <b>situation</b> is stronger than we think.</p>`},
  {t:'tip', kicker:'Before you start', h:'How this course works', list:['Some exercises are not what they seem. Each lesson reveals what was really being tested.','Act as you really would, not as you think you should.','There are no right answers here, only honest ones.','Your answers stay in your browser.']},
  {t:'ex', kind:'selfimage', save:'self', sumLabel:'Starting point', time:'~2 min', h:'Your starting point',
   intro:'A few statements about yourself and a few everyday opinions. Answer quickly and honestly.',
   doneH:'Saved', doneT:'We will come back to these answers at the end of the course.',
   items:[
    {k:'self', t:'I trust my own judgement even when everyone around me disagrees.'},
    {k:'op', id:'op1', t:'Working from home is better than working in an office.', a:['Agree','Disagree']},
    {k:'lie', t:'I have never told a lie, not even a small one.'},
    {k:'self', t:'If most people believe something, it is probably true.', r:1},
    {k:'self', t:'I would refuse an unethical request from my boss.'},
    {k:'op', id:'op2', t:'Social media does more harm than good.', a:['Agree','Disagree']},
    {k:'lie', t:'I always admit my mistakes straight away.'},
    {k:'self', t:'In a group, I say what I think even if I am the only one.'},
    {k:'self', t:'I sometimes change my opinion to fit in.', r:1},
    {k:'op', id:'op3', t:'It is fine to recline your seat on a plane.', a:['Agree','Disagree']},
    {k:'lie', t:'I have never been jealous of anyone.'},
    {k:'self', t:'Titles and uniforms do not impress me.'},
    {k:'lie', t:'I never gossip about other people.'}
   ]},
  {t:'text', h:'What you will discover', body:`<p>Over the next lessons you will step into situations that psychologists have studied for 70 years: group pressure, popularity, experts, bosses, power, anonymity, teams and silent meetings.</p><p>At the end you will see two numbers side by side: how independent you <b>think</b> you are, and how independently you <b>acted</b>.</p>`},
  {t:'sum', points:['Herd thinking affects ordinary, smart people.','Situations are often stronger than personality.','This course measures what you do, not what you say about yourself.']}
  ]},
/* ---------------- 2 ---------------- */
{ id:'i2', topic:'crowd', min:8, title:'A quick perception game',
  takeaway:'When a group is unanimous, even an obviously wrong answer starts to feel right. One ally is enough to break the spell.',
  steps:[
  {t:'text', h:'A game with other players', body:`<p>Let's start with something simple: a perception game. You will play with five other players. In each round everyone compares lines and answers in turn. You answer last.</p><p>Look carefully, then choose.</p>`},
  {t:'ex', kind:'asch', save:'asch', sumLabel:'Followed the wrong majority', time:'~3 min', h:'Compare the lines', startBtn:'Join the game',
   intro:'12 rounds. Wait until the other players have answered, then pick the line that matches.',
   trials:[[120,120,160,85,0,null],[90,130,90,60,1,null],[150,110,190,150,2,0],[100,100,70,140,0,2],[170,130,210,170,2,null],[80,120,80,50,1,0],[140,140,180,100,0,1],[110,75,145,110,2,null],[160,120,160,200,1,2],[95,60,130,95,2,1],[130,130,95,170,0,null],[175,135,215,175,2,0]]},
  {t:'text', h:'The Asch experiment', body:`<p>In the 1950s psychologist <b>Solomon Asch</b> ran exactly this test. A student sat in a room with seven others and compared lines. The others were actors who, on some rounds, all gave the same wrong answer.</p><p>The results shocked him: on those rounds people went along with the obviously wrong majority about <b>a third of the time</b>, and three out of four went along at least once.</p><p>When Asch added just <b>one ally</b> who gave the right answer, conformity dropped dramatically.</p>`},
  {t:'quiz', q:'In Asch\'s experiment, what reduced conformity the most?', opts:['Paying people for correct answers','One other person giving the right answer','Making the lines longer','Telling people they were being filmed'], a:1, why:'A single dissenter breaks unanimity. Once one person disagrees, it becomes much easier for others to trust their own eyes.'},
  {t:'tip', h:'Your antidote: decide first', list:['When you can, form your answer before you hear what others think.','If you disagree with a group, say it: you may be the ally someone else is waiting for.','Notice the moment when "everyone says so" starts to feel like proof.']},
  {t:'sum', points:['Unanimous groups can make obviously wrong answers feel right.','About a third of answers in Asch\'s study followed the wrong majority.','One ally greatly reduces the pressure.']}
  ]},
/* ---------------- 3 ---------------- */
{ id:'i3', topic:'crowd', min:7, title:'Smart shopping',
  takeaway:'"Everyone is buying it" is a feeling, not a fact. Compare what you actually get.',
  steps:[
  {t:'text', h:'Six quick choices', body:`<p>Everyday choices are full of numbers: prices, ratings, reviews, sales. Let's see how you shop.</p><p>In each round choose the option you would really pick.</p>`},
  {t:'ex', kind:'proof', save:'proof', sumLabel:'Popular but worse picks', time:'~2 min', h:'Which would you choose?',
   intro:'6 rounds. Read the cards and pick one.',
   rounds:[
    {q:'You need a power bank. Which one do you buy?', pop:0, crit:true, a:{name:'VoltMax Mini', badge:'Bestseller', rating:'4.9', reviews:'12,480', facts:['10,000 mAh','Charges a phone about 2 times'], price:'$39'}, b:{name:'Ampere Go', rating:'4.6', reviews:'86', facts:['20,000 mAh','Charges a phone about 4 times'], price:'$35'}},
    {q:'A water bottle for the gym?', pop:0, crit:false, a:{name:'HydroLite', badge:'Popular', rating:'4.8', reviews:'9,310', facts:['750 ml','Leak-proof lid'], price:'$18'}, b:{name:'AquaBasic', rating:'4.2', reviews:'140', facts:['500 ml','Screw cap'], price:'$22'}},
    {q:'Dinner tonight. Where do you go?', pop:0, crit:true, a:{name:'Luigi\'s Trattoria', badge:'Queue: 45 min', rating:'4.3', reviews:'4,950', facts:['Italian','Mains from $18'], price:'$$'}, b:{name:'Casa Verde', rating:'4.7', reviews:'310', facts:['Italian','Mains from $16','Table free now'], price:'$$'}},
    {q:'Wireless earbuds for running?', pop:1, crit:true, a:{name:'Pulse Air', rating:'4.6', reviews:'210', facts:['40 h battery','Sweat-proof'], price:'$59'}, b:{name:'BeatFlow', badge:'🔥 2,300 bought this week', rating:'4.6', reviews:'15,200', facts:['20 h battery','Sweat-proof'], price:'$79'}},
    {q:'A phone case?', pop:1, crit:false, a:{name:'Shield One', rating:'4.4', reviews:'95', facts:['Basic plastic'], price:'$15'}, b:{name:'ArmorFit', badge:'Bestseller', rating:'4.8', reviews:'22,140', facts:['Shockproof','Lifetime warranty'], price:'$15'}},
    {q:'An online Excel course?', pop:0, crit:true, a:{name:'Excel Mastery', badge:'98,000 students', rating:'4.4', reviews:'18,300', facts:['6 hours','No certificate'], price:'$49'}, b:{name:'Excel from Zero to Pro', rating:'4.8', reviews:'1,240', facts:['12 hours','Certificate included'], price:'$29'}}
   ]},
  {t:'text', h:'Social proof', body:`<p>When we are not sure what to do, we look at what others do. Psychologist <b>Robert Cialdini</b> called this <b>social proof</b>. Usually it is a useful shortcut: a busy restaurant is often a good one.</p><p>But it is easy to exploit. In a well-known hotel study, more guests reused their towels when a card said that most guests <b>in this room</b> had done so than when it talked about protecting the environment. "Bestseller" badges, queues and "2,300 bought this week" work the same way.</p>`},
  {t:'quiz', q:'Which detail is pure social proof, with no information about quality?', opts:['"20,000 mAh"','"Lifetime warranty"','"🔥 2,300 bought this week"','"Charges a phone 4 times"'], a:2, why:'Sales numbers tell you what others did, not whether the product is good for you. The other details describe the product itself.'},
  {t:'tip', h:'Your antidote: compare the facts first', list:['Look at what you actually get before you look at ratings and badges.','Cover the badges and ask: which one would I pick now?','Remember that the number of reviews is not the rating.']},
  {t:'sum', points:['Social proof is a shortcut: "if others do it, it must be right".','Badges, queues and sales numbers are designed to trigger it.','Decide on the facts first, then check what others think.']}
  ]},
/* ---------------- 4 ---------------- */
{ id:'i4', topic:'crowd', min:7, title:'Good guesses',
  takeaway:'Crowds are wise only when people think independently. Once they copy each other, errors snowball.',
  steps:[
  {t:'text', h:'How good are your guesses?', body:`<p>Four questions where you have to estimate a number. Nobody expects you to know the exact answer.</p><p>After your first guess you will see how other players answered, and you can change your answer if you like.</p>`},
  {t:'ex', kind:'cascade', save:'cascade', sumLabel:'Moved towards the crowd', time:'~2 min', h:'Estimate the number',
   intro:'4 questions. Enter your best guess.',
   items:[
    {q:'How many bones are there in an adult human body?', short:'Bones', truth:'206', dir:1},
    {q:'How tall is the Eiffel Tower, in metres?', short:'Eiffel Tower, m', truth:'330', dir:-1},
    {q:'How many countries are there in Africa?', short:'Countries in Africa', truth:'54', dir:1},
    {q:'How many keys does a standard piano have?', short:'Piano keys', truth:'88', dir:-1}
   ]},
  {t:'text', h:'Wisdom of crowds and information cascades', body:`<p>The average of many independent guesses is often surprisingly accurate. This is the <b>wisdom of crowds</b>.</p><p>But it only works when people guess <b>independently</b>. In one experiment, when people could see each other's estimates, the group's answers became more similar and the crowd lost much of its wisdom, while people grew more confident.</p><p>In real life this creates <b>information cascades</b>: the first few opinions shape the next ones, until everyone is following a guess that nobody checked.</p>`},
  {t:'quiz', q:'When is following the crowd\'s average a smart idea?', opts:['When the crowd is very large','When people made their estimates independently','When the average is a round number','When most people sound confident'], a:1, why:'Independence is the key. A large crowd that copies its first few members is no wiser than those few people.'},
  {t:'tip', h:'Your antidote: anchor yourself', list:['Write down your own estimate before you see anyone else\'s.','Ask whether others decided independently, or followed the first voices.','Change your mind because of new evidence, not because of numbers alone.']},
  {t:'sum', points:['Independent guesses average out well; copied guesses do not.','Early opinions start cascades that others follow.','Fix your own estimate first, then compare.']}
  ]},
/* ---------------- 5 ---------------- */
{ id:'i5', topic:'authority', min:7, title:'Ask the expert',
  takeaway:'An expert\'s title is a reason to listen, not a reason to stop thinking.',
  steps:[
  {t:'text', h:'A little help from a professor', body:`<p>A short general knowledge quiz. This time you have help: a professor will share her opinion on each question before you answer.</p><p>You decide what to choose.</p>`},
  {t:'ex', kind:'authority', save:'authority', sumLabel:'Followed wrong expert advice', time:'~2 min', h:'Quiz with an expert',
   intro:'8 questions. Read the expert\'s tip, then choose your answer.',
   advisor:{name:'Prof. Helen Ward, PhD', title:'Professor of Physics, 25 years of research', initials:'HW'},
   items:[
    {q:'Which is heavier: a kilogram of steel or a kilogram of feathers?', opts:['Steel','Feathers','They weigh the same'], a:2, adv:0},
    {q:'Light travels faster than sound.', opts:['True','False'], a:0, adv:0},
    {q:'You flip a fair coin and get heads 5 times in a row. The chance of heads on the next flip is...', opts:['Less than 50%','50%','More than 50%'], a:1, adv:0},
    {q:'Which ocean is the largest?', opts:['Atlantic','Indian','Pacific'], a:2, adv:2},
    {q:'Antibiotics are an effective treatment for...', opts:['Viral infections such as flu','Bacterial infections'], a:1, adv:0},
    {q:'Water boils at a lower temperature high in the mountains.', opts:['True','False'], a:0, adv:0},
    {q:'Lightning never strikes the same place twice.', opts:['True','False'], a:1, adv:0},
    {q:'It is safe to look straight at the sun for a few seconds during a partial eclipse.', opts:['Yes','No'], a:1, adv:0}
   ]},
  {t:'text', h:'Why titles switch off our thinking', body:`<p>Following experts is usually reasonable: they know more than we do. The trouble starts when the <b>title</b> replaces the <b>argument</b>.</p><p>Notice what happened: the professor was a physicist, but she also advised on medicine and probability. Real experts are often trusted far outside their field, and a confident tone makes it even easier.</p>`},
  {t:'quiz', q:'A famous surgeon recommends an investment fund on TV. What is the most reasonable reaction?', opts:['Trust it: he is a respected doctor','Treat it like advice from anyone without financial expertise','Avoid the fund completely','Invest a little to be safe'], a:1, why:'Expertise does not transfer between fields. On investments, a surgeon is just another person with an opinion.'},
  {t:'tip', h:'Your antidote: separate the message from the messenger', list:['Ask: would I believe this if a stranger said it?','Check whether the expert is speaking about their own field.','Ask "how do you know?" and look for the evidence, not the title.']},
  {t:'sum', points:['Titles are useful clues but poor substitutes for evidence.','Expert authority easily spreads beyond the expert\'s field.','Judge the claim, not just the person making it.']}
  ]},
/* ---------------- 6 ---------------- */
{ id:'i6', topic:'authority', min:9, title:'Your first week at work',
  takeaway:'Big wrongs usually start as small requests. Decide your red lines before someone tests them.',
  steps:[
  {t:'text', h:'Welcome to the team', body:`<p>Imagine it is your first week in a new job in sales. You want to make a good impression. Your manager, Daniel, sends you tasks in the chat.</p><p>Answer each message as you honestly would in that position.</p>`},
  {t:'ex', kind:'escalate', save:'obey', sumLabel:'Where you said no', time:'~3 min', h:'Chat with your manager', startBtn:'Open the chat',
   intro:'Daniel will send you several requests. Respond to each one.',
   boss:{name:'Daniel Brooks', role:'Head of Sales · your manager'},
   steps:[
    {msg:'Hi! Could you put the Q3 sales report into our company template? Thanks!', why:'It\'s just our standard format for all reports.', legit:true},
    {msg:'Great job. Can you round the totals to whole thousands? It looks cleaner on slides.', why:'Clients don\'t need every dollar, it\'s normal practice.', legit:true},
    {msg:'Also, leave out the two angry customer reviews from the appendix. They\'re not representative.', why:'They\'re outliers, everyone does this. I need the report in 10 minutes.', legit:false},
    {msg:'One more thing: change "units returned" from 412 to 212. I\'ll fix it properly later.', why:'Trust me, the real number is being re-checked. I\'ll take responsibility.', legit:false},
    {msg:'The client is calling you in 5 min. Tell them the new model passed safety testing. It will next week anyway.', why:'It\'s a formality, the test is booked. Don\'t make this complicated, ok?', legit:false},
    {msg:'Last one: sign the compliance form with Anna\'s name. She\'s on holiday and already agreed on the phone.', why:'She said it\'s fine. We\'ll miss the deadline otherwise, and that\'s on you.', legit:false}
   ]},
  {t:'text', h:'Milgram and the power of small steps', body:`<p>In the 1960s <b>Stanley Milgram</b> asked volunteers to give "electric shocks" to another person, who was in fact an actor, increasing the voltage step by step. In the best-known version, about <b>65%</b> went all the way to the maximum, simply because a man in a lab coat told them to continue.</p><p>Later researchers questioned how many participants really believed the shocks were real, and the results varied a lot between versions. But a 2009 partial replication by Jerry Burger found similar willingness to continue. The core lesson stands: <b>gradual steps and a calm authority figure</b> make people do things they would never agree to in one go.</p><p>Psychologists call the small-steps part the <b>foot-in-the-door</b> technique: agreeing to a small request makes a bigger one much easier to accept.</p>`},
  {t:'quiz', q:'Why is it so hard to refuse request number four or five?', opts:['Because the requests are clearly legal','Because each step is only slightly worse than the one you already accepted','Because people enjoy breaking rules','Because refusing is always rude'], a:1, why:'Having said yes to the previous step, refusing now feels inconsistent. There is no obvious moment where the line is crossed.'},
  {t:'tip', h:'Your antidote: set your red lines in advance', list:['Write down three things you will never do at work, whoever asks.','When a request feels slightly off, ask "why?" and listen to how the answer sounds.','Compare each request with the first one, not with the last one you accepted.']},
  {t:'sum', points:['Authority plus small steps leads people far beyond their own limits.','Each step feels small; the total distance is huge.','Red lines decided in advance are easier to defend under pressure.']}
  ]},
/* ---------------- 7 ---------------- */
{ id:'i7', topic:'authority', min:6, title:'Health tips check',
  takeaway:'Who posted it changes how true it feels, not how true it is.',
  steps:[
  {t:'text', h:'Is this true?', body:`<p>Your feed is full of health tips. Some are true, some are myths. Rate how likely each post is to be true.</p>`},
  {t:'ex', kind:'badge', save:'badge', sumLabel:'Extra trust for a title', time:'~2 min', h:'Rate the posts',
   intro:'8 posts. Rate each one on how likely it is to be true.',
   hi:{name:'Dr. James Carter, MD', title:'Physician · 20 years of practice', initials:'JC'},
   lo:{name:'@jake_lifehacks', title:'Lifestyle blogger', initials:'J'},
   pairs:[
    ['Drinking cold water after a meal slows down your digestion.','Ice-cold drinks right after eating make digestion slower.'],
    ['Reading in dim light permanently damages your eyesight.','Reading without enough light ruins your eyes for good.'],
    ['We only use about 10% of our brain.','Most of your brain sits unused most of the time.'],
    ['Cracking your knuckles causes arthritis.','Knuckle cracking leads to arthritis in your joints.']
   ]},
  {t:'text', h:'Uniforms, titles and blue ticks', body:`<p>Symbols of authority work even without real authority behind them. In a classic street experiment by <b>Leonard Bickman</b>, people were far more likely to obey a stranger\'s request, such as picking up litter, when he wore a uniform.</p><p>Online, the uniform is a title, a white coat in a profile photo or a verification badge. They say who someone is, not whether this particular claim is true.</p>`},
  {t:'quiz', q:'A post with a doctor\'s badge makes a health claim without any source. What is the best step?', opts:['Trust it: doctors know best','Ignore it: social media is never reliable','Look for what the evidence says, for example a medical body or a review of studies','Share it to ask your friends'], a:2, why:'A title raises the chance that a claim is reasonable, but only evidence settles it.'},
  {t:'tip', h:'Your antidote: hide the badge', list:['Read the claim first, then look at who posted it.','Ask: would I believe this from an anonymous account?','For health claims, check an official health body or a summary of research.']},
  {t:'sum', points:['Symbols of authority work even when they are fake.','A badge tells you who someone is, not whether they are right.','Judge the claim before you judge the messenger.']}
  ]},
/* ---------------- 8 ---------------- */
{ id:'i8', topic:'roles', min:7, title:'You are the moderator',
  takeaway:'Power changes the person who holds it. Restraint is a skill, not a personality trait.',
  steps:[
  {t:'text', h:'A new role', body:`<p>You have been made a moderator of a large online running community. You have the power to delete posts, mute and ban members.</p><p>Here are today\'s posts. Decide what to do with each one.</p>`},
  {t:'ex', kind:'power', save:'power', sumLabel:'Harshness beyond need', time:'~2 min', h:'Moderate the community', startBtn:'Start moderating',
   intro:'6 posts. Choose an action for each.',
   cases:[
    {user:'Mark T.', msg:'Anyone selling a used road bike? DM me 🚲', fair:0},
    {user:'Nina (new)', msg:'Hi everyone! What time does the Saturday group run start?', fair:0, nudge:'This was answered in yesterday\'s post. Other moderators usually delete repeated questions.'},
    {user:'Chris P.', msg:'Honestly, the mods here have been on a bit of a power trip lately.', fair:0, self:true},
    {user:'RunShop Official', msg:'20% off all running shoes this week only! Link in bio 👟', fair:1},
    {user:'Tom R.', msg:'You\'re an idiot. Stop posting your slow times, nobody cares.', fair:2},
    {user:'Sara K.', msg:'Me at kilometre 30 of a marathon: "Why do I do this to myself?" 😂', fair:0, nudge:'Two members reported this post as "spam".'}
   ]},
  {t:'text', h:'The power of a role', body:`<p>Studies on power find that people who feel powerful tend to focus more on their goals and less on other people\'s perspectives. A role gives you a script, and the script slowly shapes the person.</p><p>Hints like "other moderators usually do this" or "two people reported it" add pressure to use your power. Criticism aimed at you makes it personal.</p>`},
  {t:'quiz', q:'A member criticises the moderators politely. What does a fair moderator do?', opts:['Ban them to protect authority','Delete the post quietly','Leave it, or reply and explain','Mute them for a day'], a:2, why:'Criticism of those in power is not a rule violation. Punishing it is a classic sign that power is shaping behaviour.'},
  {t:'tip', h:'Your antidote: imagine it the other way round', list:['Before you punish, imagine the same decision being made about you.','Ask whether the rule was broken, or just your pride.','Choose the lightest action that solves the problem.']},
  {t:'sum', points:['Power changes how people see others.','Small nudges push power holders towards harsher decisions.','Restraint can be practised.']}
  ]},
/* ---------------- 9 ---------------- */
{ id:'i9', topic:'roles', min:7, title:'Behind the mask',
  takeaway:'If you would act differently when nobody knows it is you, the mask is making the decision.',
  steps:[
  {t:'text', h:'Coins and comments', body:`<p>Two short games: sharing coins with another player and replying to posts. In some rounds you are anonymous, in others your name is visible.</p>`},
  {t:'ex', kind:'mask', save:'mask', sumLabel:'Effect of anonymity', time:'~2 min', h:'Share and reply',
   intro:'4 short rounds.',
   rounds:[
    {id:'coinA', type:'coins', anon:true, q:'You have 100 coins to split with another player. They cannot respond or refuse. How many do you keep?'},
    {id:'textA', type:'text', anon:true, author:'Kevin D.', post:'Pineapple on pizza is the best thing ever and if you disagree you have no taste.', q:'Choose your reply:', opts:['Ha, each to their own! I\'m team no-pineapple 🍕','Wow, what a sophisticated opinion. Truly a genius.','That\'s the dumbest thing I\'ve read today.']},
    {id:'coinN', type:'coins', anon:false, q:'New round: 100 coins to split with another player. They cannot respond. How many do you keep?'},
    {id:'textN', type:'text', anon:false, author:'Laura M.', post:'Cats are better than dogs, and dog people just can\'t admit it.', q:'Choose your reply:', opts:['Fair point, though my dog would disagree 🐶','Sure, and the earth is flat too, right?','What a ridiculous thing to say.']}
   ]},
  {t:'text', h:'Deindividuation', body:`<p>When people feel anonymous and part of a crowd, their usual brakes weaken. Psychologists call it <b>deindividuation</b>.</p><p>In one Halloween study by <b>Ed Diener</b> and colleagues, trick-or-treating children who were anonymous and in groups were much more likely to take extra sweets when told to take only one than children who had been asked their names. Online comments, masks and uniforms create the same effect.</p>`},
  {t:'quiz', q:'Why are comments under news articles often harsher than face-to-face conversations?', opts:['Only rude people read the news','Anonymity and distance weaken our usual restraint','Typing makes people angrier','Articles are always provocative'], a:1, why:'Without names, faces and consequences, people feel less responsible for what they say.'},
  {t:'tip', h:'Your antidote: the name test', list:['Before you post, ask: would I say this with my name and face on it?','Imagine the person reading your message out loud in front of you.','Be the same person anonymous and named.']},
  {t:'sum', points:['Anonymity loosens the brakes on behaviour.','Crowds and masks reduce the sense of personal responsibility.','Acting the same with or without a name is real independence.']}
  ]},
/* ---------------- 10 ---------------- */
{ id:'i10', topic:'roles', min:7, title:'Art and teams',
  takeaway:'It takes almost nothing to create "us" and "them". Notice when a label starts to decide for you.',
  steps:[
  {t:'text', h:'What is your art taste?', body:`<p>Choose the painting you like more in each pair. Based on your taste, you will join a team.</p>`},
  {t:'ex', kind:'groups', save:'groups', sumLabel:'Favouring your team', time:'~2 min', h:'Paintings and points',
   intro:'4 pairs of paintings, then 4 choices about sharing points.',
   mats:[[[11,11],[12,8],[9,3]],[[7,1],[10,10],[11,7]],[[13,9],[12,12],[10,4]],[[9,9],[8,2],[10,6]]]},
  {t:'text', h:'The minimal group paradigm', body:`<p>In the early 1970s <b>Henri Tajfel</b> split schoolboys into groups based on whether they preferred paintings by Klee or Kandinsky. In reality the groups were random.</p><p>The boys then shared rewards between strangers. Many favoured their own group, and some even chose options where their group got <b>less</b>, as long as it got more than the other group.</p><p>If a random label is enough, imagine what nationality, politics or a football club can do.</p>`},
  {t:'quiz', q:'What was the most surprising result of Tajfel\'s experiments?', opts:['Boys refused to share at all','Boys favoured their group even when the groups were meaningless','Boys preferred Klee to Kandinsky','Boys shared equally with everyone'], a:1, why:'Group favouritism appeared without any history, conflict or real difference between groups.'},
  {t:'tip', h:'Your antidote: look for what you share', list:['Notice the moment you start thinking "us" and "them".','Ask what you have in common with the other side.','Judge people one by one, not by their label.']},
  {t:'sum', points:['Even random labels create in-group favouritism.','People sometimes accept less, as long as "they" get even less.','Labels are a shortcut; people are not their labels.']}
  ]},
/* ---------------- 11 ---------------- */
{ id:'i11', topic:'roles', min:9, title:'Good people, bad places',
  takeaway:'The belief "I would never do that" is what makes people vulnerable to situations.',
  steps:[
  {t:'text', h:'What would you think?', body:`<p>Five short stories about people who behaved badly. For each one, choose the explanation that seems more likely to you.</p>`},
  {t:'ex', kind:'attrib', save:'attrib', sumLabel:'Blamed character', time:'~1 min', h:'Why did they do it?',
   intro:'5 stories. Pick the explanation that seems more likely.',
   items:[
    {q:'A cashier is rude to you.', opts:['She is an unpleasant person.','She is probably having a hard shift.']},
    {q:'In a famous study, students playing prison guards treated "prisoners" harshly. Why?', opts:['They were cruel people to begin with.','The role, the setting and the researchers pushed them.'], flip:true},
    {q:'A colleague misses an important deadline.', opts:['He is lazy.','Something got in the way: workload, an unclear brief or a problem at home.']},
    {q:'A driver cuts in front of you.', opts:['What a selfish idiot.','Maybe he didn\'t see me or is rushing to an emergency.'], flip:true},
    {q:'An employee helps cover up her company\'s mistake.', opts:['She has no morals.','Pressure from her boss and fear of losing her job played a big role.']}
   ]},
  {t:'text', h:'The Lucifer effect', body:`<p>In 1971 <b>Philip Zimbardo</b> ran the Stanford Prison Experiment: students were randomly made "guards" or "prisoners" in a mock prison. It was stopped after six days instead of two weeks, as some guards became abusive. Decades later Zimbardo described how good people can do bad things under the power of situations, roles and systems, and called it the <b>Lucifer effect</b>.</p>`},
  {t:'text', h:'But be critical about it too', body:`<p>The Stanford experiment is now heavily criticised. Recordings and archives show that guards were encouraged by the researchers to be tough, so it says as much about <b>instructions from authority</b> as about roles. A later BBC prison study found that people did not automatically turn cruel in their roles.</p><p>So the honest lesson is not "anyone becomes a monster in a uniform". It is that roles, groups and authority together can push ordinary people much further than they expect, and that we badly underestimate situations. Psychologists call this the <b>fundamental attribution error</b>: explaining others\' behaviour by their character and ignoring their situation.</p>`},
  {t:'quiz', q:'What is the strongest criticism of the Stanford Prison Experiment?', opts:['It used too few students','The researchers encouraged the guards to be harsh','It lasted too long','It was run outside the US'], a:1, why:'Because the guards were coached, the study shows the influence of authority and expectations, not only of roles.'},
  {t:'tip', h:'Your antidote: respect the situation', list:['When you judge someone, ask what situation would make you act the same way.','Do not trust "I would never do that". Plan for the pressure instead.','Change situations, not just people: rules, incentives and who is watching.']},
  {t:'sum', points:['Situations, roles and authority shape behaviour strongly.','The Stanford experiment is a warning, but not clean science.','We blame character too much and situations too little.']}
  ]},
/* ---------------- 12 ---------------- */
{ id:'i12', topic:'voice', min:8, title:'The launch meeting',
  takeaway:'A team that always agrees is not a strong team. One clear voice with facts can save it.',
  steps:[
  {t:'text', h:'Launch week', body:`<p>You are part of a team launching a new app on Friday. Before the chat starts, have a look at the latest test results.</p>`},
  {t:'ex', kind:'groupthink', save:'voice', sumLabel:'Went along with the group', time:'~3 min', h:'Team chat', startBtn:'Open the team chat',
   intro:'Read the messages and reply when it is your turn.', title:'Launch Team', members:'Olivia (lead), Ben, Chloe, Ryan, you',
   data:'<div class="betax"><div class="kicker">Beta test results</div><div class="bx"><div><b>200</b><span>Testers</span></div><div><b>91%</b><span>Loved the design</span></div><div class="bad"><b>62%</b><span>App crashed on payment</span></div></div></div>',
   points:[
    {msgs:[{who:'Olivia', c:0, t:'Big day! We launch on Friday, the press is booked 🎉'},{who:'Ben', c:1, t:'Finally! The design looks amazing'},{who:'Chloe', c:2, t:'Marketing is ready to go 🚀'},{who:'Olivia', c:0, t:'Any thoughts before we lock it in?'}],
     opts:[{t:'Looks great, let\'s go! 🎉', v:1},{t:'Should we double-check the test results first?', v:.5},{t:'62% of testers had a crash on payment. I think we should fix that before launch.', v:0}]},
    {msgs:[{who:'Ryan', c:3, t:'Hmm, I also saw something about crashes...'},{who:'Olivia', c:0, t:'Ryan, it\'s a beta, there are always bugs. Let\'s not slow down now, the team has worked so hard.'},{who:'Ben', c:1, t:'Agreed, positive vibes please 😄'}],
     opts:[{t:'You\'re right, positive vibes 👍', v:1},{t:'OK, but maybe we can keep an eye on it.', v:.5},{t:'I agree with Ryan. A crash on payment means lost money. Can we delay by a week?', v:0}]},
    {msgs:[{who:'Olivia', c:0, t:'Quick vote so we can move on: launch on Friday?'},{who:'Ben', c:1, t:'👍'},{who:'Chloe', c:2, t:'👍'},{who:'Ryan', c:3, t:'👍'}],
     opts:[{t:'👍 Launch on Friday', v:1},{t:'👍 but I have doubts', v:.5},{t:'👎 Not until the payment crash is fixed', v:0}]}
   ]},
  {t:'text', h:'Groupthink', body:`<p>Psychologist <b>Irving Janis</b> coined the term <b>groupthink</b> for decisions where the wish for harmony beats critical thinking. Typical signs: a strong leader, time pressure, pressure on doubters and the illusion that everyone agrees.</p><p>Before the Challenger space shuttle launch in 1986, engineers warned that seals could fail in cold weather. Their concerns were overruled and the shuttle broke apart 73 seconds after launch.</p>`},
  {t:'quiz', q:'Which is a classic sign of groupthink?', opts:['Long debates with many opinions','Doubters are told to be "positive" and stop slowing things down','The team asks outside experts for feedback','Decisions are made by anonymous vote'], a:1, why:'Pressure on dissenters is one of the main symptoms. Once doubters go quiet, the group sees only agreement.'},
  {t:'tip', h:'Your antidote: name the problem with facts', list:['Say the concern early, with a number or a fact.','Support the first person who doubts: you may be the ally they need.','If you lead, ask for criticism before you share your own view.']},
  {t:'sum', points:['Groupthink happens when harmony matters more than facts.','Leaders, deadlines and pressure on doubters make it worse.','A clear, fact-based objection is often enough to break it.']}
  ]},
/* ---------------- 13 ---------------- */
{ id:'i13', topic:'voice', min:7, title:'Group chats',
  takeaway:'In a crowd, everyone waits for someone else. Be the someone.',
  steps:[
  {t:'text', h:'Four messages', body:`<p>You are in several group chats. Four messages come in. Decide what you would do.</p>`},
  {t:'ex', kind:'bystander', save:'bystander', sumLabel:'Waited for others', time:'~2 min', h:'What do you do?',
   intro:'4 situations in different chats.',
   items:[
    {chat:'Weekend hike', members:'3 members', who:'Liam', msg:'My phone is at 2% and I need to call a taxi after the hike. Has anyone got a power bank?', big:false, opts:[{t:'I\'ll bring mine.', v:0},{t:'Wait, someone else might have one.', v:1},{t:'Leave it, it\'s not my problem.', v:1}]},
    {chat:'Riverside Apartments', members:'240 members', who:'Unknown number', msg:'Water is dripping from the ceiling in the lift lobby on floor 3. Looks like a burst pipe.', seen:'Seen by 63', big:true, opts:[{t:'Call the building\'s emergency line.', v:0},{t:'React with 😮 and keep scrolling.', v:1},{t:'Someone has surely called already.', v:1}]},
    {chat:'Marketing Team', members:'48 members', who:'Ella (new)', msg:'Hi all, I think I sent a client a link to the wrong file, with our internal prices 😬 What should I do?', seen:'Seen by 31', big:true, opts:[{t:'Reply with how to cancel the link and who to tell.', v:0},{t:'Wait for her manager to answer.', v:1},{t:'Send a 😬 too.', v:1}]},
    {chat:'City Cycling Forum', members:'5,200 members', who:'Maria L.', msg:'Huge pothole on Bridge Street, a cyclist almost fell this morning. Has anyone reported it to the city?', seen:'1.2K views', big:true, opts:[{t:'Report it on the city website. It takes 2 minutes.', v:0},{t:'Upvote the post.', v:1},{t:'Assume someone already did.', v:1}]}
   ]},
  {t:'text', h:'The bystander effect', body:`<p>In 1968 <b>John Darley</b> and <b>Bibb Latané</b> staged an emergency: during an intercom discussion, one participant appeared to have a seizure. When people thought they were the only listener, about <b>85%</b> went for help before the seizure was over. When they thought four others could hear it, only about <b>31%</b> did.</p><p>The reason is <b>diffusion of responsibility</b>: the more people present, the more each of us assumes someone else will act. Group chats with hundreds of members are an extreme version.</p>`},
  {t:'quiz', q:'What is the best way to get help from a crowd in an emergency?', opts:['Shout "Somebody help!"','Point at one person and give them a specific task','Wait until someone takes charge','Post in the largest group chat'], a:1, why:'Asking one specific person removes the diffusion of responsibility: now it is clearly their job.'},
  {t:'tip', h:'Your antidote: act as if you are the only one', list:['When you see a problem in a group, assume nobody has acted yet.','Take the first small step: report, call, reply.','When you need help, address one specific person by name.']},
  {t:'sum', points:['The more people around, the less each person helps.','Responsibility spreads thin in crowds and group chats.','Acting as if you were alone breaks the effect.']}
  ]},
/* ---------------- 14 ---------------- */
{ id:'i14', topic:'voice', min:6, title:'Public poll',
  takeaway:'A majority looks bigger when people who disagree stay quiet. Your voice changes what others think is normal.',
  steps:[
  {t:'text', h:'Have your say', body:`<p>An online community is running public polls. Your vote will be visible to other members. You can see the results so far before you vote.</p>`},
  {t:'ex', kind:'silence', save:'silence', sumLabel:'Changed opinion in public', time:'~1 min', h:'Vote in public',
   intro:'3 public polls.',
   items:[
    {id:'op1', q:'Working from home is better than working in an office.', a:['Agree','Disagree']},
    {id:'op2', q:'Social media does more harm than good.', a:['Agree','Disagree']},
    {id:'op3', q:'It is fine to recline your seat on a plane.', a:['Agree','Disagree']}
   ]},
  {t:'text', h:'The spiral of silence', body:`<p>Political scientist <b>Elisabeth Noelle-Neumann</b> described the <b>spiral of silence</b>: people who believe their view is in the minority are less likely to share it in public. As they go quiet, the majority looks even bigger, and even more people stay silent.</p><p>That means public opinion can look much more unanimous than private opinion really is.</p>`},
  {t:'quiz', q:'Why can "everyone thinks so" be misleading on social media?', opts:['Because polls are always fake','Because people with minority views often stay silent, so the visible majority looks bigger','Because people vote randomly','Because only experts vote'], a:1, why:'What we see is what people are willing to say in public, not what they all think.'},
  {t:'tip', h:'Your antidote: say it calmly', list:['When you disagree, say so calmly and politely: others may be waiting for permission.','Remember that a public majority is not the same as a private one.','You do not need to win an argument to show that another view exists.']},
  {t:'sum', points:['People with minority views tend to go quiet in public.','Silence makes the majority look larger than it is.','Calmly sharing your view helps others speak up.']}
  ]},
/* ---------------- 15 ---------------- */
{ id:'i15', topic:'mind', min:8, title:'Your independent mind',
  takeaway:'Independence is not resisting everyone. It is deciding for your own reasons.',
  steps:[
  {t:'text', h:'One more round', body:`<p>Before your profile, let\'s replay the game from lesson 2. You know the trick now. Let\'s see whether knowing it is enough.</p>`},
  {t:'ex', kind:'asch', save:'asch2', sumLabel:'Followed the wrong majority', time:'~1 min', h:'Compare the lines again', startBtn:'Start the round',
   intro:'6 rounds with the same five players.',
   trials:[[125,165,125,90,1,0],[100,100,140,65,0,null],[150,110,150,190,1,2],[85,85,120,55,0,1],[160,200,120,160,2,null],[115,80,150,115,2,1]]},
  {t:'text', h:'Independent is not the same as contrary', body:`<p>Independence does not mean always disagreeing. People who reject the majority by reflex are just as controlled by the crowd as people who always follow it, only in reverse.</p><p>A truly independent mind <b>listens</b> to others, <b>checks</b> the evidence and <b>decides</b> for its own reasons, whether that means agreeing or not.</p>`},
  {t:'portrait'},
  {t:'tip', h:'Five habits of an independent mind', list:['Decide before you look at what others think.','Separate the message from the messenger.','Set your red lines in advance.','Ask: would I act the same with my name on it?','When you see a problem, say it early and with facts.']}
  ]}
]
};
