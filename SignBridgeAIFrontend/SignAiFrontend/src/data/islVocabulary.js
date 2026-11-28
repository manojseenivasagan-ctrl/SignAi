/**
 * Scoped MVP Indian Sign Language (ISL) vocabulary for Sign-to-Speech
 * and Speech-to-Sign demonstrations in English and Tamil, including
 * everyday and healthcare scenarios.
 */
export const MVP_ISL_SIGNS = [
  {
    id: 'hello',
    gloss: 'HELLO',
    english: 'Hello',
    tamil: 'வணக்கம்',
    gestureHint: 'Open palm raised near forehead/shoulder in a friendly wave.',
    handPose: 'wave',
    keywords: ['hello', 'hi', 'hey', 'vanakkam', 'வணக்கம்', 'namaste'],
  },
  {
    id: 'medical_help',
    gloss: 'MEDICAL_HELP',
    english: 'I need medical help.',
    tamil: 'எனக்கு மருத்துவ உதவி வேண்டும்.',
    gestureHint: 'Tap wrist with two fingers (medical) then lift fist on open palm (help).',
    handPose: 'lift_support',
    keywords: ['medical help', 'doctor', 'hospital', 'emergency', 'மருத்துவ உதவி'],
  },
  {
    id: 'medicine',
    gloss: 'MEDICINE',
    english: 'Can I get this medicine?',
    tamil: 'இந்த மருந்து கிடைக்குமா?',
    gestureHint: 'Middle finger circles gently against open palm (medicine) with questioning brow.',
    handPose: 'chest_circle',
    keywords: ['medicine', 'tablet', 'pharmacy', 'drug', 'மருந்து'],
  },
  {
    id: 'headache',
    gloss: 'HEADACHE',
    english: 'I have a headache.',
    tamil: 'எனக்கு தலைவலி உள்ளது.',
    gestureHint: 'Tap forehead gently with curved fingers indicating pain.',
    handPose: 'water_chin',
    keywords: ['headache', 'head pain', 'pain', 'தலைவலி'],
  },
  {
    id: 'thank_you',
    gloss: 'THANK_YOU',
    english: 'Thank you',
    tamil: 'நன்றி',
    gestureHint: 'Flat hand touches chin and moves forward smoothly.',
    handPose: 'chin_forward',
    keywords: ['thank you', 'thanks', 'nandri', 'நன்றி'],
  },
  {
    id: 'help',
    gloss: 'HELP',
    english: 'I need help',
    tamil: 'எனக்கு உதவி வேண்டும்',
    gestureHint: 'Closed fist resting on open palm, lifted upward together.',
    handPose: 'lift_support',
    keywords: ['help', 'need help', 'assist', 'uthavi', 'உதவி'],
  },
  {
    id: 'water',
    gloss: 'WATER',
    english: 'Water, please',
    tamil: 'தண்ணீர் வேண்டும்',
    gestureHint: 'Three fingers forming W tapped lightly near the chin.',
    handPose: 'water_chin',
    keywords: ['water', 'drink', 'thanneer', 'தண்ணீர்'],
  },
  {
    id: 'yes',
    gloss: 'YES',
    english: 'Yes',
    tamil: 'ஆம்',
    gestureHint: 'Closed fist nodding forward gently like a head nod.',
    handPose: 'nod_fist',
    keywords: ['yes', 'yeah', 'ok', 'okay', 'aam', 'ஆம்'],
  },
  {
    id: 'no',
    gloss: 'NO',
    english: 'No',
    tamil: 'இல்லை',
    gestureHint: 'Index and middle finger closing against thumb.',
    handPose: 'pinch_close',
    keywords: ['no', 'nope', 'illai', 'இல்லை'],
  },
  {
    id: 'please',
    gloss: 'PLEASE',
    english: 'Please',
    tamil: 'தயவுசெய்து',
    gestureHint: 'Open palm making a gentle circle over the chest.',
    handPose: 'chest_circle',
    keywords: ['please', 'kindly', 'thayavu', 'தயவுசெய்து'],
  },
  {
    id: 'sorry',
    gloss: 'SORRY',
    english: 'Sorry',
    tamil: 'மன்னிக்கவும்',
    gestureHint: 'Closed fist moving in a gentle circle over the chest.',
    handPose: 'chest_circle',
    keywords: ['sorry', 'apologies', 'excuse me', 'mannikkavum', 'மன்னிக்கவும்'],
  },
];

export function getSignPhraseForLanguage(sign, languageName = 'English') {
  if (!sign) return '';
  if (String(languageName).toLowerCase() === 'tamil') {
    return sign.tamil;
  }
  return sign.english;
}

/**
 * Maps recognized speech or typed text into a sequence of supported ISL signs.
 */
export function mapTextToIslSequence(inputText) {
  const normalized = String(inputText || '').trim().toLowerCase();
  if (!normalized) {
    return { matchedSigns: [], recognized: false };
  }

  const matched = [];
  const usedIds = new Set();

  for (const sign of MVP_ISL_SIGNS) {
    for (const keyword of sign.keywords) {
      if (normalized.includes(keyword) && !usedIds.has(sign.id)) {
        matched.push(sign);
        usedIds.add(sign.id);
        break;
      }
    }
  }

  return {
    matchedSigns: matched,
    recognized: matched.length > 0,
  };
}
