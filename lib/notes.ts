/**
 * Per-lead call notes pages, served at /<slug> (e.g. /colin-notes).
 * One entry per lead, generated after their sales call from the call
 * summary: their day, their package, their bonuses, the common questions
 * answered, local team portfolios, and the Google reviews.
 */

export type LeadFilm = {
  couple: string;
  note: string;
  driveId: string;
  thumb: string;
};

export type LeadNotes = {
  slug: string;
  coupleTitle: string;
  hostFirstName: string;
  callDateLabel: string;
  heroLine: string;
  dayFacts: { label: string; value: string }[];
  packageName: string;
  packageIntro: string;
  packageFacts: string[];
  bonuses: string[];
  bonusDeadlineISO: string;
  areaLabel: string;
  /**
   * Optional anonymous area portfolio code (lib/vendor-portfolios.json).
   * When set and the code resolves, that portfolio's film and photos are
   * embedded directly on this page in the Portfolios section.
   */
  areaPortfolioCode?: string;
  weddingDateLabel: string;
  films: LeadFilm[];
  dayPhotos: string[];
  photoCredit: string;
  inspoMention?: string;
  inspoYoutubeId?: string;
};

export const GOOGLE_REVIEWS_URL =
  'https://www.google.com/maps/place/The+Love+Team/@38.3280699,-145.7778334,3z/data=!4m12!1m2!2m1!1sThe+Love+Team+Nashville+wedding+photographer!3m8!1s0xa3299f6364bfe3a9:0x7b53e690d7273890!8m2!3d36.3509594!4d-70.3006996!9m1!1b1!15sCixUaGUgTG92ZSBUZWFtIE5hc2h2aWxsZSB3ZWRkaW5nIHBob3RvZ3JhcGhlcpIBFHdlZGRpbmdfcGhvdG9ncmFwaGVy4AEA!16s%2Fg%2F11zxmx36bq?entry=ttu&g_ep=EgoyMDI2MTExNy4wIKXMDSoASAFQAw%3D%3D';

export const GOOGLE_REVIEW_QUOTE = {
  text: 'It is amazing working with this team! They are very professional!',
  name: 'Caleb Rogers',
  detail: '5 stars on Google, and every couple who has reviewed us there so far agrees.',
};

export const NOTES: LeadNotes[] = [
  {
    slug: 'colin-notes',
    coupleTitle: 'Colin & Mira',
    hostFirstName: 'Alanna',
    callDateLabel: 'Thursday, November 19',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, September 25, 2027' },
      {
        label: 'Ceremony',
        value: 'Your church campus in the Aurora or Geneva area, final campus still to pick',
      },
      { label: 'Reception', value: 'Hotel Arista, Naperville' },
      { label: 'Guests', value: 'Around 120' },
      { label: 'Coverage', value: '8 to 10 hours, photography and videography' },
      {
        label: 'Your style',
        value: 'Nostalgic and family focused, with fun, candid energy mixed in',
      },
      { label: 'Vows', value: 'Writing your own' },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you and Alanna landed on. Ten full hours with your photo and video team, and a longer cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      'Cinematic highlight film, 7 minutes or longer',
      'Full ceremony film and edited speeches',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
      'Designed album upgrade available for $100',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your highlight film ($350 value)',
      'Free 50 vintage film-style photo edits ($250 value)',
    ],
    bonusDeadlineISO: '2026-11-21T12:00:00-06:00',
    areaLabel: 'Naperville',
    weddingDateLabel: 'September 25, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/colin/venue-1.jpg', '/notes/colin/venue-2.jpg'],
    photoCredit: 'Your reception venue, Hotel Arista in Naperville.',
    inspoMention:
      'nostalgic and family focused, with fun, candid energy mixed in',
    inspoYoutubeId: 'NRMRVCl4YXw',
  },
  {
    slug: 'veldis-notes',
    coupleTitle: 'Veldis King',
    hostFirstName: 'Alanna',
    callDateLabel: 'Saturday, November 21',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Friday, June 11, 2027' },
      {
        label: 'Ceremony',
        value: "Outdoor ceremony at Benham's Grove in Centerville",
      },
      {
        label: 'Reception',
        value: "Indoor reception at Benham's Grove, right after the ceremony",
      },
      {
        label: 'Guests',
        value: 'Around 100 for the ceremony, around 200 for the reception',
      },
      { label: 'Coverage', value: '8 to 10 hours of videography' },
      {
        label: 'Your style',
        value: 'Nostalgic and natural, all about family and real memories',
      },
      { label: 'Vows', value: 'Private vows, and no first look' },
    ],
    packageName: 'Starlight',
    packageIntro:
      'The package that fits what you told Alanna you want. Up to ten hours with your videography team, a longer highlight film, and your full ceremony film in 4K.',
    packageFacts: [
      'Up to 10 hours of videography coverage',
      'Highlight film, 5 minutes or longer',
      'Full length ceremony film',
      '4K coverage',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your extended highlight film ($350 value)',
      'Free social media teaser ($250 value)',
      'Free all raw footage and unedited files ($600 value)',
      'Free content clips, vertical phone videos from behind the scenes ($250 value)',
    ],
    bonusDeadlineISO: '2026-11-23T12:15:00-06:00',
    areaLabel: 'Centerville',
    weddingDateLabel: 'June 11, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/veldis/venue-1.jpg', '/notes/veldis/venue-2.jpg'],
    photoCredit: "Your ceremony and reception venue, Benham's Grove in Centerville.",
    inspoMention: 'nostalgic and natural, focused on family and real memories',
    inspoYoutubeId: 'NRMRVCl4YXw',
  },
  {
    slug: 'toyin-notes',
    coupleTitle: 'Toyin & Joshua',
    hostFirstName: 'Alanna',
    callDateLabel: 'Saturday, November 21',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Thursday, July 8, 2027' },
      {
        label: 'Ceremony',
        value:
          'Two ceremonies at The Arlo, your American vow ceremony first, then your Nigerian ceremony',
      },
      {
        label: 'Reception',
        value: 'At The Arlo, following your ceremonies and cocktail hour',
      },
      { label: 'Guests', value: '220 to 250' },
      { label: 'Coverage', value: '10 hours, photography and videography' },
      {
        label: 'Your style',
        value: 'Editorial and candid, with guided posing and plenty of real moments',
      },
      {
        label: 'First look',
        value: 'Yes, a first look with just the two of you',
      },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you and Alanna landed on. Ten full hours with your photo and video team, and a longer cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      'Cinematic highlight film, 7 minutes or longer',
      'Full ceremony film and edited speeches',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
      'Designed album upgrade available for $100',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your highlight film ($350 value)',
      'Free 50 vintage film-style photo edits ($250 value)',
    ],
    bonusDeadlineISO: '2026-11-23T14:30:00-06:00',
    areaLabel: 'Austin',
    weddingDateLabel: 'July 8, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/toyin/venue-1.jpg', '/notes/toyin/venue-2.jpg'],
    photoCredit: 'Your ceremony and reception venue, The Arlo in Austin.',
    inspoMention:
      'editorial but also candid, without spending the whole day posing',
    inspoYoutubeId: 'IqCevNEOG4U',
  },
  {
    slug: 'samuel-notes',
    coupleTitle: 'Samuel & Isabel',
    hostFirstName: 'Alanna',
    callDateLabel: 'Sunday, November 22',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, May 22, 2027' },
      {
        label: 'Ceremony',
        value:
          'Still deciding, likely a church in the U District in Seattle or in Kent',
      },
      { label: 'Reception', value: 'At the same place as your ceremony' },
      { label: 'Guests', value: '150 to 200' },
      { label: 'Coverage', value: '8 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'Timeless, classic, elegant and romantic, garden inspired, with a mix of candid and posed photos',
      },
      { label: 'First look', value: 'No first look planned' },
    ],
    packageName: 'Halo Essential',
    packageIntro:
      'The package that fits the day you described to Alanna. Eight hours with your photo and video team, a highlight film, and content creation included.',
    packageFacts: [
      '8 hours of photography and videography coverage',
      '500 plus edited photos',
      'Highlight film, 5 minutes or longer',
      'Full ceremony film',
      'Content creation included',
      'Preview gallery within one week of your wedding',
    ],
    bonuses: ['Free 50 vintage film-style photo edits'],
    bonusDeadlineISO: '2026-11-24T14:30:00-06:00',
    areaLabel: 'Seattle',
    weddingDateLabel: 'May 22, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: [],
    photoCredit: '',
    inspoMention:
      'timeless, classic, elegant and romantic, garden inspired and not overly modern or trendy',
    inspoYoutubeId: 'QWcTdxTo-AI',
  },
  {
    slug: 'menna-notes',
    coupleTitle: 'Menna Aldalati',
    hostFirstName: 'Alanna',
    callDateLabel: 'Monday, November 23',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, October 23, 2027' },
      {
        label: 'Ceremony',
        value:
          'A private ceremony about a week before, photographed by a family member',
      },
      {
        label: 'Reception',
        value: 'Dove Canyon Courtyard, a completely outdoor courtyard venue',
      },
      { label: 'Guests', value: 'Around 170' },
      { label: 'Coverage', value: '8 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'Natural and not overly posed, focused on the memories and the energy of the celebration',
      },
      { label: 'First look', value: 'Yes, a first look while getting ready' },
      {
        label: 'Traditions',
        value:
          'A fusion wedding, part Egyptian and part American, with a traditional Arab and Egyptian entrance',
      },
    ],
    packageName: 'Halo Essential',
    packageIntro:
      'The package you and Alanna landed on. Eight hours with your photo and video team, a highlight film, and content creation included.',
    packageFacts: [
      '8 hours of photography and videography coverage',
      '500 plus edited photos',
      'Highlight film, 5 minutes or longer',
      'Full ceremony film',
      'Content creation included',
      'Preview gallery within one week of your wedding',
    ],
    bonuses: ['Free 50 vintage film-style photo edits'],
    bonusDeadlineISO: '2026-11-25T12:15:00-06:00',
    areaLabel: 'Trabuco Canyon',
    weddingDateLabel: 'October 23, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/menna/venue-1.jpg', '/notes/menna/venue-2.jpg'],
    photoCredit: 'Your reception venue, Dove Canyon Courtyard in Trabuco Canyon.',
    inspoMention:
      'natural and not overly posed, focused on the memories and the energy of the celebration',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'julia-notes',
    coupleTitle: 'Julia & Marcus',
    hostFirstName: 'Alanna',
    callDateLabel: 'Monday, November 23',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Friday, June 4, 2027' },
      {
        label: 'Ceremony',
        value: 'At Hyatt Lodge in Oak Brook, at the same venue as your reception',
      },
      {
        label: 'Reception',
        value: 'At Hyatt Lodge in Oak Brook, following your ceremony',
      },
      { label: 'Guests', value: '150 to 175' },
      { label: 'Coverage', value: '10 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'A mix of candid and posed, nostalgic, like it was just yesterday',
      },
      {
        label: 'First look',
        value: 'No first look, Marcus sees you when you walk down the aisle',
      },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you and Alanna landed on. Ten full hours with your photo and video team, and a longer cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      'Cinematic highlight film, 7 minutes or longer',
      'Full ceremony film and edited speeches',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
      'Designed album upgrade available for $100',
    ],
    bonuses: [
      'Free extra hour of coverage ($500 value)',
      'Free rehearsal dinner coverage ($1,000 value)',
      'Free content creator for your wedding day ($2,500 value)',
    ],
    bonusDeadlineISO: '2026-11-25T13:30:00-06:00',
    areaLabel: 'Oak Brook',
    weddingDateLabel: 'June 4, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/julia/venue-1.jpg', '/notes/julia/venue-2.jpg'],
    photoCredit: 'Your ceremony and reception venue, Hyatt Lodge in Oak Brook.',
    inspoMention: 'a mix of candid and posed, nostalgic, like it was just yesterday',
    inspoYoutubeId: 'NRMRVCl4YXw',
  },
  {
    slug: 'diana-notes',
    coupleTitle: 'Diana Rodriguez',
    hostFirstName: 'Alanna',
    callDateLabel: 'Monday, November 23',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, September 18, 2027' },
      {
        label: 'Ceremony',
        value:
          'A lakeside gazebo at Little Paradise Farm in Miami, with the Venice boat as part of the ceremony',
      },
      {
        label: 'Reception',
        value:
          'Inside the glass barn at Little Paradise Farm, at the same venue as your ceremony',
      },
      { label: 'Coverage', value: '8 to 9 hours, photography and videography' },
      {
        label: 'Your style',
        value: 'Soft and airy, dreamy and romantic, like a fairytale',
      },
      {
        label: 'First look',
        value:
          'Yes, about an hour before the ceremony, with private vows to each other',
      },
      {
        label: 'Send-off',
        value: 'Fireworks at 8:30, then a sparkler send-off',
      },
    ],
    packageName: 'Halo Essential',
    packageIntro:
      'The package that fits the day you described to Alanna. Eight hours with your photo and video team, and content creation included.',
    packageFacts: [
      '8 hours of photography and videography coverage',
      '300 professionally edited photos',
      'Content creation included',
    ],
    bonuses: [
      'Free 50 vintage film-style photo edits',
      'Complimentary drone coverage for your ceremony',
    ],
    bonusDeadlineISO: '2026-11-25T15:30:00-06:00',
    areaLabel: 'Miami',
    weddingDateLabel: 'September 18, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/diana/venue-1.jpg', '/notes/diana/venue-2.jpg'],
    photoCredit: 'Your ceremony and reception venue, Little Paradise Farm in Miami.',
    inspoMention:
      'soft and airy, dreamy and romantic, like a fairytale, with lots of candid, natural moments',
    inspoYoutubeId: 'JoiXnIZynNM',
  },
  {
    slug: 'dakshatha-notes',
    coupleTitle: 'Dakshatha & Reuben',
    hostFirstName: 'Alanna',
    callDateLabel: 'Monday, November 23',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, October 9, 2027' },
      {
        label: 'Ceremony',
        value: 'A nearby church, still to pick',
      },
      {
        label: 'Reception',
        value: 'Spring Mill Manor in Ivyland',
      },
      { label: 'Guests', value: 'Around 250' },
      { label: 'Coverage', value: '10 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'Candid and natural, not overly posed, with fall foliage and sunset portraits',
      },
      {
        label: 'First look',
        value:
          'No first look, a first touch instead, with vows exchanged then or right after the ceremony',
      },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you and Alanna landed on. Ten full hours with your photo and video team, and a longer cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      'Cinematic highlight film, 7 minutes or longer',
      'Full ceremony film and edited speeches',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
      'Designed album upgrade available for $100',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your highlight film ($350 value)',
      'Free 50 vintage film-style photo edits ($250 value)',
    ],
    bonusDeadlineISO: '2026-11-25T16:15:00-06:00',
    areaLabel: 'Ivyland',
    weddingDateLabel: 'October 9, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/dakshatha/venue-1.jpg', '/notes/dakshatha/venue-2.jpg'],
    photoCredit: 'Your reception venue, Spring Mill Manor in Ivyland.',
    inspoMention:
      'candid and natural, not overly posed, with fall foliage and sunset light',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'juliana-notes',
    coupleTitle: 'Juliana & Connor',
    hostFirstName: 'Alanna',
    callDateLabel: 'Monday, November 23',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, June 10, 2028' },
      {
        label: 'Ceremony',
        value: 'At Danversport in Danvers, at the same venue as your reception',
      },
      {
        label: 'Reception',
        value: 'Indoors at Danversport in Danvers, following your ceremony',
      },
      { label: 'Guests', value: 'Around 200' },
      { label: 'Coverage', value: '10 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'Nostalgic and natural, not overly posed, focused on being present and capturing the little moments with the people you love',
      },
      {
        label: 'First look',
        value:
          'No first look as a couple, your vows in front of everyone, and maybe a first look with your dad and brother',
      },
      { label: 'Traditions', value: 'Traditional dances' },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you and Alanna landed on. Ten full hours with your photo and video team, and a longer cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      'Cinematic highlight film, 7 minutes or longer',
      'Full ceremony film and edited speeches',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
      'Designed album upgrade available for $100',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your highlight film ($350 value)',
      'Free 50 vintage film-style photo edits ($250 value)',
    ],
    bonusDeadlineISO: '2026-11-25T17:00:00-06:00',
    areaLabel: 'Danvers',
    weddingDateLabel: 'June 10, 2028',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/juliana/venue-1.jpg', '/notes/juliana/venue-2.jpg'],
    photoCredit: 'Your ceremony and reception venue, Danversport in Danvers.',
    inspoMention:
      'nostalgic, not overly posed, focused on being present and capturing the little moments',
    inspoYoutubeId: 'NRMRVCl4YXw',
  },
  {
    slug: 'victoria-notes',
    coupleTitle: 'Victoria & Jimmy',
    hostFirstName: 'Alanna',
    callDateLabel: 'Tuesday, November 24',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, September 25, 2027' },
      { label: 'Ceremony', value: 'Outdoors at your venue' },
      {
        label: 'Reception',
        value: 'Indoors at the same venue as your ceremony',
      },
      { label: 'Guests', value: 'Around 50' },
      {
        label: 'Your style',
        value:
          'Natural and candid, with some posed shots mixed in, focused on real emotion and moments that never look stiff',
      },
      { label: 'Vows', value: 'Writing your own, shared in front of everyone' },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you were leaning toward with Alanna. Ten full hours with your photo and video team, and a cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      'Highlight film, 5 minutes',
      'Full ceremony film and edited speeches',
      '800 plus edited photos',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
      'A second videographer and an extra photographer on your team',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your highlight film ($350 value)',
      'Free 50 vintage film-style photo edits ($250 value)',
    ],
    bonusDeadlineISO: '2026-11-26T15:30:00-06:00',
    areaLabel: 'your area',
    weddingDateLabel: 'September 25, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: [],
    photoCredit: '',
    inspoMention:
      'natural and candid, with some posed shots mixed in, focused on real emotion',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'anjelica-notes',
    coupleTitle: 'Anjelica & Tim',
    hostFirstName: 'Alanna',
    callDateLabel: 'Tuesday, November 24',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, October 9, 2027' },
      {
        label: 'Ceremony',
        value: 'Outdoors at River Garden, at the same venue as your reception',
      },
      {
        label: 'Reception',
        value: 'Outdoors at River Garden, under a tent, following your ceremony',
      },
      { label: 'Guests', value: 'Around 150' },
      { label: 'Coverage', value: '8 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'Candid and natural, focused on the raw moments and the small details, with a vintage film style you love',
      },
      { label: 'Vows', value: 'Writing your own, shared during your ceremony' },
      {
        label: 'First look',
        value: 'No first look, Tim sees you when you walk down the aisle',
      },
    ],
    packageName: 'Halo Essential',
    packageIntro:
      'The package you selected with Alanna. Eight hours with your photo and video team, a highlight film, and content creation included.',
    packageFacts: [
      '8 hours of photography and videography coverage',
      '500 plus edited photos',
      'Highlight film, 3 to 5 minutes',
      'Full ceremony film',
      'Content creation included',
    ],
    bonuses: ['Free 50 vintage film-style photo edits'],
    bonusDeadlineISO: '2026-11-26T17:00:00-06:00',
    areaLabel: 'your area',
    weddingDateLabel: 'October 9, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: [],
    photoCredit: '',
    inspoMention:
      'candid and natural, focused on the raw moments, with a vintage film style',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'sydnee-notes',
    coupleTitle: 'Sydnee & Jacob',
    hostFirstName: 'Alanna',
    callDateLabel: 'Wednesday, November 25',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Thursday, September 30, 2027' },
      {
        label: 'Ceremony',
        value:
          'At Mountain View Ranch in Pine, Colorado, at the same venue as your reception, with a mix of indoors and outdoors',
      },
      {
        label: 'Reception',
        value: 'At Mountain View Ranch in Pine, Colorado, 5 p.m. to 10 p.m.',
      },
      { label: 'Guests', value: '150 invites going out' },
      { label: 'Coverage', value: '10 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'Natural but guided, with direction for intimate photos and real moments in between',
      },
      {
        label: 'Your dogs',
        value: 'Leo and Millie are part of the day',
      },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you and Alanna landed on as your sweet spot. Ten full hours with your photo and video team, and a longer cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      'Cinematic highlight film, 7 minutes or longer',
      'Full ceremony film and edited speeches',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
      'Designed album upgrade available for $100',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your highlight film ($350 value)',
      'Free 50 vintage film-style photo edits ($250 value)',
    ],
    bonusDeadlineISO: '2026-11-27T11:30:00-06:00',
    areaLabel: 'Pine',
    weddingDateLabel: 'September 30, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/sydnee/venue-1.jpg', '/notes/sydnee/venue-2.jpg'],
    photoCredit:
      'Your ceremony and reception venue, Mountain View Ranch in Pine, Colorado.',
    inspoMention:
      'natural but guided, with direction for intimate photos and real moments in between',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'tachea-notes',
    coupleTitle: 'TaChea & Darren',
    hostFirstName: 'Alanna',
    callDateLabel: 'Wednesday, November 25',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Monday, February 21, 2028' },
      {
        label: 'Ceremony',
        value: 'Outside at Villa Toscana, with getting ready in the house on the estate',
      },
      {
        label: 'Reception',
        value: 'Inside at Villa Toscana, at the same venue as your ceremony',
      },
      { label: 'Guests', value: '100' },
      {
        label: 'Your style',
        value:
          'In the moment and natural, capturing the day as it was, with a cinematic story you can relive',
      },
      {
        label: 'First look',
        value:
          'No first look. Darren sees you for the first time when you walk down the aisle',
      },
      {
        label: 'Vows',
        value: 'Still deciding between traditional vows and personal vows',
      },
      {
        label: 'Send-off',
        value: 'A possible last dance and sparklers at the end of the night',
      },
    ],
    packageName: 'Halo Essential',
    packageIntro:
      'The starting package you and Alanna talked through, ready for you and Darren to review together. Eight hours with your photo and video team, and content creation included.',
    packageFacts: [
      '8 hours of photography and videography coverage',
      '500 plus edited photos',
      'Cinematic highlight film, 5 minutes or longer',
      'Full ceremony film',
      'Content creation included',
      'Preview gallery within 1 week of your wedding',
    ],
    bonuses: ['Free 50 vintage film-style photo edits'],
    bonusDeadlineISO: '2026-11-27T12:15:00-06:00',
    areaLabel: 'your area',
    weddingDateLabel: 'February 21, 2028',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: [],
    photoCredit: '',
    inspoMention:
      'in the moment, capturing the day as it was, with a cinematic story',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'molly-notes',
    coupleTitle: 'Molly Thayn',
    hostFirstName: 'Alanna',
    callDateLabel: 'Wednesday, November 25',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, May 15, 2027' },
      {
        label: 'Ceremony',
        value: 'Outdoors in your grandparents backyard, at the same place as your reception',
      },
      {
        label: 'Reception',
        value: 'Outdoors in your grandparents backyard, following your ceremony',
      },
      { label: 'Guests', value: 'Around 150' },
      { label: 'Coverage', value: '10 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'Natural and candid, not overly posed, with a nostalgic feeling that brings the day back when you watch it',
      },
      {
        label: 'First look',
        value: 'A first look with your dad and family, but not with your fiance',
      },
      { label: 'Vows', value: 'Writing your own, shared during your ceremony' },
      {
        label: 'Traditions',
        value: 'A rope tying ceremony, and a dedication dance for loved ones lost',
      },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you were leaning toward with Alanna. Ten full hours with your photo and video team, and a cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      '700 plus edited photos',
      'Cinematic highlight film, 5 minutes or longer',
      'Full ceremony film and edited speeches',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your highlight film ($350 value)',
      'Free 50 vintage film-style photo edits ($250 value)',
      'Complimentary drone coverage',
    ],
    bonusDeadlineISO: '2026-11-27T16:30:00-06:00',
    areaLabel: 'your area',
    weddingDateLabel: 'May 15, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: [],
    photoCredit: '',
    inspoMention:
      'natural and candid, not overly posed, with a nostalgic feeling that brings the day back',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'jordan-notes',
    coupleTitle: 'Jordan & Ty',
    hostFirstName: 'Alanna',
    callDateLabel: 'Friday, November 27',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, September 18, 2027' },
      {
        label: 'Ceremony',
        value: 'Outdoors in the field area beside the house at your family property in Buford, Georgia',
      },
      {
        label: 'Reception',
        value: 'Outdoors in the backyard at your family property, with getting ready on the property too',
      },
      { label: 'Guests', value: 'Around 150' },
      { label: 'Coverage', value: '10 hours, photography and videography' },
      {
        label: 'Your style',
        value: 'Airy, natural, and unposed, capturing your friends and family and the feeling of the moment',
      },
      {
        label: 'First look',
        value: 'No first look as a couple, and a first look with your dad at 3',
      },
      { label: 'Vows', value: 'Private vows' },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you were leaning toward with Alanna. Ten full hours with your photo and video team, and a longer cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      'Cinematic highlight film, 7 minutes or longer',
      'Full ceremony film and edited speeches',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
      'Designed album upgrade available for $100',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your highlight film ($350 value)',
      'Free 50 vintage film-style photo edits ($250 value)',
    ],
    bonusDeadlineISO: '2026-11-29T13:30:00-06:00',
    areaLabel: 'Buford',
    weddingDateLabel: 'September 18, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: [],
    photoCredit: '',
    inspoMention: 'airy, natural, and unposed',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'ravenne-notes',
    coupleTitle: 'Ravenne & Yushan',
    hostFirstName: 'Alanna',
    callDateLabel: 'Friday, November 27',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, November 6, 2027' },
      {
        label: 'Ceremony',
        value: 'At Lakeview Pavilion, at the same venue as your reception',
      },
      {
        label: 'Reception',
        value: 'At Lakeview Pavilion, following your ceremony',
      },
      { label: 'Guests', value: '170 to 175' },
      { label: 'Coverage', value: '10 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'Natural and not overly posed, a little of everything, with a mix of indoor and outdoor moments',
      },
      { label: 'First look', value: 'Yes, a first look' },
      {
        label: 'Vows',
        value:
          'Writing your own, still deciding whether to share them at your first look or during your ceremony',
      },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you were leaning toward with Alanna. Ten full hours with your photo and video team, and a longer cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      '700 plus edited photos',
      'Cinematic highlight film, 7 minutes or longer',
      'Full ceremony film and edited speeches',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
      'Designed album upgrade available for $100',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your highlight film ($350 value)',
      'Free 50 vintage film-style photo edits ($250 value)',
    ],
    bonusDeadlineISO: '2026-11-29T15:30:00-06:00',
    areaLabel: 'Foxborough',
    weddingDateLabel: 'November 6, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/ravenne/venue-1.jpg', '/notes/ravenne/venue-2.jpg'],
    photoCredit: 'Your ceremony and reception venue, Lakeview Pavilion in Foxborough.',
    inspoMention:
      'nostalgic and natural, focused on being present with your loved ones',
    inspoYoutubeId: 'NRMRVCl4YXw',
  },
  {
    slug: 'alexandra-notes',
    coupleTitle: 'Alexandra Von Wald',
    hostFirstName: 'Alanna',
    callDateLabel: 'Friday, November 27',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, October 9, 2027' },
      {
        label: 'Ceremony',
        value: 'At Prospect Park in Hudson, overlooking downtown Hudson',
      },
      {
        label: 'Reception',
        value: 'At Max\'s Social House in Hudson, following your ceremony',
      },
      { label: 'Guests', value: 'Around 120' },
      { label: 'Coverage', value: '6 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'Documentary and very natural, not overly posed, with candid shots and raw moments that look like you and look like the moment',
      },
      {
        label: 'First look',
        value: 'No first look, your first look is down the aisle',
      },
      {
        label: 'Your day',
        value: 'Very casual and laid back, a second wedding for you both, with no wedding party',
      },
    ],
    packageName: 'Halo Essential',
    packageIntro:
      'The customized package you and Alanna landed on. Six hours with your photo and video team, sized to your ceremony and reception, with content creation included.',
    packageFacts: [
      '6 hours of photography and videography coverage',
      'Cinematic highlight film, 5 minutes or longer',
      'Full ceremony film',
      'Content creation included',
      'All of your raw video footage included, yours to keep',
      'Preview gallery within one week of your wedding',
    ],
    bonuses: [
      'Free 50 vintage film-style photo edits',
      'Complimentary drone coverage',
    ],
    bonusDeadlineISO: '2026-11-29T17:00:00-06:00',
    areaLabel: 'Hudson',
    weddingDateLabel: 'October 9, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: [],
    photoCredit: '',
    inspoMention:
      'documentary and very natural, not overly posed, with candid shots and raw moments',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'sarah-notes',
    coupleTitle: 'Sarah Graber',
    hostFirstName: 'Alanna',
    callDateLabel: 'Saturday, November 28',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, August 28, 2027' },
      {
        label: 'Ceremony',
        value: 'Outdoors by the river at Bearsville Theater',
      },
      {
        label: 'Reception',
        value: 'Indoors at Bearsville Theater, at the same venue as your ceremony',
      },
      { label: 'Guests', value: 'Around 180' },
      { label: 'Coverage', value: '8 hours, photography and videography' },
      {
        label: 'Your style',
        value:
          'Authentic and natural, not forced or posed, focused on genuine moments, having fun, and celebrating your relationship',
      },
      {
        label: 'First look',
        value: 'No first look, your first look is walking down the aisle',
      },
      { label: 'Vows', value: 'Writing your own, shared during your ceremony' },
      {
        label: 'Traditions',
        value: 'A traditional Jewish wedding, with a ketubah signing in the morning',
      },
    ],
    packageName: 'Halo Essential',
    packageIntro:
      'The package you were leaning toward with Alanna. Eight hours with your photo and video team, a highlight film, and content creation included, with your edited speeches film and all of your raw footage added in for you.',
    packageFacts: [
      '8 hours of photography and videography coverage',
      '500 plus edited photos',
      'Cinematic highlight film, 5 minutes or longer',
      'Full ceremony film',
      'Edited speeches film, added in for you',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within one week of your wedding',
    ],
    bonuses: [
      'Free 50 vintage film-style photo edits',
      'Complimentary drone coverage',
    ],
    bonusDeadlineISO: '2026-11-30T11:30:00-06:00',
    areaLabel: 'Woodstock',
    areaPortfolioCode: 'hudson-valley-team-1',
    weddingDateLabel: 'August 28, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/sarah/venue-1.jpg', '/notes/sarah/venue-2.jpg'],
    photoCredit: 'Your ceremony and reception venue, Bearsville Theater in Woodstock.',
    inspoMention:
      'authentic and natural, not forced or posed, focused on genuine moments',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'barbara-notes',
    coupleTitle: 'Trey & Geri',
    hostFirstName: 'Alanna',
    callDateLabel: 'Saturday, November 28',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Saturday, February 6, 2027' },
      {
        label: 'Ceremony',
        value: 'Falling River Baptist Church in Brookneal, Virginia, with getting ready at the church',
      },
      {
        label: 'Reception',
        value: 'Southern Granary in Altavista, Virginia, about 30 minutes from your ceremony',
      },
      { label: 'Guests', value: 'No more than 150, invitations still to go out' },
      { label: 'Coverage', value: '10 hours, photography and videography' },
      {
        label: 'Your style',
        value: 'Natural and relaxed, not overly posed, with clear guidance for portraits and family photos',
      },
      {
        label: 'First look',
        value: 'Still being considered, not decided yet',
      },
    ],
    packageName: 'Halo Signature',
    packageIntro:
      'The package you selected with Alanna. Ten full hours with your photo and video team, and a longer cinematic film to relive it.',
    packageFacts: [
      '10 hours of photography and videography coverage',
      '700 plus edited photos',
      'Cinematic highlight film, 7 minutes or longer',
      'Full ceremony film and edited speeches',
      'All of your raw video footage included, yours to keep',
      'Content creation included',
      'Preview gallery within 72 hours of your wedding',
      'Designed album upgrade available for $100',
    ],
    bonuses: [
      'Free Vintage Super 8 highlight film bonus edit ($350 value)',
      'Free +2 minutes added to your highlight film ($350 value)',
      'Free 50 vintage film-style photo edits ($250 value)',
      'Complimentary drone coverage',
    ],
    bonusDeadlineISO: '2026-11-30T15:15:00-06:00',
    areaLabel: 'Altavista',
    areaPortfolioCode: 'virginia-team-1',
    weddingDateLabel: 'February 6, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: ['/notes/barbara/venue-1.jpg', '/notes/barbara/venue-2.jpg'],
    photoCredit: 'Your reception venue, Southern Granary in Altavista.',
  },
  {
    slug: 'lexi-notes',
    coupleTitle: 'Lexi & Jared',
    hostFirstName: 'Alanna',
    callDateLabel: 'Sunday, November 29',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Friday, October 1, 2027' },
      {
        label: 'Ceremony',
        value: 'At The Wilshire Reserve in Lockbourne, Ohio, with getting ready there too',
      },
      {
        label: 'Reception',
        value: 'At The Wilshire Reserve, a mix of indoors and outdoors depending on the weather',
      },
      { label: 'Coverage', value: '9 to 10 hours, photography and videography' },
      {
        label: 'Your style',
        value: 'Laid back and natural, not huge on posed photos, focused on capturing the energy of the day',
      },
      {
        label: 'First look',
        value: 'Leaning toward a first look or first touch, with your vows shared then',
      },
      {
        label: 'Your day',
        value: 'A last dance and a send off to close the night, plus photos with the family car that his dad and grandpa worked on',
      },
    ],
    packageName: 'Halo Essential',
    packageIntro:
      'The package you selected with Alanna. Eight hours with your photo and video team, with content creation included, and extra hours available to add later if you want them.',
    packageFacts: [
      '8 hours of photography and videography coverage',
      'Cinematic highlight film, 5 minutes or longer',
      'Full ceremony film',
      'Content creation included',
    ],
    bonuses: ['Free 50 vintage film-style photo edits'],
    bonusDeadlineISO: '2026-12-01T13:45:00-06:00',
    areaLabel: 'Lockbourne',
    weddingDateLabel: 'October 1, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: [],
    photoCredit: '',
    inspoMention:
      'pretty laid back, not huge on posed photos, and capturing the energy of the day',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
  {
    slug: 'kadeeja-notes',
    coupleTitle: 'Kadeeja Warrad',
    hostFirstName: 'Alanna',
    callDateLabel: 'Sunday, November 29',
    heroLine:
      'Everything from our call, in one place. Your day, your package, your bonuses, and the answers to the questions couples ask us most, plus recent work from the photographers and videographers on your local team.',
    dayFacts: [
      { label: 'Your date', value: 'Sunday, April 25, 2027' },
      {
        label: 'Your venue',
        value:
          'Fox Run, on a golf course. No separate ceremony, just one big Palestinian wedding celebration',
      },
      {
        label: 'Getting ready',
        value: 'At your house, with your family, about 35 minutes from the venue',
      },
      { label: 'Guests', value: 'Around 150' },
      {
        label: 'Coverage',
        value: '10 hours of photography and videography, the coverage you asked about on our call',
      },
      {
        label: 'Your style',
        value: 'A little mix of everything, energetic dancing, natural and not overly posed',
      },
      {
        label: 'Your day',
        value:
          'Your party runs 6 to 11 in the evening, with time set aside at the end for guests to come up on stage and take pictures with you both',
      },
    ],
    packageName: 'Halo Essential',
    packageIntro:
      'The package you and Alanna went through together on the call. Eight hours with your photo and video team, a highlight film, and content creation included.',
    packageFacts: [
      '8 hours of photography and videography coverage',
      '500 plus professionally edited photos',
      'Cinematic highlight film, 5 minutes or longer',
      'Content creation included',
      'Preview gallery, with your full gallery within one week',
    ],
    bonuses: ['Free 50 vintage film-style photo edits'],
    bonusDeadlineISO: '2026-12-01T14:30:00-06:00',
    areaLabel: 'St. Louis',
    weddingDateLabel: 'April 25, 2027',
    films: [
      {
        couple: 'Nelly & Jeremiah',
        note: 'Garden ceremony, draped reception hall, and a sparkler finish.',
        driveId: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB',
        thumb: '/notes/shared/film-nelly.jpg',
      },
      {
        couple: 'Rebecca & David',
        note: 'A colorful garden wedding at a white manor house.',
        driveId: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb',
        thumb: '/notes/shared/film-rebecca.jpg',
      },
    ],
    dayPhotos: [],
    photoCredit: '',
    inspoMention:
      'a little mix of everything, with energetic dancing and natural, not overly posed moments',
    inspoYoutubeId: 'NXG7Rq5cIrQ',
  },
];

export function notesBySlug(slug: string): LeadNotes | undefined {
  return NOTES.find((n) => n.slug === slug);
}
