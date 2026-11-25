window.COURSE = {
id: 'portrait-v1', lang: 'en',
title: 'Beyond IQ: Your <em>Thinking Profile</em>',
sub: 'IQ shows how well you solve problems. This course shows how you think: your personality, emotions, reasoning style and decisions. One research-based test per lesson, and your full thinking profile at the end.',
topics: [
  {id:'personality', name:'Personality', c:'#6D3DF2', bg:'linear-gradient(135deg,#7B4DF5,#5A2FD6)'},
  {id:'emotions', name:'Emotions & stress', c:'#D9466F', bg:'linear-gradient(135deg,#F2668B,#D23D67)'},
  {id:'thinking', name:'Thinking & decisions', c:'#4B5BF0', bg:'linear-gradient(135deg,#5B6BF5,#3E46D6)'},
  {id:'motivation', name:'Motivation & values', c:'#0FA88B', bg:'linear-gradient(135deg,#25D0AE,#0E9E83)'},
  {id:'portrait', name:'Your profile', c:'#6D3DF2', bg:'linear-gradient(115deg,#6D3DF2,#17C3A2)'}
],
ui: {
  course:'Course', nLessons:'{n} lessons', minutes:'~{n} min', level:'No right or wrong answers', progress:'{n}/{t} done',
  startCourse:'Start the course', continueL:'Continue: lesson {n}', reviewCourse:'Review the course', youLearn:'What your profile will include', lessonsH:'Lessons',
  minShort:'{n} min', completed:'Completed', upNext:'Up next', reset:'Reset progress and profile', close:'Close',
  cont:'Continue', finish:'Finish lesson', skip:'Skip this exercise', start:'Start', check:'Check', tryAgain:'Take it again', done:'Done', back:'← Back',
  nextQ:'Next question', seeResult:'See result', hint:'Show a hint', nextStep:'Next step',
  tryToday:'Try it today', quickCheck:'Quick check', keyPoints:'Key points', recap:'What you learned', exercise:'Test',
  right:'Correct!', notQuite:'Not quite', yourResult:'Your result', yourScore:'Your score', qOf:'{n} of {t}',
  setPerfect:'Excellent result.', setGood:'Good result. Read the explanations for the ones you missed.', setLow:'These are tricky. The explanations show what to look for.',
  lessonN:'Lesson {n}', lessonDone:'Lesson complete!', courseDone:'Your thinking profile is ready!', courseDoneTxt:'You can come back to it any time from the course page, and retake any test to update it.',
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
  myPortrait:'My thinking profile', portraitFilled:'{n} of {t} sections filled', openLesson:'Open lesson'
},
portrait: {
  kicker:'Beyond IQ', h:'Your thinking <em>profile</em>', sub:'Built from your answers on {d}. {n} of {t} sections filled.',
  empty:'Complete lesson {n} to fill this section.',
  strengthsH:'Your strengths', growthH:'Ideas for growth',
  disclaimer:'This profile is an educational self-assessment. The personality section uses the Mini-IPIP, an open research questionnaire. The other sections use self-reflection questionnaires written for this course; they are not validated clinical tests. Nothing here is a diagnosis. If something worries you, talk to a qualified psychologist.',
  sections:[
    {save:'big5', type:'radar', topic:'personality', title:'Personality traits'},
    {save:'ei', type:'bars', topic:'emotions', title:'Emotional intelligence'},
    {save:'emo', type:'score', topic:'emotions', title:'Emotional vocabulary', label:'Precise emotion words', high:'You name emotions precisely. That helps you understand and manage them.', mid:'You often find the precise word. Keep expanding your emotion vocabulary.', low:'Try naming feelings more precisely. "Annoyed" and "disappointed" call for different actions.'},
    {save:'coping', type:'bars', topic:'emotions', title:'How you cope with stress'},
    {save:'think', type:'bars', topic:'thinking', title:'Thinking style'},
    {save:'crt', type:'score', topic:'thinking', title:'Reflection puzzles', label:'Solved correctly', lureLabel:'Fell for the quick answer', high:'You catch the tempting quick answer and check it. Strong reflective thinking.', mid:'You often stop to check your first answer. Slowing down a bit more will help on tricky problems.', low:'Your first impressions lead the way. On important decisions, pause and double-check.'},
    {save:'risk', type:'bars', topic:'thinking', title:'Decisions: risk, losses, patience'},
    {save:'sdt', type:'bars', topic:'motivation', title:'Psychological needs'},
    {save:'values', type:'values', topic:'motivation', title:'Core values'}
  ]
},
lessons: [
/* ---------------- 1 ---------------- */
{ id:'p1', topic:'personality', min:12, title:'Personality: the Big Five',
  takeaway:'Your personality is a mix of five traits, each on a scale. No position is better than another: each has its own strengths.',
  steps:[
  {t:'text', art:'radar', h:'How psychologists describe personality', body:`<p>When you take tests at a psychologist's office, the goal is not to put you in a box. It is to describe <b>stable patterns</b>: how you usually think, feel and act.</p><p>In this course you will build your own thinking profile step by step. Each lesson adds one section.</p>`},
  {t:'tip', kicker:'Before you start', h:'How to get an accurate profile', list:['Answer how you usually are, not how you would like to be.','Go with your first honest reaction. Don\'t overthink.','There are no right or wrong answers.','Your answers stay in your browser.']},
  {t:'text', h:'The Big Five model', body:`<p>Researchers analysed thousands of words people use to describe each other and found that they cluster into <b>five broad traits</b>. This model, known as the Big Five, is the most widely used in personality research today.</p><ul><li><b>Openness:</b> curiosity, imagination, interest in ideas</li><li><b>Conscientiousness:</b> organisation, reliability, self-discipline</li><li><b>Extraversion:</b> sociability, energy from people</li><li><b>Agreeableness:</b> warmth, empathy, cooperation</li><li><b>Emotional stability:</b> calm, resilience to stress</li></ul>`},
  {t:'ex', kind:'survey', save:'big5', scale:'acc', time:'~3 min', sumLabel:'Personality traits', h:'Your Big Five profile',
   intro:'20 statements from the Mini-IPIP, a short research questionnaire from the open International Personality Item Pool. Rate how accurately each one describes you.',
   stem:'How accurately does this describe you?',
   scales:{
    O:{name:'Openness', short:'Open', lo:'Practical', hi:'Curious', low:'You prefer the familiar and the practical to abstract ideas and fantasy.', mid:'You combine curiosity with practicality: open to new ideas when they are useful.', high:'You are curious and imaginative, and you enjoy ideas, art and new experiences.', str:'Curiosity and imagination', tip:'Stretch your comfort zone a little: one new book genre, route or recipe a week.'},
    C:{name:'Conscientiousness', short:'Consc.', lo:'Spontaneous', hi:'Organised', low:'You are flexible and spontaneous. Plans and routines may feel limiting.', mid:'You can be organised when it matters and relaxed when it doesn\'t.', high:'You are organised, reliable and like to plan ahead and finish what you start.', str:'Reliability and self-discipline', tip:'Use one simple system: write down your three priorities each morning.'},
    E:{name:'Extraversion', short:'Extra.', lo:'Reserved', hi:'Outgoing', low:'You recharge on your own and prefer deep conversations with a few people.', mid:'You are comfortable both in company and alone, depending on the situation.', high:'You gain energy from people, start conversations easily and enjoy attention.', str:'Social energy and initiative'},
    A:{name:'Agreeableness', short:'Agree.', lo:'Direct', hi:'Warm', low:'You are direct and independent and put facts before feelings.', mid:'You are kind but can stand your ground when needed.', high:'You are warm and caring, notice others\' feelings and value harmony.', str:'Empathy and cooperation', tip:'Before you reply in a disagreement, ask one question about the other person\'s view.'},
    S:{name:'Emotional stability', short:'Stable', lo:'Sensitive', hi:'Calm', low:'You feel emotions intensely and may get upset or worried more easily.', mid:'You are generally steady, though stress can knock you off balance at times.', high:'You stay calm and even under pressure and recover from setbacks quickly.', str:'Calm under pressure', tip:'Build steadiness with simple daily basics: sleep, movement, a few slow breaths before reacting.'}
   },
   items:[
    {t:'I am the life of the party.', k:'E'},
    {t:'I sympathise with others\' feelings.', k:'A'},
    {t:'I get chores done right away.', k:'C'},
    {t:'I have frequent mood swings.', k:'S', r:1},
    {t:'I have a vivid imagination.', k:'O'},
    {t:'I don\'t talk a lot.', k:'E', r:1},
    {t:'I am not interested in other people\'s problems.', k:'A', r:1},
    {t:'I often forget to put things back in their proper place.', k:'C', r:1},
    {t:'I am relaxed most of the time.', k:'S'},
    {t:'I am not interested in abstract ideas.', k:'O', r:1},
    {t:'I talk to a lot of different people at parties.', k:'E'},
    {t:'I feel others\' emotions.', k:'A'},
    {t:'I like order.', k:'C'},
    {t:'I get upset easily.', k:'S', r:1},
    {t:'I have difficulty understanding abstract ideas.', k:'O', r:1},
    {t:'I keep in the background.', k:'E', r:1},
    {t:'I am not really interested in others.', k:'A', r:1},
    {t:'I make a mess of things.', k:'C', r:1},
    {t:'I seldom feel blue.', k:'S'},
    {t:'I do not have a good imagination.', k:'O', r:1}
   ]},
  {t:'text', h:'How to read your profile', body:`<p>Each trait is a <b>spectrum</b>, not a label. Being low in extraversion is not "bad": it often comes with focus and depth. High agreeableness brings warmth, but can make it harder to say no.</p><p>Traits are fairly stable in adults but still change slowly over life. Twin studies suggest that roughly half of the differences between people are linked to genes, and the rest to experience.</p>`},
  {t:'quiz', q:'Your friend scores low on extraversion. What does it most likely mean?', opts:['They are shy and unhappy','They recharge alone and prefer smaller groups','They dislike people','They lack confidence'], a:1, why:'Introversion is about where you get your energy, not about liking people or confidence.'},
  {t:'sum', points:['The Big Five describes personality with five traits, each on a spectrum.','Every position has strengths and trade-offs.','Traits are stable but can slowly change over life.']}
  ]},
/* ---------------- 2 ---------------- */
{ id:'p2', topic:'emotions', min:10, title:'Emotional intelligence',
  takeaway:'Emotional intelligence starts with naming feelings precisely. The better you name them, the better you can manage them.',
  steps:[
  {t:'text', art:'wave', h:'What is emotional intelligence?', body:`<p>Psychologists Peter Salovey and John Mayer introduced the idea in 1990, and Daniel Goleman made it famous in 1995. It is the ability to <b>notice, understand and manage emotions</b>, your own and other people's.</p><p>A popular model has four parts: self-awareness, empathy, self-regulation and social skill.</p>`},
  {t:'ex', kind:'survey', save:'ei', scale:'agree', time:'~2 min', sumLabel:'Emotional intelligence', h:'Your emotional skills',
   intro:'12 statements. Rate how much you agree with each one.',
   note:'This is a self-reflection questionnaire written for this course, based on the four-part model of emotional intelligence. It is not a validated clinical test.',
   scales:{
    aw:{name:'Self-awareness', low:'Your feelings can be hard to read, even for you. Naming them is a skill you can train.', mid:'You usually know what you feel, though some moods take you by surprise.', high:'You recognise your feelings quickly and see how they affect your choices.', str:'Clear awareness of your own feelings', tip:'Three times a day, stop and name your feeling in one precise word.'},
    em:{name:'Empathy', low:'Other people\'s feelings can be hard to read. Asking directly helps a lot.', mid:'You often sense how others feel, especially people close to you.', high:'You read people well, even when they don\'t say how they feel.', str:'Reading other people', tip:'In conversations, try to name the other person\'s feeling: "Sounds frustrating."'},
    rg:{name:'Self-regulation', low:'Strong emotions can take over for a while. Pausing before reacting is a good first step.', mid:'You can usually calm down, though some moods linger.', high:'You calm yourself down quickly and stay steady under pressure.', str:'Staying calm under pressure', tip:'When emotions spike, breathe slowly for one minute before you reply.'},
    so:{name:'Social skill', low:'Difficult conversations may feel uncomfortable, so you may avoid them.', mid:'You handle most social situations well, though some conversations feel hard.', high:'You can disagree without damage and lift other people\'s mood.', str:'Handling relationships and conflict', tip:'Practise one honest but kind "I feel… when…" statement this week.'}
   },
   items:[
    {t:'I can usually name exactly what I am feeling.', k:'aw'},
    {t:'I can tell how someone feels even if they don\'t say it.', k:'em'},
    {t:'When I am angry, I can calm myself down fairly quickly.', k:'rg'},
    {t:'I can disagree with someone without damaging the relationship.', k:'so'},
    {t:'Sometimes I feel upset without knowing why.', k:'aw', r:1},
    {t:'I am often surprised by how other people react.', k:'em', r:1},
    {t:'Bad moods tend to stay with me for a long time.', k:'rg', r:1},
    {t:'I find it easy to cheer other people up.', k:'so'},
    {t:'I notice how my mood affects my decisions.', k:'aw'},
    {t:'People often come to me to talk about their problems.', k:'em'},
    {t:'I can stay calm under pressure.', k:'rg'},
    {t:'I avoid difficult conversations, even when they matter.', k:'so', r:1}
   ]},
  {t:'text', h:'The power of the precise word', body:`<p>Psychologist Lisa Feldman Barrett calls it <b>emotional granularity</b>: the ability to tell similar feelings apart. Research suggests that people who name emotions precisely cope better with them.</p><div class="ex-box">"I feel bad" gives you no direction.<br>"I feel <b>disappointed</b>" points to a hope that wasn't met. "I feel <b>anxious</b>" points to a threat ahead.</div>`},
  {t:'ex', kind:'set', style:'plain', save:'emo', key:'emo', sumLabel:'Emotional vocabulary: <b>{n}/{t}</b>', time:'~2 min', h:'Find the precise word', intro:'Read each situation and choose the emotion word that fits it best.', items:[
    {q:'You worked hard on a project, and a colleague took the credit in front of everyone.', opts:['Sad','Resentful','Tired','Surprised'], a:1, why:'Resentment is anger about unfair treatment. Naming it points to the real issue: fairness.'},
    {q:'You have an important interview tomorrow and keep rereading your notes.', opts:['Angry','Bored','Anxious','Guilty'], a:2, why:'Anxiety is about a possible threat in the future. It often makes us check and prepare.'},
    {q:'You said something unkind to a friend and keep thinking about it.', opts:['Guilty','Jealous','Proud','Lonely'], a:0, why:'Guilt is about something you did. It pushes you to repair, for example by apologising.'},
    {q:'A friend shares great news, and part of you wishes it had happened to you.', opts:['Happy','Calm','Envious','Afraid'], a:2, why:'Envy is wanting what someone else has. It is normal, and it can show you what you want.'},
    {q:'You finally finish a long, stressful task.', opts:['Relieved','Embarrassed','Lonely','Nostalgic'], a:0, why:'Relief is the release after a worry or pressure ends.'},
    {q:'You look through old photos from your school years.', opts:['Envious','Nostalgic','Anxious','Resentful'], a:1, why:'Nostalgia is a warm, slightly sad longing for the past.'}]},
  {t:'tip', h:'Grow your emotion vocabulary', list:['When you feel "bad", ask: is it sad, angry, anxious, ashamed or tired?','Then go one level deeper: angry → irritated, resentful, frustrated?','Notice what the feeling wants: rest, help, fairness, safety?']},
  {t:'sum', points:['Emotional intelligence means noticing, understanding and managing emotions.','It has four parts: self-awareness, empathy, self-regulation and social skill.','Precise emotion words make feelings easier to handle.']}
  ]},
/* ---------------- 3 ---------------- */
{ id:'p3', topic:'emotions', min:10, title:'Stress and coping',
  takeaway:'Stress is not only about events but about how you appraise them. Plan, support and reframing help most in the long run; rumination keeps stress going.',
  steps:[
  {t:'text', art:'focus', h:'What stress does', body:`<p>Faced with a threat, your body prepares to <b>fight or flee</b>: the heart beats faster, muscles tense, attention narrows. That helped our ancestors survive, but modern stressors like deadlines and arguments rarely need running.</p><p>Psychologists Richard Lazarus and Susan Folkman showed that stress depends on how we <b>appraise</b> a situation: how threatening it seems and whether we feel able to cope.</p>`},
  {t:'ex', kind:'survey', save:'coping', scale:'freq', time:'~2 min', sumLabel:'Coping styles', h:'How do you cope?', resultH:'Your coping profile',
   intro:'15 statements about how you react to stress. Think of a few recent stressful situations.', stem:'When something stressful happens, I…',
   note:'This is a self-reflection questionnaire written for this course, based on common coping strategies in research. It is not a validated clinical test.',
   scales:{
    plan:{name:'Problem solving', low:'You rarely start with a plan. Breaking a problem into steps can make it smaller.', mid:'You sometimes tackle problems head-on.', high:'You take action: you plan, gather information and work on the problem.', str:'Tackling problems with a plan', tip:'When stressed, write the problem down and choose one small next step.'},
    support:{name:'Seeking support', low:'You tend to handle stress alone. Sharing it can make it lighter.', mid:'You sometimes reach out to others when things get hard.', high:'You turn to people you trust for advice and comfort.', str:'Reaching out for support', tip:'Choose one person you could call when things get hard, and tell them.'},
    reframe:{name:'Reframing', low:'It may be hard to see a stressful situation from another angle.', mid:'Sometimes you manage to see the bigger picture.', high:'You look for meaning, lessons and a wider perspective.', str:'Seeing the bigger picture', tip:'Ask yourself: will this matter in a year? What can I learn from it?'},
    avoid:{name:'Avoidance', inv:1, low:'You rarely avoid problems, which helps you deal with them.', mid:'Sometimes you put things off or distract yourself. A short break is fine; long avoidance is not.', high:'You often distract yourself or put things off. It brings quick relief but problems can grow.', tip:'Allow yourself a short break, then set a time to come back to the problem.'},
    rum:{name:'Rumination', inv:1, low:'You rarely get stuck replaying problems.', mid:'Sometimes you replay what happened or imagine the worst.', high:'You often replay problems or imagine the worst, which can keep stress going.', tip:'Notice when you replay the same thoughts, and switch to "what can I do now?"'}
   },
   items:[
    {t:'make a plan and take the first step.', k:'plan'},
    {t:'talk to someone I trust about it.', k:'support'},
    {t:'look for what I can learn from the situation.', k:'reframe'},
    {t:'try not to think about it at all.', k:'avoid'},
    {t:'replay what happened over and over in my head.', k:'rum'},
    {t:'look for information that helps me fix the problem.', k:'plan'},
    {t:'ask someone for help or advice.', k:'support'},
    {t:'remind myself it will matter less in a year.', k:'reframe'},
    {t:'distract myself with my phone, food or TV.', k:'avoid'},
    {t:'imagine the worst possible outcome.', k:'rum'},
    {t:'break the problem into smaller parts.', k:'plan'},
    {t:'let people close to me know how I feel.', k:'support'},
    {t:'try to see the situation from another angle.', k:'reframe'},
    {t:'put off dealing with it.', k:'avoid'},
    {t:'keep asking myself why this happened to me.', k:'rum'}
   ]},
  {t:'text', h:'Which strategies help?', body:`<p>No strategy is always right. Distraction can be useful for a short time, and some problems truly can't be solved.</p><p>Over the long run, research links <b>problem solving, support and reframing</b> with better wellbeing. Psychologist Susan Nolen-Hoeksema showed that <b>rumination</b>, replaying problems again and again, tends to make low moods last longer.</p>`},
  {t:'ex', kind:'set', style:'plain', key:'reframe', sumLabel:'Reframing practice: <b>{n}/{t}</b>', time:'~1 min', h:'Practise reframing', intro:'Choose the thought that is the most realistic and helpful.', items:[
    {q:'You made a mistake in a report your manager saw.', opts:['I always ruin everything.','It\'s a mistake. I\'ll fix it and add a check next time.','It doesn\'t matter at all.'], a:1, why:'It is honest about the mistake and points to action, without catastrophising or denial.'},
    {q:'A friend hasn\'t replied to your message for two days.', opts:['They must be angry with me.','They are probably busy. I can check in later.','I don\'t care anyway.'], a:1, why:'It considers other explanations instead of jumping to the worst one.'},
    {q:'You didn\'t get a job you wanted.', opts:['I\'m not good enough for any job.','It hurts. What can I learn for the next application?','The company is stupid.'], a:1, why:'It accepts the feeling and turns it into a next step.'}]},
  {t:'tip', h:'A 3-minute stress reset', list:['Breathe out longer than you breathe in, for one minute.','Name the feeling and the trigger in one sentence.','Ask: what is in my control right now?','Pick one small action and do it.']},
  {t:'sum', points:['Stress depends on how we appraise a situation and our ability to cope.','Plan, support and reframing tend to help in the long run.','Short distraction is fine; long avoidance and rumination keep stress going.']}
  ]},
/* ---------------- 4 ---------------- */
{ id:'p4', topic:'thinking', min:10, title:'Thinking style: intuition and analysis',
  takeaway:'Intuition is fast and often right in familiar situations. Analysis is slower and catches traps. The skill is knowing when to switch.',
  steps:[
  {t:'text', art:'switch', h:'Two ways of thinking', body:`<p>Psychologist Daniel Kahneman describes two modes of thinking. <b>System 1</b> is fast, automatic and intuitive. <b>System 2</b> is slow, effortful and analytical.</p><p>We need both. Intuition is great in familiar situations; analysis protects us when a problem only looks simple.</p>`},
  {t:'ex', kind:'set', style:'plain', save:'crt', key:'crt', sumLabel:'Reflection puzzles: <b>{n}/{t}</b>', time:'~3 min', h:'Quick puzzles with a catch', intro:'Five short puzzles in the style of the Cognitive Reflection Test by Shane Frederick. The first answer that comes to mind is often wrong.', items:[
    {q:'One coffee and one cookie cost $3.30 together. The coffee costs $3.00 more than the cookie. How much is the cookie?', opts:['$0.30','$0.15','$0.10','$0.20'], a:1, lure:0, why:'Check the quick answer: if the cookie were $0.30, the coffee would be $3.30 and the total $3.60. That doesn\'t fit. The right answer: the cookie is $0.15 and the coffee is $3.00 more, so $3.15. Together $0.15 + $3.15 = $3.30, and the coffee costs exactly $3.00 more.'},
    {q:'4 printers print 4 pages in 4 minutes. How long do 50 printers take to print 50 pages?', opts:['50 minutes','4 minutes','12.5 minutes','1 minute'], a:1, lure:0, why:'Each printer prints one page in 4 minutes. 50 printers print 50 pages in the same 4 minutes.'},
    {q:'Algae in a pond doubles in area every day. It takes 30 days to cover the whole pond. How long did it take to cover half?', opts:['15 days','29 days','20 days','28 days'], a:1, lure:0, why:'Doubling means it was half covered one day before it was fully covered: day 29.'},
    {q:'In a race, you overtake the runner in second place. What place are you in now?', opts:['First','Second','Third','It depends'], a:1, lure:0, why:'You took the place of the second runner, so you are now second.'},
    {q:'Anna is the 15th fastest and also the 15th slowest runner in a race. How many runners are there?', opts:['30','29','31','15'], a:1, lure:0, why:'14 runners are faster, 14 are slower, plus Anna: 29.'}]},
  {t:'text', h:'Why the quick answer tempts us', body:`<p>System 1 jumps to an answer that <b>feels</b> right. System 2 can check it, but only if we notice that something needs checking.</p><p>These puzzles measure that habit of stopping to check, called <b>cognitive reflection</b>. It is a skill, and it grows with the habit of asking: "Wait, is that really right?"</p>`},
  {t:'ex', kind:'survey', save:'think', scale:'agree', time:'~1 min', sumLabel:'Thinking style', h:'How do you prefer to think?', resultH:'Your thinking style',
   intro:'8 statements about how you usually make sense of things and decide.',
   note:'This is a self-reflection questionnaire written for this course, inspired by research on intuitive and analytical thinking. Both styles are valuable.',
   scales:{
    an:{name:'Analytical thinking', low:'You rarely enjoy long analysis. A simple checklist helps on big decisions.', mid:'You analyse when the stakes are high.', high:'You like to think things through, compare options and check facts.', str:'Careful, analytical thinking', tip:'For important decisions, write down two options and their pros and cons.'},
    in:{name:'Intuitive thinking', low:'You don\'t rely much on gut feelings and prefer evidence.', mid:'You use intuition in familiar situations and check it in new ones.', high:'You trust first impressions and gut feelings, and often decide fast.', str:'Quick, intuitive judgement'}
   },
   items:[
    {t:'I like to think through problems carefully before acting.', k:'an'},
    {t:'I trust my first impressions.', k:'in'},
    {t:'I enjoy tasks that need a lot of thinking.', k:'an'},
    {t:'I often go with my gut when making decisions.', k:'in'},
    {t:'I check the facts before I believe something.', k:'an'},
    {t:'My hunches are usually right.', k:'in'},
    {t:'I prefer to compare options in detail.', k:'an'},
    {t:'I can feel the right answer before I can explain it.', k:'in'}
   ]},
  {t:'tip', h:'When to switch to System 2', list:['The decision is important or hard to undo.','The situation is new to you.','The answer feels obvious, but someone disagrees.','Numbers, probabilities or money are involved.']},
  {t:'sum', points:['System 1 is fast and intuitive; System 2 is slow and analytical.','Tempting quick answers can be wrong; reflection catches them.','Strong thinkers use intuition in familiar situations and analysis in new ones.']}
  ]},
/* ---------------- 5 ---------------- */
{ id:'p5', topic:'thinking', min:10, title:'Decisions: risk, losses and patience',
  takeaway:'Most people feel losses more strongly than gains and prefer money now over more money later. Knowing your own tendencies helps you decide on purpose.',
  steps:[
  {t:'text', art:'balance', h:'How we decide under uncertainty', body:`<p>Classical economics assumed people weigh odds and outcomes rationally. In 1979, psychologists Daniel Kahneman and Amos Tversky showed that real decisions follow different rules, in their <b>prospect theory</b>.</p><p>In this lesson you will make a few quick choices. There are no right answers: they show your personal style.</p>`},
  {t:'ex', kind:'choices', save:'risk', time:'~2 min', sumLabel:'Decision style', h:'Make your choices', resultH:'Your decision style',
   intro:'15 imaginary choices with money. Pick what you would really choose.',
   note:'Based on classic decision tasks from behavioural economics. Scores show your choices in this test only.',
   scales:{
    risk:{name:'Risk tolerance', lo:'Cautious', hi:'Bold', low:'You prefer a sure thing, even if a gamble might pay more.', mid:'You take risks when the odds look good enough.', high:'You are comfortable with risk and chase bigger possible gains.', str:'Willingness to take chances'},
    loss:{name:'Comfort with losses', lo:'Loss-averse', hi:'Loss-tolerant', low:'Losses weigh heavily on you, so you need a big possible gain to accept a risk. This is very common.', mid:'You accept a possible loss when the gain is clearly larger.', high:'Possible losses don\'t scare you much when the bet is fair.', tip:'When fear of losing stops you, compare the realistic gain and loss side by side.'},
    patience:{name:'Patience', lo:'Now', hi:'Later', low:'You strongly prefer rewards now, even when waiting pays more.', mid:'You wait when the extra reward is big enough.', high:'You are happy to wait for a bigger reward later.', str:'Patience for long-term goals', tip:'Make future rewards concrete: picture what the bigger amount will give you.'}
   },
   items:[
    {k:'risk', a:'Get $20 for sure', b:'Flip a coin: $100 or nothing'},
    {k:'risk', a:'Get $35 for sure', b:'Flip a coin: $100 or nothing'},
    {k:'risk', a:'Get $50 for sure', b:'Flip a coin: $100 or nothing'},
    {k:'risk', a:'Get $65 for sure', b:'Flip a coin: $100 or nothing'},
    {k:'risk', a:'Get $80 for sure', b:'Flip a coin: $100 or nothing'},
    {k:'loss', q:'Would you accept this coin flip?', a:'No, skip it', b:'Yes: heads you win $60, tails you lose $50'},
    {k:'loss', q:'Would you accept this coin flip?', a:'No, skip it', b:'Yes: heads you win $80, tails you lose $50'},
    {k:'loss', q:'Would you accept this coin flip?', a:'No, skip it', b:'Yes: heads you win $100, tails you lose $50'},
    {k:'loss', q:'Would you accept this coin flip?', a:'No, skip it', b:'Yes: heads you win $150, tails you lose $50'},
    {k:'loss', q:'Would you accept this coin flip?', a:'No, skip it', b:'Yes: heads you win $200, tails you lose $50'},
    {k:'patience', a:'$100 today', b:'$105 in 3 months'},
    {k:'patience', a:'$100 today', b:'$115 in 3 months'},
    {k:'patience', a:'$100 today', b:'$130 in 3 months'},
    {k:'patience', a:'$100 today', b:'$150 in 3 months'},
    {k:'patience', a:'$100 today', b:'$200 in 3 months'}
   ]},
  {t:'text', h:'Losses hurt more', body:`<p>One of Kahneman and Tversky's key findings is <b>loss aversion</b>: losing $50 feels roughly twice as bad as winning $50 feels good. That is why many people reject a fair coin flip unless the possible win is about twice the possible loss.</p><p>Loss aversion protects us, but it can also keep us in a bad job, a losing investment or an old habit.</p>`},
  {t:'text', h:'Now or later', body:`<p>People also tend to value rewards less the further away they are. Economists call this <b>delay discounting</b>. A strong preference for "now" makes saving, studying and healthy habits harder.</p><p>Patience can be supported: make future rewards concrete, remove temptations, and set up automatic choices such as automatic savings.</p>`},
  {t:'quiz', q:'Why do many people refuse a coin flip "win $60 or lose $50", even though on average it pays?', opts:['They can\'t do maths','Losses feel stronger than equal gains','Coins are unfair','People always avoid any risk'], a:1, why:'That is loss aversion: the possible $50 loss feels bigger than the possible $60 gain.'},
  {t:'sum', points:['Risk tolerance describes how much uncertainty you accept for a bigger gain.','Losses usually feel about twice as strong as equal gains.','Rewards feel smaller the further away they are; concrete goals help you wait.']}
  ]},
/* ---------------- 6 ---------------- */
{ id:'p6', topic:'motivation', min:12, title:'Motivation and values',
  takeaway:'You thrive when three needs are met: autonomy, competence and connection. Your values show what those needs are for.',
  steps:[
  {t:'text', art:'compass', h:'What drives you', body:`<p>Psychologists Edward Deci and Richard Ryan developed <b>self-determination theory</b>. It says people thrive when three basic needs are met:</p><ul><li><b>Autonomy:</b> feeling that your actions are your own choice</li><li><b>Competence:</b> feeling capable and growing</li><li><b>Relatedness:</b> feeling connected to other people</li></ul>`},
  {t:'ex', kind:'survey', save:'sdt', scale:'agree', time:'~2 min', sumLabel:'Psychological needs', h:'How well are your needs met?', resultH:'Your needs right now',
   intro:'9 statements about your life in recent weeks.',
   note:'This is a self-reflection questionnaire written for this course, based on self-determination theory. It reflects your recent weeks, not a fixed trait.',
   scales:{
    au:{name:'Autonomy', low:'You may often feel you do things because you have to. Small choices can restore a sense of control.', mid:'You have some freedom of choice, but not in every area.', high:'You feel your life reflects your own choices.', str:'A strong sense of choice', tip:'Find one area where you can make your own choice this week, even a small one.'},
    co:{name:'Competence', low:'You may doubt your abilities lately. Small, achievable goals rebuild confidence.', mid:'You feel capable in some areas and less sure in others.', high:'You feel capable and see yourself growing.', str:'Confidence in your abilities', tip:'Set one small goal you can finish in a day and notice the progress.'},
    re:{name:'Relatedness', low:'You may feel less connected to people lately. One honest conversation can make a difference.', mid:'You have some close connections, though you may want more.', high:'You feel close to people and know you can count on them.', str:'Close, supportive relationships', tip:'Reach out to one person this week just to talk, with no reason needed.'}
   },
   items:[
    {t:'I feel free to decide how to do my work or studies.', k:'au'},
    {t:'I feel capable at most of the things I do.', k:'co'},
    {t:'I feel close to the people around me.', k:'re'},
    {t:'I often do things only because I have to.', k:'au', r:1},
    {t:'I often feel I am not good enough.', k:'co', r:1},
    {t:'I often feel lonely, even among people.', k:'re', r:1},
    {t:'My daily life reflects what I really want.', k:'au'},
    {t:'Recently I learned or did something I am proud of.', k:'co'},
    {t:'There are people I can count on when I need help.', k:'re'}
   ]},
  {t:'text', h:'Values: your inner compass', body:`<p>Psychologist Shalom Schwartz studied values in dozens of countries and found <b>ten basic values</b> that appear across cultures. Everyone holds all ten, but in a different order of importance.</p><p>Some values pull in opposite directions: <b>freedom and novelty</b> versus <b>security and tradition</b>, <b>personal success</b> versus <b>caring for others</b>.</p>`},
  {t:'ex', kind:'cardsort', save:'values', time:'~2 min', sumLabel:'Top values', h:'Sort your values', intro:'Choose the three values that matter most to you, then the two that matter least.',
   values:[
    {id:'sd', name:'Self-direction', desc:'Freedom to think and act independently, creativity'},
    {id:'st', name:'Stimulation', desc:'Novelty, excitement and challenge'},
    {id:'he', name:'Pleasure', desc:'Enjoying life and its pleasures'},
    {id:'ac', name:'Achievement', desc:'Personal success and showing competence'},
    {id:'po', name:'Power', desc:'Status, influence and control over resources'},
    {id:'se', name:'Security', desc:'Safety, stability and order'},
    {id:'cf', name:'Conformity', desc:'Following rules and meeting expectations'},
    {id:'tr', name:'Tradition', desc:'Respect for customs, culture or faith'},
    {id:'be', name:'Kindness', desc:'Caring for the people close to you'},
    {id:'un', name:'Universalism', desc:'Fairness, tolerance and caring for nature and all people'}
   ],
   axes:[
    {a:['sd','st','he'], b:['se','cf','tr'], aTxt:'You lean towards <b>openness to change</b>: freedom, novelty and your own path matter more than stability.', bTxt:'You lean towards <b>stability</b>: security, rules and continuity matter more than novelty.', eq:'You balance <b>freedom and stability</b>, with neither clearly in front.'},
    {a:['ac','po'], b:['be','un'], aTxt:'You lean towards <b>personal success</b>: achievement and influence are strong drivers for you.', bTxt:'You lean towards <b>caring for others</b>: kindness and fairness guide many of your choices.', eq:'You balance <b>personal success and caring for others</b>.'}
   ]},
  {t:'tip', h:'Live your values', list:['Look at your top three values. Which one gets the least time in your week?','Plan one action that serves it in the next seven days.','When choices feel hard, ask which option fits your values better.']},
  {t:'sum', points:['Autonomy, competence and relatedness are basic psychological needs.','Ten basic values appear across cultures, in different orders for each person.','Some values pull in opposite directions; your choices show your priorities.']}
  ]},
/* ---------------- 7 ---------------- */
{ id:'p7', topic:'portrait', min:5, title:'Your thinking profile',
  takeaway:'A profile is a snapshot, not a verdict. Retake the tests in a few months and see what changes.',
  steps:[
  {t:'text', art:'radar', h:'Putting it all together', body:`<p>You have explored personality, emotions, stress, thinking, decisions, needs and values. Now let's bring your answers together into one thinking profile.</p><p>As you read it, remember: this is a description of how you see yourself today, not a fixed verdict.</p>`},
  {t:'portrait'},
  {t:'tip', h:'How to use your profile', list:['Pick one strength and use it on purpose this week.','Pick one idea for growth and try it for seven days.','Show the profile to someone who knows you well. Do they agree?','Retake the tests in three months and compare.']}
  ]}
]
};
