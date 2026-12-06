/* Sermon Notes Hub – demo / test data.
 * Loaded on first visit (or when "Reset demo data" is pressed in the dashboard).
 * Test logins:
 *   Admin  : admin@church.test   / admin123
 *   Pastor : pastor@church.test  / pastor123
 *   Pastor : ruth@church.test    / pastor123
 */
window.SN_SEED = function () {
  const users = [
    { id: 'uadmin', name: 'Site Administrator', email: 'admin@church.test', password: 'admin123', role: 'admin', church: 'Grace Community Church', createdAt: '2026-10-01' },
    { id: 'upastor1', name: 'Pastor James Miller', email: 'pastor@church.test', password: 'pastor123', role: 'pastor', church: 'Grace Community Church', createdAt: '2026-10-02' },
    { id: 'upastor2', name: 'Pastor Ruth Daniels', email: 'ruth@church.test', password: 'pastor123', role: 'pastor', church: 'Grace Community Church', createdAt: '2026-10-05' }
  ];

  const sermons = [
    {
      id: 'sfaith01', pastorId: 'upastor1', published: true,
      title: 'Faith That Moves Forward', topic: 'Faith', series: 'Foundations', date: '2026-11-08',
      mainText: 'Hebrews 11:1-6',
      summary: 'Faith is not a feeling we wait for; it is a confident trust in God that gets up and walks. Hebrews 11 shows ordinary people who believed God’s promises and acted on them before they could see the outcome.',
      points: [
        { title: 'Faith is confident trust in God’s promises', verse: 'Hebrews 11:1', explanation: 'Biblical faith is not wishful thinking. It is assurance grounded in the character of the God who makes the promise. We are certain about what we cannot yet see because we know who said it.' },
        { title: 'Faith pleases God', verse: 'Hebrews 11:6', explanation: 'We come to God believing that He exists and that He rewards those who earnestly seek Him. Faith is the posture that honors God as trustworthy.' },
        { title: 'Faith acts in obedience', verse: 'James 2:17', explanation: 'Abraham went out not knowing where he was going. Living faith always shows itself in steps of obedience, even small ones.' },
        { title: 'Faith grows by hearing God’s Word', verse: 'Romans 10:17', explanation: 'Faith is not manufactured by effort; it is fed by listening to what God has said. Regular time in Scripture strengthens trust.' }
      ],
      extraVerses: ['Genesis 12:1-4', '2 Corinthians 5:7', 'Mark 9:24'],
      background: 'Hebrews was written to Jewish Christians who were tempted to drift back under pressure and persecution. Chapter 11, often called the “Hall of Faith,” walks through the Old Testament story — Abel, Enoch, Noah, Abraham, Sarah, Moses — to show that God’s people have always lived by trusting His promises. The word translated “assurance” (Greek hypostasis) carries the idea of a title deed: something that guarantees what is not yet in hand.',
      application: 'Identify one area where you have been waiting to “feel ready.” Take one concrete step of obedience this week and write it down below.',
      prayer: '',
      links: [{ label: 'BibleProject: Hebrews overview', url: 'https://bibleproject.com/explore/video/hebrews/' }],
      quiz: [
        { q: 'According to Hebrews 11:6, without faith it is impossible to ___ God.', options: ['please', 'see', 'know', 'find'], answer: 0 }
      ],
      createdAt: '2026-11-05'
    },
    {
      id: 'sforgv02', pastorId: 'upastor1', published: true,
      title: 'The Power of Forgiveness', topic: 'Forgiveness', series: 'Kingdom Living', date: '2026-11-15',
      mainText: 'Matthew 18:21-35',
      summary: 'Peter asked how many times he had to forgive. Jesus answered with a story about a servant forgiven an unpayable debt who refused to forgive a small one. Those who know how much they have been forgiven become people who forgive.',
      points: [
        { title: 'We have been forgiven much', verse: 'Colossians 3:13', explanation: 'Our forgiveness of others flows from the far greater forgiveness we have received in Christ. Remembering grace softens hard hearts.' },
        { title: 'Forgiveness has no limit', verse: 'Matthew 18:22', explanation: 'Jesus’ answer of “seventy-seven times” is not a new quota to count toward. It means forgiveness is a lifestyle, not a limited allowance.' },
        { title: 'Unforgiveness imprisons the heart', verse: 'Matthew 18:34-35', explanation: 'The unforgiving servant ends up in prison. Bitterness promises protection but delivers bondage.' },
        { title: 'Forgiveness reflects the gospel', verse: 'Ephesians 4:32', explanation: 'When we forgive, we display to the world what God has done for us. It is one of the clearest pictures of the gospel.' }
      ],
      extraVerses: ['Psalm 103:12', 'Luke 23:34', 'Romans 12:17-21'],
      background: 'In first-century Jewish teaching, forgiving someone three times was considered generous. Peter’s offer of seven seemed lavish. The first servant’s debt of “ten thousand talents” would have been roughly 200,000 years of wages for a laborer — a deliberately impossible amount. Forgiveness does not mean excusing sin, pretending it didn’t hurt, or always restoring trust immediately; it means releasing the debt to God.',
      application: 'Is there someone you are still “making pay”? Pray for them by name this week and ask God for the grace to release the debt.',
      prayer: '',
      links: [],
      quiz: [
        { q: 'How many times did Jesus tell Peter to forgive?', options: ['Seventy-seven times', 'Seven times', 'Three times', 'Once'], answer: 0 }
      ],
      createdAt: '2026-11-12'
    },
    {
      id: 'ssalt003', pastorId: 'upastor2', published: true,
      title: 'Living as Salt and Light', topic: 'Christian Witness', series: 'Kingdom Living', date: '2026-11-22',
      mainText: 'Matthew 5:13-16',
      summary: 'Jesus does not tell His followers to try to become salt and light — He says they already are. The question is whether our lives preserve, flavor and illuminate the places God has put us.',
      points: [
        { title: 'Salt preserves and adds flavor', verse: 'Matthew 5:13', explanation: 'In the ancient world salt kept food from decay and made it taste better. Christians slow moral decay and bring goodness into everyday life.' },
        { title: 'Light is meant to be seen', verse: 'Matthew 5:14-15', explanation: 'Nobody lights a lamp to hide it. Our faith is personal but never private.' },
        { title: 'Good works point to God', verse: 'Matthew 5:16', explanation: 'The goal of shining is not our reputation; it is that people would see our good deeds and glorify our Father in heaven.' },
        { title: 'Our speech should be seasoned with grace', verse: 'Colossians 4:6', explanation: 'Words are one of the main ways we are salt. Gracious, thoughtful speech opens doors for the gospel.' }
      ],
      extraVerses: ['Philippians 2:14-15', '1 Peter 2:12'],
      background: 'These words come right after the Beatitudes in the Sermon on the Mount. Palestinian salt often came from the Dead Sea area and was mixed with other minerals; if the salt leached out, what remained was useless. Cities like Sepphoris sat on hills near Nazareth and could be seen for miles, especially at night.',
      application: 'Choose one place you regularly go (work, school, a neighbor’s home). Plan one intentional act of kindness there this week.',
      prayer: '',
      links: [],
      quiz: [],
      createdAt: '2026-11-19'
    },
    {
      id: 'speace04', pastorId: 'upastor1', published: true,
      title: 'Peace in Anxious Times', topic: 'Peace', series: 'Foundations', date: '2026-11-29',
      mainText: 'Philippians 4:4-9',
      summary: 'Paul wrote about joy and peace from a prison cell. He gives a practical pattern for anxious hearts: rejoice, pray about everything with thanksgiving, and train your mind on what is true and good.',
      points: [
        { title: 'Rejoice in the Lord always', verse: 'Philippians 4:4', explanation: 'Joy is anchored in the Lord, not in circumstances. That is why it can be commanded “always.”' },
        { title: 'Bring everything to God in prayer', verse: 'Philippians 4:6', explanation: 'The antidote to anxiety is not denial but prayer — specific requests offered with thanksgiving.' },
        { title: 'God’s peace guards our hearts', verse: 'Philippians 4:7', explanation: 'Paul uses a military word: God’s peace stands guard like a soldier over our hearts and minds.' },
        { title: 'Train your thoughts on what is good', verse: 'Philippians 4:8', explanation: 'What we dwell on shapes how we feel. Choose to think on what is true, noble, right, pure, lovely and admirable.' }
      ],
      extraVerses: ['1 Peter 5:7', 'Isaiah 26:3', 'John 14:27'],
      background: 'Paul wrote Philippians while imprisoned, likely in Rome around AD 60–62. Philippi was a Roman colony with a garrison of soldiers, so the image of peace “guarding” hearts would have been vivid to its readers. Anxiety is a real human experience; Scripture invites us to bring it to God and also does not forbid seeking wise medical and counseling help.',
      application: 'Write down three anxious thoughts. Turn each into a prayer request and add one thing you are thankful for beside each.',
      prayer: '',
      links: [],
      quiz: [
        { q: 'Where was Paul when he wrote about peace and joy in Philippians?', options: ['In prison', 'In the temple', 'On a ship', 'In Philippi'], answer: 0 }
      ],
      createdAt: '2026-11-26'
    },
    {
      id: 'shope005', pastorId: 'upastor2', published: false,
      title: 'Advent: Hope Has a Name', topic: 'Hope', series: 'Advent 2026', date: '2026-12-13',
      mainText: 'Isaiah 9:2-7',
      summary: 'Draft — Isaiah promised light to people walking in darkness and named the child who would bring it.',
      points: [
        { title: 'Light breaks into darkness', verse: 'Isaiah 9:2', explanation: 'God’s promise came to people in a dark season of history.' },
        { title: 'The child is the promise', verse: 'Isaiah 9:6', explanation: 'Wonderful Counselor, Mighty God, Everlasting Father, Prince of Peace.' },
        { title: 'His kingdom will never end', verse: 'Isaiah 9:7', explanation: 'Our hope rests on a kingdom that cannot fail.' }
      ],
      extraVerses: ['Luke 2:10-11', 'Romans 15:13'],
      background: '', application: '', prayer: '', links: [], quiz: [],
      createdAt: '2026-12-01'
    }
  ];

  const attempts = [
    { id: 'a1demo01', sermonId: 'sfaith01', name: 'Maria Lopez', score: 7, total: 8, pct: 88, passed: true, date: '2026-11-10T19:20:00' },
    { id: 'a2demo02', sermonId: 'sfaith01', name: 'David Chen', score: 5, total: 8, pct: 63, passed: false, date: '2026-11-11T08:05:00' },
    { id: 'a3demo03', sermonId: 'sforgv02', name: 'Maria Lopez', score: 8, total: 8, pct: 100, passed: true, date: '2026-11-17T21:40:00' },
    { id: 'a4demo04', sermonId: 'ssalt003', name: 'Grace Okafor', score: 6, total: 7, pct: 86, passed: true, date: '2026-11-24T12:15:00' },
    { id: 'a5demo05', sermonId: 'speace04', name: 'David Chen', score: 6, total: 8, pct: 75, passed: true, date: '2026-12-01T18:30:00' }
  ];

  return { version: 1, users, sermons, attempts, settings: { bibleVersion: 'NIV' } };
};
