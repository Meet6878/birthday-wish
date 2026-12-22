// Longer demo text for the test variants (demo-variants.js). Made up, like the
// rest of the demo. Lengths are exact on purpose: each reason is 140 characters
// and the long letter is 2,000, the limits in docs/PRD.md, so the tests run
// against the longest content a wish can have.

export const LONG_REASONS = [
  "You remember the small things everyone else forgets: birthdays, allergies, the name of a friend's cat, and who drinks tea without any sugar.",
  "When the power went out during the storm, you lit four candles, found an old board game and somehow turned a dark evening into the best one.",
  "You text back the long, careful answer when anybody else would send a thumbs up, and you always ask the next question: the one that matters.",
  "You walk everywhere like you are late for something wonderful, then stop in the middle of the road because the light on a wall looks lovely.",
  "You learned to cook your grandmother's dal from a voice note, burned it twice, and still invited six people over for the third, perfect try.",
  "You keep a pen in every bag and a spare charger for strangers, and you have never once made anyone feel foolish for asking to borrow either.",
  "You cheer for the underdog in every film, every match and every argument, even when you secretly agree with the rest of us. Especially then.",
  "You can fall asleep on any train in under a minute, yet you wake up exactly one stop before ours, as if the city itself whispered your name.",
  "You say thank you to every driver, watchman and waiter by name, and somehow they all remember you the next time, and smile before you speak.",
  "You make plans feel possible. Say something out loud near you and it is on a list, then on a calendar, then suddenly we're already doing it!",
];

export const LONG_LETTER = [
  "I started writing this in March, on the back of a bus ticket, and I have been adding to it ever since. Some of it is silly. All of it is true.",
  "",
  "The first thing I noticed about you was not your laugh, although everyone says that. It was the way you held the door for a man carrying too many boxes, then helped him take two of them up three floors, still talking to me the whole time as if this was a normal part of a conversation.",
  "",
  "Since then I have kept a quiet list. You hum when you are thinking. You read the last page of a book first and call it research. You can find the one good street-food stall in any neighbourhood within twelve minutes, and you are never wrong about the chutney. You remember what people were worried about last month and ask them how it went.",
  "",
  "This year was not easy for either of us. There were weeks when the trains were late, the rent was due and nothing went the way we planned. You still found something to look forward to every single day, even if it was only a new pen or the first mango of the season, and you made me look for mine.",
  "",
  "I also learned that you cannot be hurried in a bookshop, that you always choose the window seat and then give it away, and that you believe every problem looks smaller after a plate of hot pakoras. I tested that last one more than once this monsoon. You were right every time, which is annoying.",
  "",
  "I wanted to give you something that was not a thing. A night, maybe. Midnight, the photos we took without thinking, a few lanterns, and this letter, which you can read as slowly as you like.",
  "",
  "So here is what I hope for you. I hope this year is gentle. I hope you sleep well and wake up curious. I hope every train is on time when you are in a hurry and late when you are running for it. I hope the people you love keep showing up, and that you let them.",
  "",
  "And I hope that when the sun comes up in a few minutes, you know that someone stayed up all night thinking about how lucky the world is that you were born.",
  "",
  "Happy birthday, Anu.",
].join("\n");

export const SHORT_LETTER = "Happy birthday.\nSee you at sunrise.";

// The Hindi variant: captions in the order of DEMO_PHOTOS, reasons and a letter.
export const HINDI = {
  gateLine: "कुछ रातें जागने लायक होती हैं।",
  captions: [
    "तुम्हारी फुलझड़ी, आस्तीन जलने से ठीक पहले",
    "वो कैफ़े जहाँ सबको तुम्हारा ऑर्डर याद है",
    "इस मौसम के पहले ट्यूलिप",
    "दो कुर्सियाँ, एक लंबी शाम",
    "रोशनी वाली वो गली, धीरे-धीरे घर लौटते हुए",
    "हमेशा की तरह, सबसे आगे भागती हुई",
    "रविवार, चाय, कोई प्लान नहीं",
    "छत से दिवाली",
  ],
  reasons: [
    "तुम पंचलाइन से पहले ही अपने चुटकुले पर हँस देती हो, और हर बार वही सबसे मज़ेदार होता है।",
    "स्टेशन से तुम्हारे गेट तक हर गली के कुत्ते का नाम तुम्हें याद है।",
    "तुम बेकार से गानों को भी एक अच्छा फ़ैसला बना देती हो।",
    "आख़िरी निवाला तुम हमेशा बगल वाले के लिए बचा कर रखती हो।",
    "तुमने आज तक कोई अच्छा सूर्यास्त बिना फ़ोटो लिए जाने नहीं दिया।",
  ],
  letter: [
    "समझ नहीं आ रहा था कि ये कैसे कहूँ, तो मैंने तुम्हारे लिए एक रात बना दी।",
    "",
    "मेरे मन में एक छोटी-सी लिस्ट है: काम करते वक़्त तुम्हारा गुनगुनाना, ये जान लेना कि कौन-सा ऑटो वाला हाँ कहेगा, और तुम्हारा \"बस एक मिनट\", जो बीस मिनट होता है।",
    "",
    "इनमें से कुछ भी बड़ा नहीं है। पर इन सबने ये साल बेहतर बना दिया।",
    "",
    "आज आधी रात को मैं चाहता था कि तुम्हारे पास कुछ ऐसा हो जो सिर्फ़ तुम्हारा हो।",
    "",
    "उम्मीद है ये साल तुम पर मेहरबान रहे।",
  ].join("\n"),
  finalMessage: "ये साल इस सुबह जितना उजला हो।",
};
