// Editable content. No build step required.
window.ATLAS_SITE = {
  profile: {
    github: 'atlasru',
    telegram: 'https://t.me/payloadlol',
    email: 'gen0l@protonmail.com'
  },
  projects: [
    {
      name: 'SaverYou',
      slug: 'saveryou',
      description: 'Archives Telegram Business chats, including edits and deleted messages.',
      stack: ['Python', 'PostgreSQL', 'Docker', 'Telegram Business API'],
      art: 'archive',
      features: ['HTML export', 'Admin dashboard', 'Telegram Stars subscriptions'],
      linkLabel: 'Open in Telegram',
      url: 'https://t.me/SaverYouRobot'
    },
    {
      name: 'LinkScope',
      slug: 'linkscope',
      description: 'A desktop workspace for mapping connections in OSINT investigations.',
      stack: ['Rust', 'Tauri', 'TypeScript'],
      art: 'network',
      url: 'https://github.com/atlasru/linkscope'
    },
    {
      name: 'dot.',
      slug: 'dot',
      description: 'A VPN client for Android and Windows built around Xray-core.',
      stack: ['Kotlin', 'Jetpack Compose', 'Xray-core'],
      art: 'route',
      url: 'https://github.com/atlasru/dot'
    },
    {
      name: 'Prism',
      slug: 'prism',
      description: 'A Windows client for DDNet with custom visuals and interface tweaks.',
      stack: ['C++', 'DDNet', 'Windows'],
      art: 'prism',
      url: 'https://github.com/atlasru/prism'
    },
    {
      name: 'SpectraScan',
      slug: 'spectrascan',
      description: 'Detects and tracks objects on Android without sending camera footage to a server.',
      stack: ['Kotlin', 'ONNX', 'CameraX'],
      art: 'target',
      url: 'https://github.com/atlasru/SpectraScan'
    },
    {
      name: 'HAU',
      slug: 'hau',
      description: 'An experimental messenger that connects peers directly over Tox.',
      stack: ['C++', 'Qt/QML', 'Tox'],
      art: 'peers',
      url: 'https://github.com/atlasru/hau'
    }
  ],
  stackGroups: [
    { label: 'Languages', items: ['Python', 'Rust', 'Kotlin', 'C++', 'TypeScript'] },
    { label: 'Frameworks', items: ['Tauri', 'Qt / QML', 'Jetpack Compose', 'React', 'FastAPI'] },
    { label: 'Systems & tools', items: ['Git', 'Linux', 'Android', 'Xray-core', 'ONNX', 'Docker', 'PostgreSQL', 'Telegram Business API'] }
  ]
};
