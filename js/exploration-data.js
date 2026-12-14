/* ═══════════════════════════════════════════════════════════════════════
   DESIGN EXPLORATION — archive data

   Single source of truth, read by two places:

     exploration.html  renders every set in full.
     index.html        rotates the homepage card through the shots flagged
                       `card: true` (see "DESIGN EXPLORATION CARD" there).

   Adding work means adding one line here. Nothing else needs touching.

   Per set:
     id       anchor
     name     header
     ratio    the shape the work in this set is in, as a CSS aspect-ratio.
              Every cell in the set is cut to it, so nothing is cropped much
              and the rows still line up. Photographs here are 3:4, the
              collages are square. Defaults to 3 / 4 if left out.

   Per item:
     src      image path            (use `vid` + `poster` instead for video)
     span     grid columns out of 12
     rows     grid rows (omit, or 2 for the opener)
     ratio    only for a piece shot in a different shape to the rest of its
              set. Overrides the set ratio for that one cell. Rows are auto,
              so the row simply gets taller and the opener beside it follows.
     alt      accessible description — write one for every item
     title    lightbox heading
     desc     lightbox body, optional: falls back to `alt`
     card     opt this shot into the homepage card rotation
     cardPos  background-position for that rotation: top | center | bottom

   The titles below name what is in the frame and nothing more, because that
   is all the files themselves can tell you. Where a piece has a real name or
   a story behind it, replace the title and add a `desc` — those are the two
   fields the lightbox reads, and nothing else has to change.

   `card` is a curation gate, not a default: only flag shots that still read
   as a wide, dimmed backdrop with type sitting over them. cardPos is always
   explicit so the crop is a decision per image rather than a guess.

   Each set opens on one cell at span 8 / 2 rows and runs on in span 4 cells.
   Those two are the same shape as each other, so the opener reads as four
   times the picture rather than a different crop of one. Three span 4 cells
   fill a row, which is why the sets come in multiples of three.
═══════════════════════════════════════════════════════════════════════ */
window.EXPLORATION = {
  title: "DESIGN EXPLORATION",
  standfirst: "A project doesn't need to become a full case study to be worth showing. Here are a few other pieces of work I'm proud of.",

  sets: [
    {
      id: "photography",
      name: "PHOTOGRAPHY",
      /* every frame in this set is shot 3:4 */
      ratio: "3 / 4",
      items: [
        { src: "images/photo_snowy.jpg", span: 8, rows: 2, card: true, cardPos: "center",
          title: "Snow Line",
          alt: "Tall pines on a snow-covered slope, shot into a deep blue winter sky" },
        { src: "images/photo_lake.jpg", span: 4, card: true, cardPos: "center",
          title: "Clear Water",
          alt: "An alpine lake at low angle, submerged boulders visible through clear water, mountains on the far shore" },
        { src: "images/photo_forest.jpg", span: 4, card: true, cardPos: "center",
          title: "Golden Hour",
          alt: "A lakeside park at golden hour, a shelter and wild grasses in the foreground" },
        { src: "images/photo_street.jpg", span: 4, card: true, cardPos: "center",
          title: "Blue Hour",
          alt: "An empty city intersection at blue hour, bare trees and a lit streetlamp above the crosswalk" },
        { src: "images/photo_shop.jpg", span: 4, card: true, cardPos: "center",
          title: "Fluorescent",
          alt: "A narrow convenience store aisle under fluorescent light, snack racks facing a drinks cooler" },
        { src: "images/photo_triangle.jpg", span: 4, card: true, cardPos: "center",
          title: "Lattice",
          alt: "A dense lattice of copper struts photographed close, triangles repeating to the frame edge" }
      ]
    },

    {
      id: "graphic-work",
      name: "GRAPHIC WORK",
      /* all of these were made square */
      ratio: "1 / 1",
      items: [
        { src: "images/gw-hicollage.jpg", span: 8, rows: 2, card: true, cardPos: "top",
          title: "Dialog Heads",
          alt: "A cut-paper collage: two figures with Photoshop dialog boxes torn in place of their heads, over magazine type" },
        { src: "images/gw-hicollage2.jpg", span: 4, card: true, cardPos: "bottom",
          title: "Watcher",
          alt: "A cut-paper collage of a figure in heels under a purple shape with drawn eyes, set against inverted landscape scraps" },
        { src: "images/gw-digicollage.jpg", span: 4,
          title: "Layer Styles",
          alt: "A digital collage of a blue robot figure over a magenta thermal background, layered with old layer-style labels" },
        { src: "images/gw-gemini.jpg", span: 4,
          title: "Gemini",
          alt: "An abstract figure cut from white paper shapes on a deep red foil ground" },
        { src: "images/gw-siega.jpg", span: 4, card: true, cardPos: "center",
          title: "SiEGA",
          alt: "The SiEGA logo: a gold geometric rosette above a gradient wordmark on navy" },
        { src: "images/gw-cartoon.jpg", span: 4, card: true, cardPos: "top",
          title: "Cardigan",
          alt: "A full-body character illustration of a girl in a cropped cardigan and light jeans, drawn on cream" }
      ]
    },

    {
      id: "side-quests",
      name: "SIDE QUESTS",
      /* The one set where the three pieces were not shot alike: 4:5, 3:4 and a
         square clip. The set ratio is the armour's own, and the other two
         carry theirs on the item, so nothing here is trimmed to suit a
         neighbour. The right-hand column ends up uneven on purpose. */
      ratio: "4 / 5",
      items: [
        { src: "images/sq-mando.jpg", span: 8, rows: 2, card: true, cardPos: "top",
          title: "Mandalorian Armour",
          alt: "A finished Mandalorian armour build in black and yellow, worn and photographed outdoors against brick" },
        { src: "images/sq-prime.jpg", span: 4, ratio: "3 / 4", card: true, cardPos: "center",
          title: "Optimus Prime",
          alt: "An Optimus Prime model kit assembled and posed with sword and shield" },
        { vid: "videos/sq-crape.mp4", poster: "videos/sq-crape-poster.jpg", span: 4, ratio: "1 / 1",
          title: "Ultrasonic Sensor",
          alt: "An Arduino wired on a breadboard with an ultrasonic sensor, responding as a hand moves past it" }
      ]
    }
  ]
};
