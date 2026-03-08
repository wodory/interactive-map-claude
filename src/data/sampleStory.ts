import type { StoryData, GeoPoint } from '@/types/story'

/**
 * Generate smooth path segments between two points
 * using intermediate waypoints for natural-looking routes
 */
function generatePath(from: GeoPoint, to: GeoPoint, waypoints: GeoPoint[] = []): GeoPoint[] {
  return [from, ...waypoints, to]
}

export const sampleStory: StoryData = {
  title: 'The European Journey',
  subtitle: 'An Interrail Adventure',
  tagline: 'Across borders, beyond boundaries — a solo journey through the heart of Europe.',
  heroImage: 'https://images.unsplash.com/photo-1473951574080-01fe45ec8643?w=1920&q=80',
  introQuote: 'The train passes only once.',
  mapStyle: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
  trailColor: '#cbd5e1',
  trailVisitedColor: '#10b981',
  sections: [
    {
      id: 'florence',
      title: 'The Beginning',
      subtitle: 'Where it all started',
      location: 'Florence, Italy',
      content: `A cold and rainy day of a strange warm summer. Saturday, August 6th — the first train, taken in solitude, for a one-way journey towards the World. The train departed at 8:30 AM from Campo Di Marte station in Florence. The night before, I had said goodbye to my brother and finished packing my 65L backpack for the adventure awaiting me. I was "ready."

My parents and I arrived at the station at exactly 8 o'clock, crossing Florence during one of the rare (and violent) summer storms. It was cold, nothing like the 35°C of the previous day. My mother's eyes were already glistening, while my head was already filled with thoughts, doubts, and fears.

Suddenly, the loudspeaker interrupted everything: my train had arrived. Slowly, I climbed the stairs to the platform, feeling all the weight of the backpack and a mind wrapped in a whirlwind of thoughts. It was time to leave.`,
      images: [
        {
          src: 'https://images.unsplash.com/photo-1543429258-0e0610e23bb2?w=800&q=80',
          alt: 'Florence panoramic view',
          caption: 'The Florentine skyline at dawn — the city where the journey began.'
        }
      ],
      mapView: {
        center: { lng: 11.2558, lat: 43.7696 },
        zoom: 10,
        pitch: 40,
        bearing: -15
      },
      pathSegment: generatePath(
        { lng: 11.2558, lat: 43.7696 },
        { lng: 10.9917, lat: 45.4384 },
        [
          { lng: 11.3394, lat: 44.4949 },
          { lng: 11.0097, lat: 44.8015 },
        ]
      )
    },
    {
      id: 'innsbruck',
      title: 'New Horizons',
      subtitle: 'First steps abroad',
      location: 'Innsbruck, Austria',
      content: `After a pit stop in Verona to change trains, I crossed the Italian-Austrian border and saw the Alps still covered in snow. After an hour, I saw the valley. Finally, Innsbruck!

It was around 3 PM. I stepped out of the station and was met with an incredible spectacle. A new city, a wonderful landscape, and a language I knew very little of! I was excited and truly happy! Despite the fatigue, I was eager to explore the city and nearby places.

The center of Innsbruck was very charming, full of tourists, but moving into the inner squares I found the people who actually live in Innsbruck — wonderful people. In a square with a monument at its center, some guys were skateboarding and doing BMX. Not being able to join them, I enjoyed the show as a spectator, still managing to befriend them!`,
      images: [
        {
          src: 'https://images.unsplash.com/photo-1516550893923-42d28e5677af?w=800&q=80',
          alt: 'Innsbruck city center',
          caption: 'The entrance to Innsbruck\'s old town — a masterpiece of Alpine architecture.'
        }
      ],
      mapView: {
        center: { lng: 11.3928, lat: 47.2692 },
        zoom: 11,
        pitch: 50,
        bearing: 20
      },
      pathSegment: generatePath(
        { lng: 10.9917, lat: 45.4384 },
        { lng: 11.3928, lat: 47.2692 },
        [
          { lng: 11.3548, lat: 46.4983 },
          { lng: 11.4042, lat: 47.0072 },
        ]
      )
    },
    {
      id: 'munich',
      title: 'Further Away',
      subtitle: 'Deeper into Europe',
      location: 'Munich, Germany',
      content: `At 7 AM I left Innsbruck behind to head towards Munich! The tiredness from the previous day was making itself felt, but I gritted my teeth enduring the headache. The train from Innsbruck's central station passes through the Alps still covered in snow and showed me wonderful landscapes! Everything looked very Narnia-like!

In Munich, it was my first time staying at a hostel. It was strange, but I was pleasantly surprised. I managed to discover a beautiful environment, with fantastic people from all over the world.

Munich is truly a beautiful city and deserves to be discovered on foot! Full of museums, history, and parks... Home of BMW and "beer," it couldn't be anything but a lively city!`,
      images: [
        {
          src: 'https://images.unsplash.com/photo-1595867818082-083862f3d630?w=800&q=80',
          alt: 'Munich Marienplatz',
          caption: 'The Neues Rathaus from its interior, on one of the most beautiful summer days!'
        }
      ],
      mapView: {
        center: { lng: 11.5820, lat: 48.1351 },
        zoom: 10,
        pitch: 30,
        bearing: -10
      },
      pathSegment: generatePath(
        { lng: 11.3928, lat: 47.2692 },
        { lng: 11.5820, lat: 48.1351 },
        [
          { lng: 11.4566, lat: 47.7371 },
        ]
      )
    },
    {
      id: 'vienna',
      title: 'A Feeling of Home',
      subtitle: 'Imperial grandeur',
      location: 'Vienna, Austria',
      content: `The route from Munich to Vienna seemed to transport me to another world, full of forests, valleys dominated by castles, and snow-capped mountains. I arrived in Vienna with weather forecasting a storm.

Perhaps 3 days in Vienna aren't enough. I visited the main museums (housed in stunning structures), sneaked into theaters where the most important orchestras perform, and explored the library in the old imperial palace. Strangely, I felt very at ease walking around Vienna — by bike, by bus, and on foot. It felt a lot like Florence, everything concentrated in the center.

The Gothic cathedral in the heart of Vienna is a masterpiece of architecture! The emotions it evokes are incredible — lightning, dim light, clouds, and the mistral wind creating a dark and eerie atmosphere.`,
      images: [
        {
          src: 'https://images.unsplash.com/photo-1516550893923-42d28e5677af?w=800&q=80',
          alt: 'Vienna Belvedere Palace',
          caption: 'The Belvedere Palace — its majesty remains unchanged regardless of the weather.'
        }
      ],
      mapView: {
        center: { lng: 16.3738, lat: 48.2082 },
        zoom: 10,
        pitch: 35,
        bearing: 15
      },
      pathSegment: generatePath(
        { lng: 11.5820, lat: 48.1351 },
        { lng: 16.3738, lat: 48.2082 },
        [
          { lng: 13.0550, lat: 48.1860 },
          { lng: 14.2858, lat: 48.3069 },
          { lng: 15.4395, lat: 48.1845 },
        ]
      )
    },
    {
      id: 'prague',
      title: 'City Marathons',
      subtitle: 'Running through history',
      location: 'Prague, Czech Republic',
      content: `I left Vienna behind and headed towards Prague. The route through the Czech Republic was wonderful — for many kilometers, we followed the course of a river through a forest.

At the hostel (practically in the center), I met four incredible guys with whom I'd share the room. They were fantastic! In the evenings we went out together, and during the day we had fun running city marathons between the castle, downtown, and the parks.

In Prague, I discovered why travelers prefer hostels: the real advantage isn't economic — it's human. Prague is a city where you can listen to street artists in suggestive panoramas, talk with people from other cultures, and walk for an entire day through one of the most beautiful cities in Europe without ever getting tired.`,
      images: [
        {
          src: 'https://images.unsplash.com/photo-1541849546-216549ae216d?w=800&q=80',
          alt: 'Charles Bridge Prague',
          caption: 'Charles Bridge... full of street artists and small market stalls.'
        }
      ],
      mapView: {
        center: { lng: 14.4378, lat: 50.0755 },
        zoom: 10,
        pitch: 45,
        bearing: -25
      },
      pathSegment: generatePath(
        { lng: 16.3738, lat: 48.2082 },
        { lng: 14.4378, lat: 50.0755 },
        [
          { lng: 15.6259, lat: 48.8206 },
          { lng: 14.9688, lat: 49.3955 },
        ]
      )
    },
    {
      id: 'berlin',
      title: 'First Turning Point',
      subtitle: 'Immensely unique',
      location: 'Berlin, Germany',
      content: `"Let's go to Berlin!" was the phrase that jumped into my mind the moment the train left the station. In Berlin, I found a friendly face — my personal tour guide for several days, showing me parts of Berlin that aren't indicated anywhere unless you live there.

The incredible thing was the hostel located about 1km from Alexanderplatz — a truly prime position! Despite the slightly "rigid" August temperatures (only 10°C in the evening), I had the chance to visit the German parliament, the TV tower, the Shoah memorial, and almost all the other monuments.

A special note for the Shoah memorial: the emotions it evokes are incredible. Entering the "labyrinth" creates a sense of solitude and dispersion that, combined with the play of shadows from the taller blocks, creates a dark and eerie atmosphere completing the remembrance.`,
      images: [
        {
          src: 'https://images.unsplash.com/photo-1560969184-10fe8719e047?w=800&q=80',
          alt: 'Berlin Brandenburg Gate',
          caption: 'Berlin — immensely unique, full of history and incredible people.'
        }
      ],
      mapView: {
        center: { lng: 13.4050, lat: 52.5200 },
        zoom: 10,
        pitch: 30,
        bearing: 5
      },
      pathSegment: generatePath(
        { lng: 14.4378, lat: 50.0755 },
        { lng: 13.4050, lat: 52.5200 },
        [
          { lng: 13.7373, lat: 51.0504 },
          { lng: 13.4049, lat: 51.7592 },
        ]
      )
    },
    {
      id: 'amsterdam',
      title: 'Venice of the North',
      subtitle: 'Canals and freedom',
      location: 'Amsterdam, Netherlands',
      content: `The journey from Berlin to Amsterdam was pleasant despite being one of the longest — about 6 hours through the northern countryside. Arriving at the central station, the weather was typical Dutch: rain.

On the ferry, I met someone who would become the hostel's local guide the next day for visiting central Amsterdam. She told me that the following days would be sunny — something rare in the Netherlands with only about 60 sunny days per year.

I also found other travelers to share the days with, including a pedal boat trip through the central canals — the most affordable way to navigate the canals! In my opinion, an absolute must!`,
      images: [
        {
          src: 'https://images.unsplash.com/photo-1534351590666-13e3e96b5017?w=800&q=80',
          alt: 'Amsterdam canals',
          caption: 'Pedal boating through the canals — the best way to see Amsterdam!'
        }
      ],
      mapView: {
        center: { lng: 4.9041, lat: 52.3676 },
        zoom: 10,
        pitch: 35,
        bearing: -30
      },
      pathSegment: generatePath(
        { lng: 13.4050, lat: 52.5200 },
        { lng: 4.9041, lat: 52.3676 },
        [
          { lng: 11.0511, lat: 52.2689 },
          { lng: 8.8017, lat: 52.2799 },
          { lng: 6.8833, lat: 52.2216 },
        ]
      )
    },
    {
      id: 'paris',
      title: 'Atop Europe',
      subtitle: 'City of emotions',
      location: 'Paris, France',
      content: `As soon as I arrived in the afternoon, I knew exactly where to go: Arc de Triomphe, Champs-Élysées, Eiffel Tower. The day was splendid and promised a spectacular sunset. From where could I ever watch the sunset in Paris? At the top of the tower.

The show was magnificent, unique. The only thing missing was sharing it with someone special, physically there, living the moment. I truly cannot understand how people say Paris isn't a beautiful city. I dare anyone to climb the Eiffel Tower, enjoy the sunset, and remain unmoved by the 360-degree spectacle.

The architecture of Paris is pure art, poetry made into streets and neighborhoods. Everything seems to be in the right place, with the right light... just waiting for your gaze to rest on that detail at the most opportune moment.`,
      images: [
        {
          src: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=80',
          alt: 'Paris Eiffel Tower at sunset',
          caption: 'The Paris skyline should be a UNESCO World Heritage site.'
        }
      ],
      mapView: {
        center: { lng: 2.3522, lat: 48.8566 },
        zoom: 10,
        pitch: 45,
        bearing: 10
      },
      pathSegment: generatePath(
        { lng: 4.9041, lat: 52.3676 },
        { lng: 2.3522, lat: 48.8566 },
        [
          { lng: 3.7174, lat: 51.0544 },
          { lng: 3.0573, lat: 50.6292 },
          { lng: 2.3522, lat: 49.8941 },
        ]
      )
    },
    {
      id: 'barcelona',
      title: 'Architecture & Storm',
      subtitle: 'Gaudí under the rain',
      location: 'Barcelona, Spain',
      content: `Barcelona was a strongly desired stop, but alas, the weather wasn't kind: only 1 sunny day out of 3. What compromised everything was my travel fatigue, but the enthusiasm of the journey kept me going.

The architecture of Barcelona is extremely elegant. The Sagrada Familia is a masterpiece — the play of light inside is unique. I spent an hour admiring the changing light inside the church. Despite the weather, I explored the coast on a rented scooter, riding along the panoramic road overlooking the Mediterranean.

One of my crazy ideas in Barcelona was to rent a scooter and ride the coastal road south. A magnificent road — and my first time on a scooter! I found a hidden cove where the sun finally peeked through.`,
      images: [
        {
          src: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?w=800&q=80',
          alt: 'Sagrada Familia Barcelona',
          caption: 'Inside the Sagrada Familia — a mystical play of light, truly one of a kind!'
        }
      ],
      mapView: {
        center: { lng: 2.1734, lat: 41.3851 },
        zoom: 10,
        pitch: 40,
        bearing: -20
      },
      pathSegment: generatePath(
        { lng: 2.3522, lat: 48.8566 },
        { lng: 2.1734, lat: 41.3851 },
        [
          { lng: 2.1540, lat: 46.5827 },
          { lng: 1.4437, lat: 43.6047 },
          { lng: 1.9223, lat: 42.5075 },
        ]
      )
    },
    {
      id: 'marseille',
      title: 'The Last Sunset',
      subtitle: 'Journey\'s end',
      location: 'Marseille, France',
      content: `Leaving Barcelona behind, I headed to Marseille for the return home. Arrived in the warm and small Marseille, the goal was a swim in the sea. I left my backpack at an Airbnb and dove into the nearest beach, floating (doing the dead man's float) until sunset.

The sunset scene was the climax — suddenly, a large cruise ship offshore overlapped with the sun's silhouette, creating a partial "eclipse"! Unique.

There, I finally understood that my journey was ending. The return trip from Marseille to Florence was full of thoughts and reflections. I had met people from all over the world, eliminated my shyness, opened my mind to other cultures, and traveled alone without any limits. I felt incredibly good about myself.

Take only memories, leave only footprints. — Chief Seattle`,
      images: [
        {
          src: 'https://images.unsplash.com/photo-1568979465953-d1a67ec671e4?w=800&q=80',
          alt: 'Marseille sunset over the sea',
          caption: 'The last sunset — where the journey found its meaning.'
        }
      ],
      mapView: {
        center: { lng: 5.3698, lat: 43.2965 },
        zoom: 10,
        pitch: 35,
        bearing: 30
      },
      pathSegment: generatePath(
        { lng: 2.1734, lat: 41.3851 },
        { lng: 5.3698, lat: 43.2965 },
        [
          { lng: 3.1769, lat: 42.1969 },
          { lng: 3.8772, lat: 43.6108 },
        ]
      )
    }
  ]
}
