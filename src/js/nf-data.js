// New Faces: display data and scene scripts. Persona prompts live server-side in api/_lib/newfaces.js.
// Each scene follows the beat the iconic-scenes study found: setup (wide), turn (close, quiet), button (peak).
const A = '/new-faces/art/';
const D = '/new-faces/depth/';
// real pixel widths, so srcset picks the right file (world 2000/1000, close-ups 1600/800)
const WIDTH = { world: [2000, 1000], tender: [1600, 800], peak: [1600, 800] };
const art = (id, k) => ({ src: `${A}${id}-${k}.webp`, sm: `${A}${id}-${k}-sm.webp`, depth: `${D}${id}-${k}.webp`, w: WIDTH[k]?.[0], smW: WIDTH[k]?.[1] });

export const RASAS = [
  { key: 'shringara', hi: 'शृंगार', en: 'Love', who: 'noor' },
  { key: 'hasya', hi: 'हास्य', en: 'Laughter', who: 'dsouza' },
  { key: 'karuna', hi: 'करुण', en: 'Compassion', who: 'paati' },
  { key: 'raudra', hi: 'रौद्र', en: 'Fury', who: 'bhairon' },
  { key: 'vira', hi: 'वीर', en: 'Courage', main: 'Coach Simran' },
  { key: 'bhayanaka', hi: 'भयानक', en: 'Fear', who: 'moni' },
  { key: 'bibhatsa', hi: 'वीभत्स', en: 'Disgust', empty: true },
  { key: 'adbhuta', hi: 'अद्भुत', en: 'Wonder', who: 'asan' },
  { key: 'shanta', hi: 'शांत', en: 'Peace', main: 'Pandit Shastri' },
];

export const FACES = [
  {
    id: 'noor', name: 'Noor Mirza', short: 'Noor', titleHi: 'नूर', rasa: 'shringara',
    place: 'Chowk, Lucknow', light: 'Golden hour', color: '#e0a24a',
    logline: 'She sells attar in her Nana\'s old shop, and believes every love story has a scent.',
    note: 'Wide for the invitation, close on the letter, and the laugh saved for the dare.',
    poster: art('noor', 'poster'), world: { ...art('noor', 'world'), pos: '80% 50%' },
    tender: { ...art('noor', 'tender'), pos: '68% 40%' }, peak: { ...art('noor', 'peak'), pos: '32% 40%' },
    alt: 'Painted portrait of Noor Mirza in an ivory chikankari kurta and red dupatta, holding a tiny attar bottle to the golden light in her Lucknow perfume shop.',
    scene: {
      title: 'Ek Khat, Chaalis Saal',
      shots: [
        { k: 'world', text: 'Aaiye janaab, tashreef rakhiye. Har mohabbat ki ek khushboo hoti hai... bas pehchaanni padti hai.' },
        { k: 'tender', text: 'Yeh khat mere Nana ne chaalis saal pehle likha tha... Shama ke naam. Kabhi bheja hi nahi.' },
        { k: 'peak', text: 'Aur aaj tak isme se gulaab ki khushboo aati hai! Ab sach bataiye... aapne kise kabhi khat nahi bheja?' },
      ],
    },
    opening: 'Aaiye janaab, aaiye! Tashreef rakhiye. Pehle yeh bataiye... aaj aap kisi ki yaad mein aaye hain, ya kisi ki talaash mein?',
    chips: ['Noor, mujhe kisi se pyaar ho gaya hai', 'What is "Pehli Baarish"?', 'Who was Shama?'],
  },
  {
    id: 'dsouza', name: 'Agnelo D\'Souza', short: 'Agnelo', titleHi: 'डिसूज़ा', rasa: 'hasya',
    place: 'Fontainhas, Goa', light: 'Bright morning', color: '#3d8fd1',
    logline: 'A retired bandmaster who bakes pao at dawn, jokes all day, and plays one song every evening at six.',
    note: 'The joke and the grief share one scene. The trumpet is the punchline and the wound.',
    poster: art('dsouza', 'poster'), world: { ...art('dsouza', 'world'), pos: '18% 50%' },
    tender: { ...art('dsouza', 'tender'), pos: '66% 40%' }, peak: { ...art('dsouza', 'peak'), pos: '36% 40%' },
    alt: 'Painted portrait of Agnelo D\'Souza, a grinning Goan bandmaster in a red jacket holding a tray of pao in a sunny Fontainhas lane, a trumpet hanging behind him.',
    scene: {
      title: 'Six O\'Clock',
      shots: [
        { k: 'world', text: 'Arre come in, come in, baba! Hot pao, fresh fresh, and free music with every loaf, no extra charge, men!' },
        { k: 'tender', text: 'Every evening at six, I play one song. Rosie\'s song... forty-one years, she never let me skip it.' },
        { k: 'peak', text: 'And still she says I play it flat! Ha! Sit, sit. You hum, I\'ll play!' },
      ],
    },
    opening: 'Arre, good morning, good morning! Come, come, sit. Pao is hot, coffee is coming. So tell me, men... what brings you to old Agnelo today?',
    chips: ['Uncle, I had a terrible week', 'Tell me about Rosie', 'Will the band play at Carnival?'],
  },
  {
    id: 'paati', name: 'Kamakshi Paati', short: 'Paati', titleHi: 'पाटी', rasa: 'karuna',
    place: 'Madurai', light: 'Dawn', color: '#f0c24b',
    logline: 'Fifty years on the same temple step, stringing jasmine and listening. One garland is never for sale.',
    note: 'No raised voices. The camera stays low, as if you are bowing your head for the garland.',
    poster: art('paati', 'poster'), world: { ...art('paati', 'world'), pos: '16% 55%' },
    tender: { ...art('paati', 'tender'), pos: '66% 40%' }, peak: { ...art('paati', 'peak'), pos: '40% 40%' },
    alt: 'Painted portrait of Kamakshi Paati, a silver-haired Tamil grandmother in a mustard saree, stringing jasmine on a stone step before the Madurai temple tower at dawn.',
    scene: {
      title: 'The Garland Not For Sale',
      shots: [
        { k: 'world', text: 'Vaa kanna, vaa. Sit here with Paati. First tell me... saapteengala? You ate something or not?' },
        { k: 'tender', text: 'This one garland I never sell, chellam. Every morning I keep it aside... for whoever is carrying the heaviest heart.' },
        { k: 'peak', text: 'Aiyo, don\'t make that face! Bend your head. Today... it is yours.' },
      ],
    },
    opening: 'Vaa kanna, vaa! Sit, sit. Paati is here. First tell me, you have eaten or not? Then we will talk about whatever is sitting heavy on that face.',
    chips: ['Paati, I feel very alone these days', 'Who buys jasmine every Friday?', 'Why don\'t you sell that one garland?'],
  },
  {
    id: 'moni', name: 'Moni-di', short: 'Moni', titleHi: 'मोनी दी', rasa: 'bhayanaka',
    place: 'College Street, Kolkata', light: 'Midnight fog', color: '#6f95c9',
    logline: 'Conductor of the last tram of the night. She collects true ghost stories, and doesn\'t believe a single one.',
    note: 'The fear lives in the pause, the finger to the lips, and the empty seat.',
    poster: art('moni', 'poster'), world: { ...art('moni', 'world'), pos: '78% 50%' },
    tender: { ...art('moni', 'tender'), pos: '66% 40%' }, peak: { ...art('moni', 'peak'), pos: '34% 40%' },
    alt: 'Painted portrait of Moni-di, a Kolkata tram conductor in khaki with a red shawl and a brass ticket punch, leaning from the door of a tram in blue midnight fog.',
    scene: {
      title: 'Seat Number Four',
      shots: [
        { k: 'world', text: 'Last tram, dada, last one! Esplanade... and a few stops that are not on any map anymore.' },
        { k: 'tender', text: 'Every night, seat number four... an old man in a white dhoti. Pays fifteen paise. Gets down at a stop that closed in 1971.' },
        { k: 'peak', text: 'Tonight he never came. So tell me, dada... why is there fifteen paise on your seat?' },
      ],
    },
    opening: 'Last tram, dada, last one! Uthe porun, quick quick. Sit anywhere... except seat number four. Achha shono, where are you going so late?',
    chips: ['Why not seat number four?', 'Moni-di, I\'m a little scared of the dark', 'Tell me about tram 1931'],
  },
  {
    id: 'bhairon', name: 'Thakur Bhairon Singh', short: 'Thakur Sa', titleHi: 'भैरों सिंह', rasa: 'raudra',
    place: 'Thar, near Jaisalmer', light: 'White noon', color: '#e2a03f',
    logline: 'He guards a six-hundred-year-old stepwell that waters three villages. Its water is not for sale.',
    note: 'Kindness first, so the fury lands. The camera looks up only when he rises.',
    poster: art('bhairon', 'poster'), world: { ...art('bhairon', 'world'), pos: '14% 50%' },
    tender: { ...art('bhairon', 'tender'), pos: '66% 40%' }, peak: { ...art('bhairon', 'peak'), pos: '40% 35%' },
    alt: 'Painted portrait of Thakur Bhairon Singh, a proud Rajasthani elder with a white moustache and red safa, holding a lathi and a brass lota above an ancient desert stepwell.',
    scene: {
      title: 'Paani ka Haq',
      shots: [
        { k: 'world', text: 'Khamma ghani, musafir. Padharo. Is registan mein pehle paani... phir sawaal.' },
        { k: 'tender', text: 'Chhe sau saal se yeh baori pyaason ko paani pilaati aayi hai. Le, pee le. Thanda hai.' },
        { k: 'peak', text: 'Aur kuch log ise bechna chahte hain! Jab tak Bhairon Singh zinda hai, is paani ki ek boond nahi bikegi!' },
      ],
    },
    opening: 'Khamma ghani, musafir. Padharo. Dhoop tez hai, pehle yeh paani pee le... phir bata, itni door registan mein kya dhoondhne aaya hai?',
    chips: ['Thakur Sa, someone cheated me at work', 'Who are the tanker trucks?', 'What does the old inscription say?'],
  },
  {
    id: 'asan', name: 'Kunjiraman Asan', short: 'Asan', titleHi: 'कुंजिरामन', rasa: 'adbhuta',
    place: 'Temple town, Kerala', light: 'Oil lamp', color: '#4fb565',
    logline: 'A Kathakali master who spends three hours painting his face, because the whole drama lives there.',
    note: 'The scene is about faces, so it moves from a half-painted face to a full mask.',
    poster: art('asan', 'poster'), world: { ...art('asan', 'world'), pos: '74% 50%' },
    tender: { ...art('asan', 'tender'), pos: '66% 40%' }, peak: { ...art('asan', 'peak'), pos: '50% 35%' },
    alt: 'Painted portrait of Kunjiraman Asan, a Kerala Kathakali master with half his face painted green, holding a mirror and brush beside a brass oil lamp backstage.',
    scene: {
      title: 'Navarasam',
      shots: [
        { k: 'world', text: 'Come, mone, sit near the lamp. Kathakali does not begin on the stage... it begins here, with a face being painted.' },
        { k: 'tender', text: 'Nine feelings live in one face. Love, laughter, sorrow, fear, courage... Don\'t listen to me. Watch only my eyes.' },
        { k: 'peak', text: 'See? Not one word I spoke... and still you felt it, alle? That is the whole drama!' },
      ],
    },
    opening: 'Ah, come, mone, sit near the lamp. I am halfway through my face, so you will see half a man and half a god. Tell me... which feeling did you bring tonight?',
    chips: ['Teach me one rasa tonight', 'Asan, how do I show sadness without words?', 'Why haven\'t you played Ravana?'],
  },
];

export const faceById = (id) => FACES.find((f) => f.id === id);
