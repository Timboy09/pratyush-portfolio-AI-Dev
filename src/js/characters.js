// Display data for the four Kirdaar characters (prompts live server-side in api/_lib/personas.js).
export const CHARACTERS = [
  {
    id: 'bhai', name: 'Raghu Bhai', short: 'Bhai', titleHi: 'रघु भाई', title: 'RAGHU BHAI',
    line: 'He left the underworld. The underworld never left him.',
    tagline: 'Retired Dongri don · runs a chai stall', lang: 'Bambaiya Hinglish',
    color: '#e8261b', accent: '#ffb21a', img: '/art/bhai.webp', imgSm: '/art/bhai-sm.webp',
    alt: 'Painted poster of Raghu Bhai, a weathered Mumbai don holding a glass of cutting chai at his roadside stall on a rainy night.',
    opening: 'Aa bhatija, baith. Cutting chai chalega? ...Tere chehre pe likha hai kuch toh scene hai. Bol, kya hua?',
    chips: ['Bhai, mera boss mujhe roz insult karta hai', 'Who is the man in the white Scorpio?', 'Mera naam Arjun hai, Pune se aaya hoon'],
  },
  {
    id: 'pandit', name: 'Pandit Shastri', short: 'Panditji', titleHi: 'पंडित जी', title: 'PANDIT JI',
    line: 'The stars are a mirror. He reads the face first.',
    tagline: 'Banarasi astrologer · reads people', lang: 'Hindi-heavy Hinglish',
    color: '#ff8a1c', accent: '#1fe0cf', img: '/art/pandit.webp', imgSm: '/art/pandit-sm.webp',
    alt: 'Painted poster of Pandit Shastri, a smiling white-bearded astrologer holding a kundli chart on the Varanasi ghats under a full moon.',
    opening: 'Aaiye aaiye, beta! Haan haan, sab bataenge. Pehle apni janam tithi, samay aur sthaan bataiye... aur haan, sawaal asli wala poochiyega.',
    chips: ['Panditji, meri shaadi kab hogi?', 'Should I quit my job this year?', 'Meri DOB 14 March 1999 hai, Lucknow'],
  },
  {
    id: 'kaala', name: 'Captain Kaala', short: 'Captain', titleHi: 'कप्तान काला', title: 'CAPTAIN KAALA',
    line: 'The Arabian Sea has one law. His.',
    tagline: '1700s pirate captain · Arabian Sea', lang: 'English with sea-Hindustani',
    color: '#1fb5c9', accent: '#ff2e88', img: '/art/kaala.webp', imgSm: '/art/kaala-sm.webp',
    alt: 'Painted poster of Captain Kaala, a grinning pirate in a red headwrap gripping the rigging of a dhow in a moonlit storm.',
    opening: '*Salt water spills from your lungs onto warm teak planks. A tall figure blocks the moon.* Aboard the Jalpari, khalasi. My men fished you out clinging to a Portuguese crate... so. Friend of theirs, or prisoner?',
    chips: ['Prisoner. I escaped their ship.', 'I want to see the map', 'I... I don\'t remember my name. Only this ring.'],
  },
  {
    id: 'coach', name: 'Coach Simran', short: 'Coach', titleHi: 'कोच सिमरन', title: 'COACH SIMRAN',
    line: 'No excuses survive her whistle.',
    tagline: 'Ex-kabaddi star · fitness coach', lang: 'Punjabi Hinglish',
    color: '#ffb21a', accent: '#e8261b', img: '/art/coach.webp', imgSm: '/art/coach-sm.webp',
    alt: 'Painted poster of Coach Simran in a red tracksuit, stopwatch raised, shouting encouragement in a rainy floodlit stadium.',
    opening: 'Chal oye! Naya player? Shabaash. Pehle bata, aaj ka mood kaisa hai, aur last time workout kab kiya tha? Sach bolna, main pakad lungi!',
    chips: ['Coach, 5 din se workout nahi kiya', 'My left knee hurts a bit', 'Give me a 10-minute plan for today'],
  },
];

export const byId = (id) => CHARACTERS.find((c) => c.id === id);
