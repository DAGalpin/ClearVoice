// Elderly-Focused Basic Intent, Pain Helper, Fixed Core Vocabulary & Offline Predictor

export const ANCHOR_TILES = [
  { id: 'anchor-yes', label: 'YES', spoken: 'Yes.', variant: 'yes', icon: 'yes' },
  { id: 'anchor-no', label: 'NO', spoken: 'No.', variant: 'no', icon: 'no' },
  { id: 'anchor-help', label: 'HELP', spoken: 'I need help, please.', variant: 'help', icon: 'help' },
  { id: 'anchor-wait', label: 'WAIT', spoken: 'Please wait a moment.', variant: 'wait', icon: 'wait' },
  { id: 'anchor-bell', label: 'CALL BELL', spoken: '', variant: 'bell', icon: 'bell', isBell: true }
];

export const QUICK_CATEGORIES = [
  { id: 'essential', label: 'ESSENTIAL' },
  { id: 'comfort', label: 'COMFORT' },
  { id: 'daily', label: 'DAILY & FOOD' },
  { id: 'people', label: 'PEOPLE' },
  { id: 'custom', label: 'MY PHRASES' }
];

export const QUICK_BOARDS = {
  essential: [
    { id: 'q-pain', label: 'I AM IN PAIN', spoken: 'I am in pain.', icon: 'pain', tone: 'urgent', opensPainPrompt: true },
    { id: 'q-position', label: 'ADJUST MY POSITION', spoken: 'Please help adjust my position or pillow.', icon: 'bed', tone: 'verb' },
    { id: 'q-water', label: 'WATER / DRINK', spoken: 'I would like a drink of water, please.', icon: 'water', tone: 'noun' },
    { id: 'q-bathroom', label: 'BATHROOM', spoken: 'I need to use the bathroom, please.', icon: 'caregiver', tone: 'urgent' },
    { id: 'q-cold', label: 'TOO COLD', spoken: 'I am too cold. Could I have a blanket?', icon: 'temp', tone: 'desc' },
    { id: 'q-hot', label: 'TOO HOT', spoken: 'I am too hot.', icon: 'temp', tone: 'desc' },
    { id: 'q-breathe', label: 'HARD TO BREATHE', spoken: 'I am having trouble breathing. Please help me.', icon: 'breath', tone: 'urgent' },
    { id: 'q-nurse', label: 'CALL CAREGIVER', spoken: 'Please call my nurse or caregiver.', icon: 'caregiver', tone: 'person' },
    { id: 'q-glasses', label: 'GLASSES / HEARING AID', spoken: 'I need my glasses or hearing aids, please.', icon: 'glasses', tone: 'noun' },
    { id: 'q-rest', label: 'TIRED / REST', spoken: 'I am tired and would like to rest.', icon: 'bed', tone: 'desc' },
    { id: 'q-thanks', label: 'THANK YOU', spoken: 'Thank you very much.', icon: 'heart', tone: 'social' },
    { id: 'q-else', label: 'SOMETHING ELSE', spoken: 'I need something else. Please ask yes or no questions.', icon: 'chat', tone: 'social' }
  ],
  comfort: [
    { id: 'c-pain-helper', label: 'PAIN SCALE & BODY MAP', spoken: 'Let me show you where it hurts.', icon: 'pain', tone: 'urgent', action: 'open-pain' },
    { id: 'c-pillow', label: 'FIX PILLOW / BED', spoken: 'Please adjust my pillow or raise the head of my bed.', icon: 'bed', tone: 'verb' },
    { id: 'c-mouth', label: 'DRY MOUTH / ICE', spoken: 'My mouth is dry. May I have ice chips or lip balm?', icon: 'water', tone: 'noun' },
    { id: 'c-meds', label: 'NEED MEDICINE', spoken: 'May I have my pain medicine or scheduled medication?', icon: 'pill', tone: 'urgent' },
    { id: 'c-nausea', label: 'NAUSEOUS / DIZZY', spoken: 'I feel nauseous or dizzy.', icon: 'pain', tone: 'urgent' },
    { id: 'c-itch', label: 'ITCHY / UNCOMFORTABLE', spoken: 'Something feels itchy or uncomfortable.', icon: 'chat', tone: 'desc' },
    { id: 'c-dentures', label: 'DENTURES / TISSUE', spoken: 'I need my dentures or a tissue, please.', icon: 'glasses', tone: 'noun' },
    { id: 'c-throat', label: 'CLEAR THROAT', spoken: 'I need help clearing my throat.', icon: 'breath', tone: 'urgent' },
    { id: 'c-blanket', label: 'EXTRA BLANKET', spoken: 'Could I please have another blanket?', icon: 'bed', tone: 'noun' },
    { id: 'c-lights-dim', label: 'LIGHTS DIMMER', spoken: 'Please turn the lights down. It is too bright.', icon: 'sun', tone: 'verb' },
    { id: 'c-lights-on', label: 'LIGHTS BRIGHTER', spoken: 'Please turn the lights on so I can see better.', icon: 'sun', tone: 'verb' },
    { id: 'c-door', label: 'CLOSE DOOR / CURTAIN', spoken: 'Please close the door or curtain for privacy.', icon: 'bed', tone: 'verb' }
  ],
  daily: [
    { id: 'd-water', label: 'COLD WATER', spoken: 'I would like some cold water, please.', icon: 'water', tone: 'noun' },
    { id: 'd-tea', label: 'WARM TEA / COFFEE', spoken: 'I would like warm tea or coffee, please.', icon: 'food', tone: 'noun' },
    { id: 'd-hungry', label: 'HUNGRY / FOOD', spoken: 'I am hungry and would like something to eat.', icon: 'food', tone: 'noun' },
    { id: 'd-full', label: 'NOT HUNGRY', spoken: 'I am not hungry right now, thank you.', icon: 'food', tone: 'social' },
    { id: 'd-bathroom', label: 'BATHROOM', spoken: 'I need help going to the bathroom.', icon: 'caregiver', tone: 'urgent' },
    { id: 'd-wash', label: 'WASH FACE / HANDS', spoken: 'I would like to wash my hands or face.', icon: 'water', tone: 'verb' },
    { id: 'd-clothes', label: 'FRESH CLOTHES', spoken: 'I need fresh clothes or a clean sheet.', icon: 'bed', tone: 'noun' },
    { id: 'd-tv', label: 'TURN ON TV', spoken: 'Please turn on the television or change the channel.', icon: 'sound', tone: 'verb' },
    { id: 'd-music', label: 'MUSIC / RADIO', spoken: 'I would like to listen to music or the radio.', icon: 'sound', tone: 'noun' },
    { id: 'd-vol-up', label: 'VOLUME UP', spoken: 'Please turn the volume up. I cannot hear well.', icon: 'speak', tone: 'verb' },
    { id: 'd-vol-down', label: 'VOLUME DOWN', spoken: 'Please turn the volume down. It is too loud.', icon: 'speak', tone: 'verb' },
    { id: 'd-time', label: 'WHAT TIME IS IT?', spoken: 'What time and day is it?', icon: 'wait', tone: 'social' }
  ],
  people: [
    { id: 'p-family', label: 'CALL FAMILY', spoken: 'Please call my family.', icon: 'caregiver', tone: 'person' },
    { id: 'p-love', label: 'I LOVE YOU', spoken: 'I love you.', icon: 'heart', tone: 'social' },
    { id: 'p-okay', label: 'I AM OKAY', spoken: 'I am okay right now. Do not worry.', icon: 'yes', tone: 'social' },
    { id: 'p-anxious', label: 'I FEEL ANXIOUS', spoken: 'I feel worried or anxious right now.', icon: 'heart', tone: 'desc' },
    { id: 'p-frustrated', label: 'I AM FRUSTRATED', spoken: 'I am frustrated. Please be patient with me.', icon: 'chat', tone: 'desc' },
    { id: 'p-slow', label: 'SPEAK SLOWLY', spoken: 'Please speak slowly and clearly.', icon: 'speak', tone: 'social' },
    { id: 'p-repeat', label: 'PLEASE REPEAT', spoken: 'Could you please repeat that?', icon: 'chat', tone: 'social' },
    { id: 'p-mistake', label: 'DID NOT MEAN THAT', spoken: 'Sorry, I tapped the wrong button. I did not mean that.', icon: 'no', tone: 'social' },
    { id: 'p-stay', label: 'STAY WITH ME', spoken: 'Please stay with me for a little while.', icon: 'heart', tone: 'person' },
    { id: 'p-minute', label: 'I NEED A MINUTE', spoken: 'Please give me a minute to think.', icon: 'wait', tone: 'social' },
    { id: 'p-morning', label: 'GOOD MORNING', spoken: 'Good morning. How are you?', icon: 'sun', tone: 'social' },
    { id: 'p-night', label: 'GOOD NIGHT', spoken: 'Good night. I am ready for sleep.', icon: 'bed', tone: 'social' }
  ]
};

export const DEFAULT_CUSTOM_PHRASES = [
  { id: 'cust-1', label: 'CALL MY FAMILY', spoken: 'Please call my family and let them know I want to talk.', tone: 'person' },
  { id: 'cust-2', label: 'CHECK MY PHONE', spoken: 'Could you hand me my phone or check my messages?', tone: 'noun' },
  { id: 'cust-3', label: 'HEARING AID BATTERY', spoken: 'Please check my hearing aid.', tone: 'noun' },
  { id: 'cust-4', label: 'SIT IN MY CHAIR', spoken: 'I would like to move to my chair.', tone: 'verb' }
];

// Large-Target 2x2 Communication Tree (options beyond the 4 basic anchors)
// Every screen displays at most 4 giant tiles so elderly users with severe
// motor limitations can reach any phrase through easy, forgiving category taps.
export const COMMUNICATION_TREE = {
  id: 'root',
  label: 'ALL TOPICS',
  children: [
    {
      id: 'tree-body',
      label: 'BODY & PAIN',
      icon: 'pain',
      tone: 'urgent',
      children: [
        { id: 't-pain', label: 'I AM IN PAIN', spoken: 'I am in pain.', icon: 'pain', tone: 'urgent' },
        { id: 't-breathe', label: 'HARD TO BREATHE', spoken: 'I am having trouble breathing. Please help me.', icon: 'breath', tone: 'urgent' },
        { id: 't-pain-map', label: 'PAIN SCALE & MAP', spoken: 'Let me show you where it hurts.', icon: 'pain', tone: 'urgent', action: 'open-pain' },
        {
          id: 'tree-comfort',
          label: 'COMFORT & MEDS',
          icon: 'bed',
          tone: 'desc',
          children: [
            { id: 't-position', label: 'ADJUST POSITION', spoken: 'Please help adjust my position or pillow.', icon: 'bed', tone: 'verb' },
            { id: 't-cold', label: 'TOO COLD', spoken: 'I am too cold. Could I have a blanket?', icon: 'temp', tone: 'desc' },
            { id: 't-hot', label: 'TOO HOT', spoken: 'I am too hot.', icon: 'temp', tone: 'desc' },
            {
              id: 'tree-meds',
              label: 'MEDICINE & SICK',
              icon: 'pill',
              tone: 'urgent',
              children: [
                { id: 't-meds', label: 'NEED MEDICINE', spoken: 'May I have my pain medicine or scheduled medication?', icon: 'pill', tone: 'urgent' },
                { id: 't-nausea', label: 'NAUSEOUS / DIZZY', spoken: 'I feel nauseous or dizzy.', icon: 'pain', tone: 'urgent' },
                { id: 't-throat', label: 'CLEAR THROAT', spoken: 'I need help clearing my throat.', icon: 'breath', tone: 'urgent' },
                { id: 't-itch', label: 'ITCHY / SORE', spoken: 'Something feels itchy or uncomfortable.', icon: 'chat', tone: 'desc' }
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'tree-needs',
      label: 'NEEDS & CARE',
      icon: 'water',
      tone: 'noun',
      children: [
        { id: 't-water', label: 'WATER / DRINK', spoken: 'I would like a drink of water, please.', icon: 'water', tone: 'noun' },
        { id: 't-bathroom', label: 'BATHROOM', spoken: 'I need to use the bathroom, please.', icon: 'caregiver', tone: 'urgent' },
        {
          id: 'tree-food',
          label: 'FOOD & WASH',
          icon: 'food',
          tone: 'noun',
          children: [
            { id: 't-tea', label: 'TEA / COFFEE', spoken: 'I would like warm tea or coffee, please.', icon: 'food', tone: 'noun' },
            { id: 't-hungry', label: 'HUNGRY / FOOD', spoken: 'I am hungry and would like something to eat.', icon: 'food', tone: 'noun' },
            { id: 't-mouth', label: 'DRY MOUTH / ICE', spoken: 'My mouth is dry. May I have ice chips or lip balm?', icon: 'water', tone: 'noun' },
            { id: 't-wash', label: 'WASH FACE / HANDS', spoken: 'I would like to wash my hands or face.', icon: 'water', tone: 'verb' }
          ]
        },
        {
          id: 'tree-room',
          label: 'REST & ROOM',
          icon: 'bed',
          tone: 'verb',
          children: [
            { id: 't-rest', label: 'TIRED / REST', spoken: 'I am tired and would like to rest.', icon: 'bed', tone: 'desc' },
            { id: 't-glasses', label: 'GLASSES / HEARING', spoken: 'I need my glasses or hearing aids, please.', icon: 'glasses', tone: 'noun' },
            {
              id: 'tree-lights',
              label: 'LIGHTS & DOOR',
              icon: 'sun',
              tone: 'verb',
              children: [
                { id: 't-dim', label: 'LIGHTS DIMMER', spoken: 'Please turn the lights down. It is too bright.', icon: 'sun', tone: 'verb' },
                { id: 't-bright', label: 'LIGHTS BRIGHTER', spoken: 'Please turn the lights on so I can see better.', icon: 'sun', tone: 'verb' },
                { id: 't-door', label: 'CLOSE DOOR', spoken: 'Please close the door or curtain for privacy.', icon: 'bed', tone: 'verb' },
                { id: 't-blanket', label: 'EXTRA BLANKET', spoken: 'Could I please have another blanket?', icon: 'bed', tone: 'noun' }
              ]
            },
            {
              id: 'tree-media',
              label: 'TV & VOLUME',
              icon: 'sound',
              tone: 'verb',
              children: [
                { id: 't-tv', label: 'TURN ON TV', spoken: 'Please turn on the television or change the channel.', icon: 'sound', tone: 'verb' },
                { id: 't-music', label: 'MUSIC / RADIO', spoken: 'I would like to listen to music or the radio.', icon: 'sound', tone: 'noun' },
                { id: 't-vol-up', label: 'VOLUME UP', spoken: 'Please turn the volume up. I cannot hear well.', icon: 'speak', tone: 'verb' },
                { id: 't-vol-down', label: 'VOLUME DOWN', spoken: 'Please turn the volume down. It is too loud.', icon: 'speak', tone: 'verb' }
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'tree-people',
      label: 'PEOPLE & TALK',
      icon: 'caregiver',
      tone: 'person',
      children: [
        { id: 't-nurse', label: 'CALL CAREGIVER', spoken: 'Please call my nurse or caregiver.', icon: 'caregiver', tone: 'person' },
        { id: 't-family', label: 'CALL FAMILY', spoken: 'Please call my family.', icon: 'caregiver', tone: 'person' },
        {
          id: 'tree-feelings',
          label: 'FEELINGS',
          icon: 'heart',
          tone: 'desc',
          children: [
            { id: 't-okay', label: 'I AM OKAY', spoken: 'I am okay right now. Do not worry.', icon: 'yes', tone: 'social' },
            { id: 't-love', label: 'I LOVE YOU', spoken: 'I love you.', icon: 'heart', tone: 'social' },
            { id: 't-anxious', label: 'FEEL ANXIOUS', spoken: 'I feel worried or anxious right now.', icon: 'heart', tone: 'desc' },
            { id: 't-frustrated', label: 'FRUSTRATED', spoken: 'I am frustrated. Please be patient with me.', icon: 'chat', tone: 'desc' }
          ]
        },
        {
          id: 'tree-convo',
          label: 'CONVERSATION',
          icon: 'chat',
          tone: 'social',
          children: [
            { id: 't-thanks', label: 'THANK YOU', spoken: 'Thank you very much.', icon: 'heart', tone: 'social' },
            { id: 't-slow', label: 'SPEAK SLOWLY', spoken: 'Please speak slowly and clearly.', icon: 'speak', tone: 'social' },
            { id: 't-repeat', label: 'PLEASE REPEAT', spoken: 'Could you please repeat that?', icon: 'chat', tone: 'social' },
            { id: 't-minute', label: 'NEED A MINUTE', spoken: 'Please give me a minute to think.', icon: 'wait', tone: 'social' }
          ]
        }
      ]
    },
    {
      id: 'tree-more',
      label: 'MY PHRASES & TOOLS',
      icon: 'chat',
      tone: 'social',
      children: [
        { id: 'tree-custom', label: 'MY PHRASES', icon: 'heart', tone: 'person', dynamicCustom: true },
        { id: 't-else', label: 'SOMETHING ELSE', spoken: 'I need something else. Please ask yes or no questions.', icon: 'chat', tone: 'social' },
        { id: 't-to-core', label: 'BUILD SENTENCE', spoken: '', icon: 'chat', tone: 'verb', action: 'switch-mode', targetMode: 'core' },
        { id: 't-to-kb', label: 'KEYBOARD', spoken: '', icon: 'sound', tone: 'desc', action: 'switch-mode', targetMode: 'keyboard' }
      ]
    }
  ]
};

export function findTreePathNodes(pathIds) {
  const trail = [COMMUNICATION_TREE];
  let curr = COMMUNICATION_TREE;
  for (const id of pathIds) {
    if (!curr || !Array.isArray(curr.children)) break;
    const next = curr.children.find((c) => c.id === id);
    if (!next) break;
    trail.push(next);
    curr = next;
  }
  return trail;
}

export const PAIN_BODY_AREAS = [
  { id: 'head', label: 'HEAD' },
  { id: 'neck', label: 'NECK / THROAT' },
  { id: 'chest', label: 'CHEST' },
  { id: 'stomach', label: 'STOMACH' },
  { id: 'upper-back', label: 'UPPER BACK' },
  { id: 'lower-back', label: 'LOWER BACK' },
  { id: 'left-arm', label: 'LEFT ARM' },
  { id: 'right-arm', label: 'RIGHT ARM' },
  { id: 'left-leg', label: 'LEFT LEG' },
  { id: 'right-leg', label: 'RIGHT LEG' },
  { id: 'hands-feet', label: 'HANDS / JOINTS' },
  { id: 'all-over', label: 'ALL OVER' }
];

// Fixed 6x4 Core Vocabulary Grid (Spatial Motor Planning — Positions Never Shift!)
export const CORE_WORDS = [
  // Row 1: People & Starters
  { id: 'cw-i', word: 'I', tone: 'person' },
  { id: 'cw-you', word: 'YOU', tone: 'person' },
  { id: 'cw-we', word: 'WE', tone: 'person' },
  { id: 'cw-my', word: 'MY', tone: 'person' },
  { id: 'cw-please', word: 'PLEASE', tone: 'social' },
  { id: 'cw-someone', word: 'SOMEONE', tone: 'person' },
  // Row 2: Core Verbs
  { id: 'cw-want', word: 'WANT', tone: 'verb' },
  { id: 'cw-need', word: 'NEED', tone: 'verb' },
  { id: 'cw-feel', word: 'FEEL', tone: 'verb' },
  { id: 'cw-hurt', word: 'HURT', tone: 'urgent' },
  { id: 'cw-help', word: 'HELP', tone: 'verb' },
  { id: 'cw-stop', word: 'STOP', tone: 'urgent' },
  // Row 3: Actions & Spatial/Control
  { id: 'cw-more', word: 'MORE', tone: 'verb' },
  { id: 'cw-not', word: 'NOT', tone: 'urgent' },
  { id: 'cw-here', word: 'HERE', tone: 'desc' },
  { id: 'cw-go', word: 'GO', tone: 'verb' },
  { id: 'cw-turn', word: 'TURN', tone: 'verb' },
  { id: 'cw-open', word: 'OPEN', tone: 'verb' },
  // Row 4: High-Frequency Descriptors & Everyday Targets
  { id: 'cw-good', word: 'GOOD', tone: 'desc' },
  { id: 'cw-bad', word: 'BAD', tone: 'desc' },
  { id: 'cw-water', word: 'WATER', tone: 'noun' },
  { id: 'cw-bathroom', word: 'BATHROOM', tone: 'noun' },
  { id: 'cw-rest', word: 'REST', tone: 'noun' },
  { id: 'cw-done', word: 'DONE', tone: 'social' }
];

// Contextual follow-up words shown in the top ribbon (never moves the fixed core grid!)
export const CORE_FOLLOWUPS = {
  DEFAULT: ['THANK YOU', 'NOW', 'LATER', 'FAMILY', 'DOCTOR'],
  I: ['WANT', 'NEED', 'FEEL', 'AM COLD', 'AM TIRED'],
  YOU: ['PLEASE', 'CAN', 'HEAR ME', 'STAY', 'THANK YOU'],
  MY: ['BACK', 'HEAD', 'GLASSES', 'PILLOW', 'FAMILY'],
  PLEASE: ['HELP ME', 'WAIT', 'WATER', 'REPEAT', 'SLOW DOWN'],
  WANT: ['WATER', 'TO REST', 'BLANKET', 'TV ON', 'FAMILY'],
  NEED: ['HELP', 'BATHROOM', 'MEDICINE', 'GLASSES', 'A MINUTE'],
  FEEL: ['TIRED', 'COLD', 'HOT', 'DIZZY', 'BETTER'],
  HURT: ['HERE', 'A LOT', 'BACK', 'CHEST', 'HEAD'],
  HELP: ['ME UP', 'ME TURN', 'PLEASE', 'NOW', 'BATHROOM'],
  STOP: ['PLEASE', 'NOW', 'THAT HURTS', 'WAIT', 'THANK YOU'],
  MORE: ['WATER', 'BLANKETS', 'TIME', 'LIGHT', 'PLEASE'],
  NOT: ['NOW', 'HUNGRY', 'COMFORTABLE', 'READY', 'SURE'],
  TURN: ['ME OVER', 'LIGHTS OFF', 'TV ON', 'VOLUME UP', 'VOLUME DOWN'],
  OPEN: ['WINDOW', 'DOOR', 'CURTAIN', 'THIS', 'PLEASE'],
  GO: ['TO BED', 'TO CHAIR', 'OUTSIDE', 'BATHROOM', 'HOME']
};

// Scanning & Direct-Touch Keyboard Layouts
export const KEYBOARD_LAYOUTS = {
  // AEIOU Vowel-Anchored Frequency Layout (5x6): Dramatically faster for row-column scanning!
  aeiou: [
    [
      { key: 'A', vowel: true }, { key: 'E', vowel: true }, { key: 'I', vowel: true },
      { key: 'O', vowel: true }, { key: 'U', vowel: true }, { key: 'SPACE', label: 'SPACE', action: 'space' }
    ],
    [
      { key: 'T' }, { key: 'N' }, { key: 'S' },
      { key: 'R' }, { key: 'H' }, { key: 'BACK', label: 'DELETE', action: 'backspace' }
    ],
    [
      { key: 'L' }, { key: 'D' }, { key: 'C' },
      { key: 'M' }, { key: 'P' }, { key: 'SPEAK', label: 'SPEAK', action: 'speak', speakBtn: true }
    ],
    [
      { key: 'F' }, { key: 'G' }, { key: 'W' },
      { key: 'Y' }, { key: 'B' }, { key: 'CLEAR', label: 'CLEAR', action: 'clear' }
    ],
    [
      { key: 'V' }, { key: 'K' }, { key: 'J' },
      { key: 'X' }, { key: 'Q' }, { key: 'Z' }
    ]
  ],
  // Familiar Large-Key QWERTY for Literate Direct-Touch Users
  qwerty: [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'].map((k) => ({ key: k, vowel: 'AEIOU'.includes(k) })),
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'].map((k) => ({ key: k, vowel: 'AEIOU'.includes(k) })),
    [
      { key: 'Z' }, { key: 'X' }, { key: 'C' }, { key: 'V' }, { key: 'B' },
      { key: 'N' }, { key: 'M' }, { key: 'BACK', label: 'DEL', action: 'backspace' }
    ],
    [
      { key: 'CLEAR', label: 'CLEAR', action: 'clear' },
      { key: 'SPACE', label: 'SPACE', action: 'space' },
      { key: '?', label: '?', char: '?' },
      { key: 'SPEAK', label: 'SPEAK', action: 'speak', speakBtn: true },
      { key: 'SHOW', label: 'SHOW BIG', action: 'show-big' }
    ]
  ]
};

// Offline Elderly-Centric English Prediction Lexicon (ordered roughly by conversational utility)
export const ENGLISH_LEXICON = [
  'I', 'PLEASE', 'THANK', 'YOU', 'WANT', 'NEED', 'HELP', 'WATER', 'PAIN', 'YES', 'NO', 'WAIT',
  'BATHROOM', 'TIRED', 'COLD', 'HOT', 'BLANKET', 'PILLOW', 'GLASSES', 'HEARING', 'MEDICINE',
  'NURSE', 'DOCTOR', 'FAMILY', 'CALL', 'PHONE', 'BED', 'CHAIR', 'REST', 'SLEEP', 'TURN', 'OVER',
  'POSITION', 'COMFORTABLE', 'UNCOMFORTABLE', 'HURT', 'HURTS', 'HEAD', 'BACK', 'CHEST', 'STOMACH',
  'NECK', 'THROAT', 'ARM', 'LEG', 'FOOT', 'HAND', 'BREATHE', 'BREATHING', 'DIZZY', 'NAUSEOUS',
  'SICK', 'ITCHY', 'DRY', 'MOUTH', 'ICE', 'TEA', 'COFFEE', 'JUICE', 'MILK', 'FOOD', 'HUNGRY',
  'FULL', 'EAT', 'DRINK', 'SWALLOW', 'DENTURES', 'TISSUE', 'WASH', 'FACE', 'HANDS', 'CLOTHES',
  'SHIRT', 'SOCKS', 'SHOES', 'SWEATER', 'LIGHTS', 'DARK', 'BRIGHT', 'WINDOW', 'DOOR', 'CURTAIN',
  'OPEN', 'CLOSE', 'VOLUME', 'LOUD', 'QUIET', 'TELEVISION', 'TV', 'MUSIC', 'RADIO', 'BOOK',
  'NEWSPAPER', 'TIME', 'DAY', 'MORNING', 'AFTERNOON', 'EVENING', 'NIGHT', 'TODAY', 'TOMORROW',
  'YESTERDAY', 'NOW', 'SOON', 'LATER', 'MINUTE', 'MOMENT', 'STOP', 'MORE', 'LESS', 'DONE',
  'FINISHED', 'READY', 'OKAY', 'GOOD', 'BETTER', 'WORSE', 'BAD', 'FINE', 'GREAT', 'LOVE',
  'HAPPY', 'SAD', 'SCARED', 'WORRIED', 'ANXIOUS', 'FRUSTRATED', 'ANGRY', 'SORRY', 'EXCUSE',
  'SPEAK', 'SLOWLY', 'LOUDER', 'REPEAT', 'LISTEN', 'HEAR', 'SEE', 'LOOK', 'SHOW', 'TELL', 'ASK',
  'KNOW', 'THINK', 'REMEMBER', 'FORGOT', 'UNDERSTAND', 'MEAN', 'WRONG', 'RIGHT', 'LEFT', 'UP',
  'DOWN', 'HIGHER', 'LOWER', 'HERE', 'THERE', 'WHERE', 'WHAT', 'WHEN', 'WHO', 'WHY', 'HOW',
  'CAN', 'COULD', 'WOULD', 'WILL', 'MAY', 'HAVE', 'HAS', 'HAD', 'AM', 'IS', 'ARE', 'WAS', 'WERE',
  'BE', 'BEEN', 'DO', 'DOES', 'DID', 'NOT', 'DONT', 'CANNOT', 'CANT', 'WONT', 'MY', 'YOUR', 'OUR',
  'THEIR', 'HIS', 'HER', 'ME', 'US', 'THEM', 'WE', 'THEY', 'HE', 'SHE', 'IT', 'THIS', 'THAT',
  'THESE', 'THOSE', 'SOME', 'ANY', 'ALL', 'MANY', 'MUCH', 'VERY', 'TOO', 'JUST', 'ONLY', 'ALSO',
  'AND', 'OR', 'BUT', 'IF', 'BECAUSE', 'WITH', 'WITHOUT', 'FOR', 'FROM', 'TO', 'IN', 'ON', 'AT',
  'BY', 'ABOUT', 'OUT', 'OFF', 'AGAIN', 'STILL', 'ALREADY', 'ALWAYS', 'NEVER', 'SOMETIMES',
  'DAUGHTER', 'SON', 'WIFE', 'HUSBAND', 'SPOUSE', 'SISTER', 'BROTHER', 'FRIEND', 'GRANDCHILD',
  'CAREGIVER', 'AIDE', 'THERAPIST', 'HOME', 'HOSPITAL', 'ROOM', 'OUTSIDE', 'WALK', 'SIT', 'STAND',
  'MOVE', 'LIFT', 'HOLD', 'GIVE', 'TAKE', 'BRING', 'GET', 'PUT', 'CHECK', 'FIX', 'ADJUST', 'STAY',
  'COME', 'GO', 'LEAVE', 'WAIT', 'CHANGE', 'CLEAN', 'FRESH', 'WARM', 'COOL', 'SOFT', 'HARD',
  'HEAVY', 'LIGHT', 'TIGHT', 'LOOSE', 'WET', 'SWEATING', 'SHIVERING', 'COUGH', 'CRAMP', 'NUMB',
  'STIFF', 'WEAK', 'STRONG', 'AWAKE', 'SLEEPY', 'BORED', 'LONELY', 'THANKFUL', 'GRATEFUL',
  'WELCOME', 'HELLO', 'HI', 'GOODBYE', 'BYE', 'PLEASED', 'APPRECIATE', 'PATIENT', 'GENTLE',
  'CAREFUL', 'EASY', 'SLOW', 'FAST', 'QUICK', 'QUIETLY', 'BATTERY', 'CHARGER', 'REMOTE', 'PEN',
  'PAPER', 'WATCH', 'CLOCK', 'CALENDAR', 'WEATHER', 'SUN', 'RAIN', 'DOG', 'CAT', 'PET', 'GARDEN',
  'CHURCH', 'PRAY', 'READ', 'WRITE', 'SPELL', 'MESSAGE', 'EMAIL', 'TEXT', 'PHOTO', 'PICTURES',
  'APPOINTMENT', 'SCHEDULE', 'BREAKFAST', 'LUNCH', 'DINNER', 'SNACK', 'SOUP', 'TOAST', 'FRUIT',
  'OATMEAL', 'WATER', 'STRAW', 'CUP', 'SPOON', 'NAPKIN', 'TOWEL', 'LOTION', 'LIP', 'BALM',
  'OXYGEN', 'INHALER', 'BLOOD', 'PRESSURE', 'SUGAR', 'PILL', 'PILLS', 'DROPS', 'EYEDROPS',
  'CREAM', 'BANDAGE', 'WHEELCHAIR', 'WALKER', 'CANE', 'BRACE', 'CUSHION', 'MATTRESS', 'RAIL'
];

export function predictWords(currentText, recentWords = [], limit = 4) {
  const trimmed = currentText || '';
  const trailingSpace = /\s$/.test(trimmed);
  const words = trimmed.trim().split(/\s+/).filter(Boolean);

  // If starting a new word, suggest high-value sentence starters or context continuations
  if (words.length === 0) {
    return ['I', 'PLEASE', 'NEED', 'THANK YOU'].slice(0, limit);
  }

  if (trailingSpace) {
    const lastWord = words[words.length - 1].toUpperCase();
    const follow = CORE_FOLLOWUPS[lastWord];
    if (follow && follow.length > 0) {
      return follow.slice(0, limit);
    }
    return ['PLEASE', 'NOW', 'WATER', 'HELP'].slice(0, limit);
  }

  const prefix = words[words.length - 1].toUpperCase();
  const seen = new Set();
  const results = [];

  // Prioritize recently used personal words first, then curated elderly lexicon
  const merged = [...recentWords.map((w) => w.toUpperCase()), ...ENGLISH_LEXICON];
  for (const word of merged) {
    if (word.startsWith(prefix) && word !== prefix && !seen.has(word)) {
      seen.add(word);
      results.push(word);
      if (results.length >= limit) break;
    }
  }

  // Fill remaining slots with exact match or fallback starters
  if (results.length < limit) {
    for (const fallback of ['PLEASE', 'WATER', 'HELP', 'THANK YOU']) {
      if (!seen.has(fallback)) {
        seen.add(fallback);
        results.push(fallback);
        if (results.length >= limit) break;
      }
    }
  }

  return results;
}
