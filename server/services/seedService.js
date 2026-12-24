const path = require('path');
const User = require('../models/User');
const Artist = require('../models/Artist');
const Album = require('../models/Album');
const Song = require('../models/Song');
const Playlist = require('../models/Playlist');
const ListeningHistory = require('../models/ListeningHistory');
const { ensureGeneratedAudio } = require('./audioGenerator');
const { ensureArtwork } = require('./artworkGenerator');
const { isCloudinaryConfigured, uploadToCloudinary } = require('../config/cloudinary');

async function maybeUploadToCloud(localUrl, resourceType, folder) {
  if (!isCloudinaryConfigured) return localUrl;
  const rel = localUrl.replace(/^\/+/, '');
  const absPath = path.join(__dirname, '..', rel);
  try {
    const cloudUrl = await uploadToCloudinary(absPath, resourceType, folder);
    return cloudUrl || localUrl;
  } catch (err) {
    console.warn(`[Seed] Cloudinary upload fallback for ${localUrl}:`, err.message);
    return localUrl;
  }
}

async function seedDatabaseIfEmpty(force = false) {
  const existingSongs = await Song.countDocuments();
  if (existingSongs > 0 && !force) {
    return { seeded: false, message: 'Database already populated' };
  }

  if (force) {
    await Promise.all([
      ListeningHistory.deleteMany({}),
      Playlist.deleteMany({}),
      Song.deleteMany({}),
      Album.deleteMany({}),
      Artist.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  // Ensure default avatar & playlist cover exist
  const defaultAvatar = await maybeUploadToCloud(
    ensureArtwork('default-avatar.svg', {
      title: 'Soundify Listener',
      colorA: '#1DB954',
      colorB: '#121212',
      variant: 'avatar',
    }),
    'image',
    'soundify/avatars'
  );
  await maybeUploadToCloud(
    ensureArtwork('playlist-default.svg', {
      title: 'Soundify Mix',
      subtitle: 'Curated Collection',
      colorA: '#1DB954',
      colorB: '#0f291e',
      accent: '#1ED760',
    }),
    'image',
    'soundify/playlists'
  );

  // 1. Seed Users (Admin + Demo Listener)
  const adminAvatar = await maybeUploadToCloud(
    ensureArtwork('admin-avatar.svg', {
      title: 'Anuj Admin',
      colorA: '#6366f1',
      colorB: '#1e1b4b',
      variant: 'avatar',
    }),
    'image',
    'soundify/avatars'
  );
  const demoAvatar = await maybeUploadToCloud(
    ensureArtwork('demo-avatar.svg', {
      title: 'Alex Mercer',
      colorA: '#1DB954',
      colorB: '#064e3b',
      variant: 'avatar',
    }),
    'image',
    'soundify/avatars'
  );

  const adminUser = await User.create({
    name: 'Soundify Admin',
    email: 'admin@soundify.app',
    password: 'Admin@123',
    role: 'admin',
    avatar: adminAvatar,
    bio: 'Soundify catalog curator and platform administrator.',
  });

  const demoUser = await User.create({
    name: 'Alex Mercer',
    email: 'demo@soundify.app',
    password: 'Demo@123',
    role: 'user',
    avatar: demoAvatar,
    bio: 'Late-night synthwave & chillhop explorer.',
    searchHistory: [
      { query: 'Neon Skyline', searchedAt: new Date(Date.now() - 3600 * 1000 * 5) },
      { query: 'Lo-Fi', searchedAt: new Date(Date.now() - 3600 * 1000 * 24) },
    ],
  });

  // 2. Seed Artists
  const artistsData = [
    {
      name: 'Kairo Pulse',
      bio: 'Analog synthesizer producer blending 80s neon nostalgia with crisp modern electronic grooves.',
      genres: ['Synthwave', 'Electronic'],
      monthlyListeners: 2450000,
      followersCount: 410000,
      accentColor: '#ec4899',
      colorA: '#be185d',
      colorB: '#3b0764',
    },
    {
      name: 'Milo & The Tides',
      bio: 'Warm tape-saturated lo-fi beats, dusty Rhodes chords, and rain-soaked study soundscapes.',
      genres: ['Lo-Fi', 'Chillhop'],
      monthlyListeners: 1890000,
      followersCount: 325000,
      accentColor: '#f59e0b',
      colorA: '#b45309',
      colorB: '#1c1917',
    },
    {
      name: 'Nora Vale',
      bio: 'Dream-pop vocalist and multi-instrumentalist crafting shimmering indie anthems.',
      genres: ['Indie Pop', 'Dream Pop'],
      monthlyListeners: 3120000,
      followersCount: 590000,
      accentColor: '#38bdf8',
      colorA: '#0369a1',
      colorB: '#1e1b4b',
    },
    {
      name: 'Vektor Drift',
      bio: 'Berlin-born melodic house and deep techno architect known for hypnotic basslines.',
      genres: ['Electronic', 'Deep House'],
      monthlyListeners: 1640000,
      followersCount: 280000,
      accentColor: '#1DB954',
      colorA: '#047857',
      colorB: '#09090b',
    },
    {
      name: 'Aurelia Noir',
      bio: 'Ambient composer weaving ethereal spatial pads and minimalist piano motifs.',
      genres: ['Ambient', 'Neo-Classical'],
      monthlyListeners: 980000,
      followersCount: 195000,
      accentColor: '#a855f7',
      colorA: '#6b21a8',
      colorB: '#0f172a',
    },
    {
      name: 'Sora Takahashi',
      bio: 'Tokyo jazz-hop beatmaker fusing Fender Rhodes progressions with crisp swing percussion.',
      genres: ['Jazz-Hop', 'Nu-Jazz'],
      monthlyListeners: 1320000,
      followersCount: 245000,
      accentColor: '#14b8a6',
      colorA: '#0f766e',
      colorB: '#111827',
    },
  ];

  const artists = [];
  for (let i = 0; i < artistsData.length; i += 1) {
    const a = artistsData[i];
    const image = await maybeUploadToCloud(
      ensureArtwork(`artist-${i + 1}.svg`, {
        title: a.name,
        subtitle: a.genres.join(' • '),
        colorA: a.colorA,
        colorB: a.colorB,
        accent: a.accentColor,
      }),
      'image',
      'soundify/artists'
    );
    const artist = await Artist.create({
      name: a.name,
      bio: a.bio,
      image,
      coverImage: image,
      genres: a.genres,
      monthlyListeners: a.monthlyListeners,
      followersCount: a.followersCount,
      verified: true,
      accentColor: a.accentColor,
    });
    artists.push(artist);
  }

  // 3. Seed Albums
  const albumsSpec = [
    {
      title: 'Neon Skyline',
      artistIdx: 0,
      releaseYear: 2026,
      genre: 'Synthwave',
      albumType: 'album',
      description: 'High-contrast retro-futuristic synth journeys through midnight highways.',
      accentColor: '#ec4899',
      colorA: '#db2777',
      colorB: '#4c1d95',
      isNewRelease: true,
    },
    {
      title: 'Rainy Window Sessions',
      artistIdx: 1,
      releaseYear: 2025,
      genre: 'Lo-Fi',
      albumType: 'album',
      description: 'Late-night Rhodes chords and warm vinyl crackle for deep focus.',
      accentColor: '#f59e0b',
      colorA: '#d97706',
      colorB: '#292524',
      isNewRelease: false,
    },
    {
      title: 'Glass Horizons',
      artistIdx: 2,
      releaseYear: 2026,
      genre: 'Indie Pop',
      albumType: 'album',
      description: 'Sunlit melodies colliding with shimmering nocturnal guitars.',
      accentColor: '#38bdf8',
      colorA: '#0284c7',
      colorB: '#1e293b',
      isNewRelease: true,
    },
    {
      title: 'Subzero Pulse',
      artistIdx: 3,
      releaseYear: 2026,
      genre: 'Electronic',
      albumType: 'ep',
      description: 'Driving melodic house engineered for late-night club systems.',
      accentColor: '#1DB954',
      colorA: '#059669',
      colorB: '#052e16',
      isNewRelease: true,
    },
    {
      title: 'Celestial Drift',
      artistIdx: 4,
      releaseYear: 2025,
      genre: 'Ambient',
      albumType: 'album',
      description: 'Weightless harmonic layers crafted for stillness and stargazing.',
      accentColor: '#a855f7',
      colorA: '#7e22ce',
      colorB: '#09090b',
      isNewRelease: false,
    },
    {
      title: 'Shibuya Midnight',
      artistIdx: 5,
      releaseYear: 2026,
      genre: 'Jazz-Hop',
      albumType: 'album',
      description: 'Smooth seventh chords and brisk urban grooves from Tokyo.',
      accentColor: '#14b8a6',
      colorA: '#0d9488',
      colorB: '#18181b',
      isNewRelease: true,
    },
    {
      title: 'Electric Mirage',
      artistIdx: 0,
      releaseYear: 2024,
      genre: 'Synthwave',
      albumType: 'ep',
      description: 'Analog arpeggios and gated snares across desert horizons.',
      accentColor: '#f43f5e',
      colorA: '#e11d48',
      colorB: '#31102f',
      isNewRelease: false,
    },
    {
      title: 'Amber Afternoon',
      artistIdx: 1,
      releaseYear: 2026,
      genre: 'Lo-Fi',
      albumType: 'single',
      description: 'Mellow acoustic textures for slow Sunday mornings.',
      accentColor: '#eab308',
      colorA: '#ca8a04',
      colorB: '#1f2937',
      isNewRelease: true,
    },
  ];

  const albums = [];
  for (let i = 0; i < albumsSpec.length; i += 1) {
    const al = albumsSpec[i];
    const artist = artists[al.artistIdx];
    const coverImage = await maybeUploadToCloud(
      ensureArtwork(`album-${i + 1}.svg`, {
        title: al.title,
        subtitle: artist.name,
        colorA: al.colorA,
        colorB: al.colorB,
        accent: al.accentColor,
      }),
      'image',
      'soundify/albums'
    );
    const album = await Album.create({
      title: al.title,
      artist: artist._id,
      coverImage,
      releaseYear: al.releaseYear,
      genre: al.genre,
      albumType: al.albumType,
      description: al.description,
      accentColor: al.accentColor,
      isNewRelease: al.isNewRelease,
    });
    albums.push(album);
  }

  // 4. Seed 16 Synthesized Songs
  const songsSpec = [
    {
      title: 'Midnight Overdrive',
      artistIdx: 0,
      albumIdx: 0,
      genre: 'Synthwave',
      trackNumber: 1,
      plays: 1482900,
      likesCount: 92400,
      isTrending: true,
      isFeatured: true,
      synth: {
        bpm: 118,
        bars: 12,
        style: 'synthwave',
        drumIntensity: 0.85,
        chords: [
          [57, 60, 64, 67],
          [53, 57, 60, 64],
          [48, 52, 55, 59],
          [55, 59, 62, 67],
        ],
        leadPattern: [0, 1, 2, 3, 2, 1, 3, 2],
      },
    },
    {
      title: 'Chrome Horizon',
      artistIdx: 0,
      albumIdx: 0,
      genre: 'Synthwave',
      trackNumber: 2,
      plays: 982100,
      likesCount: 64100,
      isTrending: true,
      isFeatured: false,
      synth: {
        bpm: 112,
        bars: 12,
        style: 'synthwave',
        drumIntensity: 0.8,
        chords: [
          [52, 55, 59, 62],
          [48, 52, 55, 59],
          [55, 59, 62, 66],
          [50, 54, 57, 62],
        ],
        leadPattern: [3, 2, 1, 0, 2, 3, 1, 2],
      },
    },
    {
      title: 'Velvet Highway',
      artistIdx: 0,
      albumIdx: 6,
      genre: 'Synthwave',
      trackNumber: 1,
      plays: 675400,
      likesCount: 41200,
      isTrending: false,
      isFeatured: true,
      synth: {
        bpm: 106,
        bars: 10,
        style: 'synthwave',
        drumIntensity: 0.72,
        chords: [
          [50, 53, 57, 60],
          [58, 62, 65, 69],
          [53, 57, 60, 64],
          [55, 58, 62, 65],
        ],
        leadPattern: [0, 2, -1, 3, 1, 2, 3, -1],
      },
    },
    {
      title: 'Coffee & Cassette',
      artistIdx: 1,
      albumIdx: 1,
      genre: 'Lo-Fi',
      trackNumber: 1,
      plays: 2150400,
      likesCount: 158000,
      isTrending: true,
      isFeatured: true,
      synth: {
        bpm: 82,
        bars: 8,
        style: 'lofi',
        drumIntensity: 0.55,
        chords: [
          [53, 57, 60, 64],
          [52, 55, 59, 62],
          [50, 53, 57, 60],
          [48, 52, 55, 59],
        ],
        leadPattern: [0, -1, 2, 3, -1, 1, 2, -1],
      },
    },
    {
      title: 'Paper Lanterns',
      artistIdx: 1,
      albumIdx: 1,
      genre: 'Lo-Fi',
      trackNumber: 2,
      plays: 1320800,
      likesCount: 89400,
      isTrending: false,
      isFeatured: true,
      synth: {
        bpm: 78,
        bars: 8,
        style: 'lofi',
        drumIntensity: 0.5,
        chords: [
          [48, 52, 55, 59],
          [57, 60, 64, 67],
          [53, 57, 60, 64],
          [55, 59, 62, 65],
        ],
        leadPattern: [2, 3, -1, 1, 0, -1, 2, 1],
      },
    },
    {
      title: 'Sunday Porchlight',
      artistIdx: 1,
      albumIdx: 7,
      genre: 'Lo-Fi',
      trackNumber: 1,
      plays: 894500,
      likesCount: 62300,
      isTrending: true,
      isFeatured: false,
      synth: {
        bpm: 84,
        bars: 8,
        style: 'lofi',
        drumIntensity: 0.58,
        chords: [
          [55, 59, 62, 66],
          [52, 55, 59, 62],
          [48, 52, 55, 59],
          [50, 54, 57, 60],
        ],
        leadPattern: [0, 1, -1, 2, 3, 2, -1, 1],
      },
    },
    {
      title: 'Silver Tidal Wave',
      artistIdx: 2,
      albumIdx: 2,
      genre: 'Indie Pop',
      trackNumber: 1,
      plays: 2740000,
      likesCount: 194000,
      isTrending: true,
      isFeatured: true,
      synth: {
        bpm: 114,
        bars: 12,
        style: 'dance',
        drumIntensity: 0.78,
        chords: [
          [48, 52, 55, 60],
          [55, 59, 62, 67],
          [57, 60, 64, 69],
          [53, 57, 60, 65],
        ],
        leadPattern: [0, 2, 3, 2, 1, 2, 3, 1],
      },
    },
    {
      title: 'Echoes in Sapphire',
      artistIdx: 2,
      albumIdx: 2,
      genre: 'Indie Pop',
      trackNumber: 2,
      plays: 1410200,
      likesCount: 102000,
      isTrending: false,
      isFeatured: true,
      synth: {
        bpm: 108,
        bars: 10,
        style: 'dance',
        drumIntensity: 0.7,
        chords: [
          [53, 57, 60, 64],
          [55, 59, 62, 67],
          [52, 55, 59, 64],
          [57, 60, 64, 67],
        ],
        leadPattern: [3, 1, 2, 0, 3, 2, 1, -1],
      },
    },
    {
      title: 'Emerald Static',
      artistIdx: 3,
      albumIdx: 3,
      genre: 'Electronic',
      trackNumber: 1,
      plays: 1960300,
      likesCount: 131000,
      isTrending: true,
      isFeatured: true,
      synth: {
        bpm: 124,
        bars: 12,
        style: 'dance',
        drumIntensity: 0.92,
        chords: [
          [50, 53, 57, 60],
          [48, 52, 55, 58],
          [53, 57, 60, 64],
          [55, 58, 62, 65],
        ],
        leadPattern: [0, 1, 2, 3, 0, 2, 1, 3],
      },
    },
    {
      title: 'Kinetic Symmetry',
      artistIdx: 3,
      albumIdx: 3,
      genre: 'Electronic',
      trackNumber: 2,
      plays: 1120900,
      likesCount: 74500,
      isTrending: false,
      isFeatured: false,
      synth: {
        bpm: 122,
        bars: 12,
        style: 'dance',
        drumIntensity: 0.88,
        chords: [
          [52, 55, 59, 62],
          [57, 60, 64, 67],
          [50, 54, 57, 61],
          [55, 59, 62, 66],
        ],
        leadPattern: [2, 0, 3, 1, 2, 3, 0, 1],
      },
    },
    {
      title: 'Gravity Whisper',
      artistIdx: 4,
      albumIdx: 4,
      genre: 'Ambient',
      trackNumber: 1,
      plays: 860400,
      likesCount: 58000,
      isTrending: false,
      isFeatured: true,
      synth: {
        bpm: 72,
        bars: 8,
        style: 'ambient',
        drumIntensity: 0.15,
        chords: [
          [50, 54, 57, 61],
          [59, 62, 66, 69],
          [55, 59, 62, 66],
          [57, 61, 64, 69],
        ],
        leadPattern: [0, -1, 2, -1, 3, -1, 1, -1],
      },
    },
    {
      title: 'Aurora Canopy',
      artistIdx: 4,
      albumIdx: 4,
      genre: 'Ambient',
      trackNumber: 2,
      plays: 742000,
      likesCount: 49200,
      isTrending: false,
      isFeatured: false,
      synth: {
        bpm: 68,
        bars: 8,
        style: 'ambient',
        drumIntensity: 0.1,
        chords: [
          [48, 52, 55, 59],
          [53, 57, 60, 64],
          [57, 60, 64, 67],
          [55, 59, 62, 66],
        ],
        leadPattern: [3, -1, 1, -1, 2, -1, 0, -1],
      },
    },
    {
      title: 'Kyoto Raindrop',
      artistIdx: 5,
      albumIdx: 5,
      genre: 'Jazz-Hop',
      trackNumber: 1,
      plays: 1640500,
      likesCount: 118000,
      isTrending: true,
      isFeatured: true,
      synth: {
        bpm: 92,
        bars: 10,
        style: 'jazz',
        drumIntensity: 0.65,
        chords: [
          [50, 53, 57, 60, 64],
          [55, 59, 62, 65, 69],
          [48, 52, 55, 59, 62],
          [57, 61, 64, 67, 71],
        ],
        leadPattern: [4, 2, 1, 3, -1, 2, 0, 1],
      },
    },
    {
      title: 'Breeze Over Ginza',
      artistIdx: 5,
      albumIdx: 5,
      genre: 'Jazz-Hop',
      trackNumber: 2,
      plays: 1084000,
      likesCount: 77400,
      isTrending: false,
      isFeatured: false,
      synth: {
        bpm: 96,
        bars: 10,
        style: 'jazz',
        drumIntensity: 0.68,
        chords: [
          [53, 57, 60, 64],
          [58, 62, 65, 69],
          [52, 55, 59, 62],
          [57, 60, 64, 67],
        ],
        leadPattern: [1, 3, 2, -1, 0, 2, 3, 1],
      },
    },
    {
      title: 'Solaris Afterglow',
      artistIdx: 2,
      albumIdx: 2,
      genre: 'Indie Pop',
      trackNumber: 3,
      plays: 930200,
      likesCount: 68500,
      isTrending: true,
      isFeatured: false,
      synth: {
        bpm: 116,
        bars: 12,
        style: 'dance',
        drumIntensity: 0.76,
        chords: [
          [55, 59, 62, 67],
          [50, 54, 57, 62],
          [52, 55, 59, 64],
          [48, 52, 55, 60],
        ],
        leadPattern: [0, 3, 2, 1, 0, 2, 3, 2],
      },
    },
    {
      title: 'Prisma Pulse',
      artistIdx: 3,
      albumIdx: 3,
      genre: 'Electronic',
      trackNumber: 3,
      plays: 1520100,
      likesCount: 105400,
      isTrending: true,
      isFeatured: true,
      synth: {
        bpm: 126,
        bars: 12,
        style: 'synthwave',
        drumIntensity: 0.9,
        chords: [
          [57, 60, 64, 69],
          [55, 59, 62, 67],
          [53, 57, 60, 64],
          [52, 55, 59, 64],
        ],
        leadPattern: [3, 2, 1, 0, 1, 2, 3, 2],
      },
    },
  ];

  const songs = [];
  for (let i = 0; i < songsSpec.length; i += 1) {
    const s = songsSpec[i];
    const artist = artists[s.artistIdx];
    const album = albums[s.albumIdx];
    const generated = ensureGeneratedAudio(`track-${i + 1}.wav`, s.synth);
    const url = await maybeUploadToCloud(generated.url, 'video', 'soundify/audio');
    const duration = generated.duration;
    const song = await Song.create({
      title: s.title,
      artist: artist._id,
      album: album._id,
      duration,
      audioUrl: url,
      coverImage: album.coverImage,
      genre: s.genre,
      trackNumber: s.trackNumber,
      releaseYear: album.releaseYear,
      plays: s.plays,
      likesCount: s.likesCount,
      accentColor: album.accentColor,
      isTrending: s.isTrending,
      isFeatured: s.isFeatured,
    });
    songs.push(song);
  }

  // 5. Seed Featured & User Playlists
  const playlistsSpec = [
    {
      name: 'Midnight Neon Drive',
      description: 'High-octane synthwave and electronic grooves for late-night city drives.',
      category: 'Synthwave',
      owner: adminUser._id,
      isPublic: true,
      isFeatured: true,
      accentColor: '#ec4899',
      colorA: '#db2777',
      colorB: '#311042',
      songIndices: [0, 1, 2, 8, 15],
      likesCount: 48200,
    },
    {
      name: 'Lo-Fi Study Sanctuary',
      description: 'Warm chillhop, dusty keys, and mellow grooves to keep you in flow.',
      category: 'Focus',
      owner: adminUser._id,
      isPublic: true,
      isFeatured: true,
      accentColor: '#f59e0b',
      colorA: '#d97706',
      colorB: '#1c1917',
      songIndices: [3, 4, 5, 12, 13],
      likesCount: 91400,
    },
    {
      name: 'Soundify Top 50 Global',
      description: 'The most streamed tracks across Soundify right now.',
      category: 'Charts',
      owner: adminUser._id,
      isPublic: true,
      isFeatured: true,
      accentColor: '#1DB954',
      colorA: '#15803d',
      colorB: '#09090b',
      songIndices: [6, 3, 8, 12, 0, 15, 7],
      likesCount: 145000,
    },
    {
      name: 'Deep Focus Horizon',
      description: 'Weightless ambient soundscapes and calm harmonic waves.',
      category: 'Ambient',
      owner: adminUser._id,
      isPublic: true,
      isFeatured: true,
      accentColor: '#a855f7',
      colorA: '#7e22ce',
      colorB: '#0f172a',
      songIndices: [10, 11, 4, 12],
      likesCount: 36900,
    },
    {
      name: 'Late Night Coding Mix',
      description: 'Alex’s personal rotation of electronic, jazz-hop, and indie favorites.',
      category: 'Personal',
      owner: demoUser._id,
      isPublic: true,
      isFeatured: false,
      accentColor: '#38bdf8',
      colorA: '#0284c7',
      colorB: '#0f172a',
      songIndices: [0, 3, 6, 8, 12, 15],
      likesCount: 128,
    },
  ];

  const createdPlaylists = [];
  for (let i = 0; i < playlistsSpec.length; i += 1) {
    const p = playlistsSpec[i];
    const coverImage = await maybeUploadToCloud(
      ensureArtwork(`playlist-${i + 1}.svg`, {
        title: p.name,
        subtitle: p.category,
        colorA: p.colorA,
        colorB: p.colorB,
        accent: p.accentColor,
      }),
      'image',
      'soundify/playlists'
    );
    const playlist = await Playlist.create({
      name: p.name,
      description: p.description,
      coverImage,
      owner: p.owner,
      songs: p.songIndices.map((idx) => songs[idx]._id),
      isPublic: p.isPublic,
      isFeatured: p.isFeatured,
      category: p.category,
      likesCount: p.likesCount,
      accentColor: p.accentColor,
    });
    createdPlaylists.push(playlist);
  }

  // 6. Populate demo user library & listening history
  demoUser.likedSongs = [songs[0]._id, songs[3]._id, songs[6]._id, songs[12]._id];
  demoUser.savedAlbums = [albums[0]._id, albums[2]._id, albums[5]._id];
  demoUser.followedArtists = [artists[0]._id, artists[2]._id, artists[5]._id];
  demoUser.likedPlaylists = [createdPlaylists[0]._id, createdPlaylists[2]._id];
  await demoUser.save();

  const historyEntries = [0, 3, 6, 8, 12, 15].map((songIdx, i) => ({
    user: demoUser._id,
    song: songs[songIdx]._id,
    album: songs[songIdx].album,
    playedAt: new Date(Date.now() - i * 1000 * 60 * 45),
    durationPlayed: songs[songIdx].duration,
  }));
  await ListeningHistory.insertMany(historyEntries);

  return {
    seeded: true,
    counts: {
      users: 2,
      artists: artists.length,
      albums: albums.length,
      songs: songs.length,
      playlists: createdPlaylists.length,
    },
  };
}

module.exports = { seedDatabaseIfEmpty };
