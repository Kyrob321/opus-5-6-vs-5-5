// All the teaching content lives here, so a teacher can edit the words without touching the 3D code.
// Figures come from the Golden Gate Bridge Highway & Transportation District's published statistics
// (goldengate.org) and PBS American Experience. "About" marks rounded figures.

export const PARTS = {
  towers: {
    name: 'Main towers',
    tag: 'Steel towers · 746 ft tall',
    color: '#c0362c',
    facts: [
      ['746 ft', 'height above the water (227 m)'],
      ['500 ft', 'height above the roadway'],
      ['about 44,000 tons', 'of steel in each tower'],
      ['about 600,000', 'rivets in each tower'],
    ],
    body: `Each tower has two hollow legs joined by cross-braces. A leg is not one solid post: it is a bundle of
      steel boxes called <b>cells</b>, riveted together like a honeycomb. Bethlehem Steel made the pieces in
      Pennsylvania and shipped them through the Panama Canal. Crews stacked them using <b>creeper derricks</b>,
      cranes that climbed the tower as it grew. Above the roadway, four <b>portal struts</b> tie the legs together
      and carry architect Irving Morrow's Art Deco panels.`,
    detail: 'tower',
  },
  cables: {
    name: 'Main cables',
    tag: 'Two cables · 27,572 wires each',
    color: '#d24a33',
    facts: [
      ['36⅜ in', 'diameter of each cable (0.92 m)'],
      ['27,572', 'pencil-thin wires in each cable'],
      ['61', 'strands of wire per cable'],
      ['80,000 miles', 'of wire in total, enough to circle Earth three times'],
    ],
    body: `The cables were not made in a factory and lifted up. They were <b>spun in place</b>, one wire at a time.
      Spinning wheels ran back and forth on a loop of rope from one anchorage, over both towers, to the other,
      each trip laying another wire. Bundles of wires became 61 strands, and the strands were then squeezed by
      hydraulic jacks into one round cable and wrapped in wire to keep out water. Spinning took
      <b>6 months and 9 days</b> (1935–36).`,
    detail: 'cable',
  },
  suspenders: {
    name: 'Suspender ropes',
    tag: 'Vertical ropes every 50 ft',
    color: '#e07a3a',
    facts: [
      ['250', 'pairs of suspender ropes'],
      ['50 ft', 'between each pair'],
      ['2 11/16 in', 'diameter of each rope'],
    ],
    body: `Suspender ropes hang from the main cables and hold up the deck. They loop over steel <b>cable bands</b>
      clamped around the main cable, then drop down to the top of the stiffening truss. They carry the weight of
      the road up to the main cables, which carry it to the towers and anchorages.`,
    detail: 'cable',
  },
  deck: {
    name: 'Deck & stiffening truss',
    tag: 'The road and the steel that stiffens it',
    color: '#b8432f',
    facts: [
      ['4,200 ft', 'main span, the longest in the world until 1964'],
      ['220 ft', 'clearance for ships at high tide'],
      ['25 ft', 'depth of the stiffening truss'],
      ['about 27 ft', 'the deck can swing sideways in strong wind'],
    ],
    body: `Under the road are two deep steel <b>stiffening trusses</b> that stop the deck from bending and twisting.
      Floor beams cross between them, stringers run along them, and a concrete road sits on top. The deck was
      hung <b>outward from both towers at the same pace</b>, so the cables were loaded evenly. A huge
      <b>safety net</b> hung beneath the work and caught 19 men, who called themselves the
      "Halfway to Hell Club".`,
    detail: 'deck',
  },
  piers: {
    name: 'Tower piers & fender',
    tag: 'Foundations in the open ocean',
    color: '#9b9187',
    facts: [
      ['1,100 ft', 'from shore to the south pier'],
      ['110 ft', 'depth of the south foundation below low water'],
      ['9.41 million gal', 'of seawater pumped out of the fender'],
      ['130,000 cu yd', 'of concrete in the San Francisco pier and fender'],
    ],
    body: `The north tower stands on rock close to the Marin shore and was easy. The south tower was the hardest job
      on the bridge: it had to be built in open ocean, against strong tides and swells. Workers ran a
      <b>trestle</b> out from shore, built a giant oval concrete <b>fender</b> wall in the water, then pumped it dry
      like a bathtub and poured the pier inside it, down to bedrock. A ship crashed through the trestle in fog in
      1933, and storms wrecked it again; the crews rebuilt it each time.`,
    detail: 'pier',
  },
  anchorages: {
    name: 'Anchorages',
    tag: 'Concrete blocks that hold the cables',
    color: '#a8a097',
    facts: [
      ['60,000 tons', 'weight of each anchorage'],
      ['150 ft', 'length of an anchorage block'],
      ['62 million lb', 'cable pull each must resist'],
    ],
    body: `The main cables pull inward with enormous force. At each end, the cable dives into a massive concrete
      <b>anchorage</b>. Inside, it spreads apart (the <b>splay</b>) into its 61 strands. Each strand loops around a
      steel shoe tied to <b>eyebars</b>, long steel links buried deep in the concrete. The anchorage's sheer weight
      keeps the cables from pulling it out of the ground. They were the first things built, starting in 1933.`,
    detail: 'anchorage',
  },
  arch: {
    name: 'Fort Point arch',
    tag: 'A steel arch that saved a fort',
    color: '#c0362c',
    facts: [
      ['1861', 'year brick Fort Point was finished'],
      ['Still there', 'the fort now sits right under the bridge'],
    ],
    body: `The original plans would have torn down Fort Point, a Civil War–era brick fort. Chief engineer Joseph Strauss
      redesigned the San Francisco approach with a steel <b>arch</b> that jumps right over it, so the fort still
      stands under the bridge today.`,
    detail: null,
  },
};

export const LABELS = [
  // [part, text, x, y, z] in scene units (1 unit = 10 ft); x>0 is Marin (north), x<0 San Francisco (south)
  ['towers', 'South tower', -210, 78, 0],
  ['towers', 'North tower', 210, 78, 0],
  ['cables', 'Main cable', -105, 40, -6],
  ['suspenders', 'Suspender ropes', 70, 30, 6],
  ['deck', 'Deck & stiffening truss', 0, 19, 7],
  ['piers', 'South pier & fender', -210, 4, 15],
  ['anchorages', 'San Francisco anchorage', -322, 30, 10],
  ['anchorages', 'Marin anchorage', 322, 30, 10],
  ['arch', 'Fort Point arch', -346, 22, 8],
];

// Construction timeline. Slider position s = stage index means "this stage is finished".
export const STAGES = [
  { title: 'The empty strait', when: 'Before 1933',
    text: 'The Golden Gate is a mile-wide strait with fast tides, ocean swells, wind and fog. Experts said no bridge could be built here.' },
  { title: 'Groundbreaking & anchorages', when: 'January 5, 1933',
    text: 'Work starts on the two giant concrete anchorages that will hold the ends of the cables.' },
  { title: 'North tower pier', when: '1933',
    text: 'The north (Marin) pier is built on solid rock close to shore. It is finished by June 1933.' },
  { title: 'South pier in the open ocean', when: '1933 – January 1935',
    text: 'A trestle reaches 1,100 ft out to sea. Crews build an oval concrete fender, pump out 9.41 million gallons of water, and pour the pier inside the dry "bathtub".' },
  { title: 'The steel towers rise', when: '1933 – 1935',
    text: 'Riveted steel cells are stacked by creeper derricks that climb the towers. The north tower finishes first; the south tower tops out in 1935.' },
  { title: 'Spinning the cables', when: 'Oct 1935 – May 1936',
    text: 'Footbridge catwalks are hung, then spinning wheels shuttle back and forth laying 27,572 wires per cable. The wires are squeezed into round cables.' },
  { title: 'Hanging the deck', when: 'June – Nov 1936',
    text: 'Suspender ropes are hung, then the steel deck is built outward from both towers at the same pace, over a safety net.' },
  { title: 'Paving & painting', when: 'Nov 1936 – April 1937',
    text: 'The concrete road is poured, the catwalks and net come down, and the bridge gets its International Orange paint.' },
  { title: 'Opening day', when: 'May 27, 1937',
    text: 'About 200,000 people walk across on Pedestrian Day. Cars follow the next day. Cost: about $35 million.' },
];

// Guided tour: camera position/target in scene units, timeline position, and what to read.
export const TOUR = [
  { s: 8, pos: [-395, 38, 185], tgt: [-60, 34, 0], part: null,
    title: 'Welcome to the Golden Gate Bridge',
    text: 'Opened in 1937, it was the longest suspension bridge in the world. Let\'s see how it was built, piece by piece. Use Next, or drag the view to look around at any time.' },
  { s: 0, pos: [-120, 90, 330], tgt: [0, 0, 0], part: null,
    title: '1932: an impossible place',
    text: 'The strait is about a mile wide and over 300 ft deep in the middle. Tides rush through at several knots, and fog rolls in from the Pacific.' },
  { s: 1, pos: [-260, 45, 90], tgt: [-322, 14, 0], part: 'anchorages',
    title: 'Step 1 · Anchorages',
    text: 'First come the anchorages: 60,000-ton concrete blocks at each shore that will hold the cable ends.' },
  { s: 3, pos: [-150, 22, 70], tgt: [-210, -4, 0], part: 'piers',
    title: 'Step 2 · Piers',
    text: 'The south pier is built 1,100 ft out in the ocean inside a concrete fender that was pumped dry like a bathtub.' },
  { s: 4, pos: [-130, 60, 120], tgt: [-210, 45, 0], part: 'towers',
    title: 'Step 3 · Towers',
    text: 'Steel cells are riveted into two 746-ft towers. Creeper cranes climb them as they grow.' },
  { s: 4.6, pos: [-236, 82, 22], tgt: [-150, 62, 0], part: 'cables',
    title: 'Step 4 · Spinning the cables',
    text: 'Watch the spinning wheels run along the catwalks. Each trip lays more wire. 27,572 wires make one cable.' },
  { s: 5.6, pos: [-90, 40, 80], tgt: [-180, 24, 0], part: 'deck',
    title: 'Step 5 · Hanging the deck',
    text: 'The deck grows outward from both towers at once, so the cables are pulled evenly. The safety net hangs below.' },
  { s: 8, pos: [-40, 25.0, -1.6], tgt: [210, 48, 0], part: 'deck',
    title: 'Step 6 · Opening day',
    text: 'Paved, painted International Orange, and open. You are on the roadway, about 220 ft above the water, looking toward the north tower.' },
  { s: 8, pos: [-262, 4, 205], tgt: [-192, -8, 0], part: null, section: true,
    title: 'Cut-away: the whole bridge in section',
    text: 'Section view slices away the near half of the water and ground. You can see how deep the south pier goes and how the seabed drops in the middle.' },
  { s: 8, pos: [-395, 38, 185], tgt: [-60, 34, 0], part: null,
    title: 'Your turn',
    text: 'Click any label to learn about that part, then open the Detail lab for cut-aways and exploded views of the cable, tower, deck, pier and anchorage.' },
];

// Detail lab models: labels for each sub-part, by id used in detail.js
export const DETAILS = {
  cable: {
    name: 'Main cable',
    intro: 'A short piece of one main cable, with a cable band and suspender ropes. Cut-away slices the wrapping off; Explode pulls the 61 strands apart.',
    labels: {
      wrap: ['Wrapping wire', 'Soft wire wound tightly around the cable, then painted, to seal out salt air.'],
      strand: ['Strand (one of 61)', 'Each strand is a bundle of about 452 parallel wires.'],
      wire: ['Single wire', 'Galvanized steel, 0.192 in (4.9 mm) thick, about as thick as a pencil lead.'],
      band: ['Cable band', 'A bolted steel clamp. The suspender ropes loop over it.'],
      susp: ['Suspender ropes', 'A pair of 2 11/16-in steel ropes, carrying the deck below.'],
    },
  },
  tower: {
    name: 'Tower leg',
    intro: 'A section of one tower leg. Cut-away removes the outer plates to show the honeycomb of steel cells; Explode lifts the tiers apart the way they were stacked.',
    labels: {
      plate: ['Outer cover plates', 'Steel plates forming the stepped Art Deco face of the leg.'],
      cell: ['Steel cells', 'Hollow riveted boxes, each about 3½ ft square, bundled like a honeycomb.'],
      rivet: ['Rivets', 'Red-hot rivets were tossed to workers, caught in a cone, and hammered in. About 600,000 per tower.'],
      shaft: ['Elevator shaft', 'Some cells are left open inside for an elevator and ladders.'],
      splice: ['Splice tier', 'Cells were joined end to end in staggered tiers so no weak joint lines up.'],
    },
  },
  deck: {
    name: 'Deck section',
    intro: 'One 50-ft panel of the deck. Cut-away slices it lengthwise; Explode separates the layers from the road down to the safety net.',
    labels: {
      slab: ['Concrete roadway', 'The paved road, six lanes wide (62 ft between curbs).'],
      stringer: ['Stringers', 'Steel beams running along the bridge, holding the slab.'],
      floorbeam: ['Floor beam', 'Cross trusses that carry the stringers out to the two main trusses.'],
      truss: ['Stiffening trusses', 'Two 25-ft-deep steel trusses that keep the deck from bending and twisting.'],
      bracing: ['Lateral bracing', 'X-bracing under the deck, strengthened in 1954 against wind.'],
      walk: ['Sidewalk & railing', 'Sidewalks run outside the trusses on both sides.'],
      susp: ['Suspender ropes', 'Attach to the top of each truss panel point.'],
      net: ['Safety net', 'Hung below during construction. It saved 19 workers.'],
    },
  },
  pier: {
    name: 'South pier foundation',
    intro: 'A slice through the south pier. Explode shows the order it was built: fender ring, pump out, pier, then the tower base on top.',
    labels: {
      water: ['Open ocean', 'Strong tides and swells made this the hardest job on the bridge.'],
      rock: ['Bedrock (serpentine)', 'The footings go about 20 ft into solid rock.'],
      silt: ['Sand & mud', 'Dredged away to reach bedrock.'],
      fender: ['Concrete fender', 'An oval wall built first, then pumped dry: 9.41 million gallons.'],
      pier: ['Pier concrete', 'Poured inside the dry fender, down to 110 ft below low water.'],
      base: ['Tower base', 'Steel base slabs bolted to the pier carry the tower legs.'],
    },
  },
  anchorage: {
    name: 'Anchorage',
    intro: 'Inside an anchorage. Cut-away opens the concrete; Explode lifts it away to show how the cable is tied down.',
    labels: {
      block: ['Anchorage concrete', 'About 60,000 tons. Its weight resists 62 million pounds of pull.'],
      cable: ['Main cable', 'Enters the anchorage housing at an angle.'],
      splay: ['Splay saddle', 'Where the cable spreads apart into its 61 strands.'],
      strands: ['Strands fanning out', 'Each strand loops around a steel strand shoe.'],
      eyebar: ['Eyebar chains', 'Long steel links buried deep in the concrete, holding the strand shoes.'],
    },
  },
};
