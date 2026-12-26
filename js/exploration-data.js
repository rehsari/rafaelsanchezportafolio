/* ═══════════════════════════════════════════════════════════════════════
   DESIGN ARCHIVE — archive data

   Single source of truth, read by two places:

     exploration.html  renders every item into one mixed grid.
     index.html        rotates the homepage card through the shots flagged
                       `card: true` (see "DESIGN ARCHIVE CARD" there).

   Adding work means adding one line here. Nothing else needs touching.

   ── Tags, not sets ──
   This used to be three sealed sets: photography, then graphic work, then
   side quests, each behind its own sticky header. That shape sorted the work
   by medium and then made you read it in that order, which put every
   photograph in one block and every collage in another — the opposite of how
   the work actually sits in a sketchbook.

   So the sets are gone and every piece carries `tags` instead. The grid runs
   as one mixed stream and the filter bar narrows it. A piece can hold more
   than one tag, which is the point: the Arduino rig is technical and a hobby,
   the lattice is a photograph and a structure.

   The tag list and its order live in `tags` below. Order there is the order
   of the filter bar.

   Per item:
     src      image path            (use `vid` + `poster` instead for video)
     tags     one or more tag ids from `tags` — write at least one
     ratio    the shape the piece was made in, as a CSS aspect-ratio.
     alt      accessible description — write one for every item
     title    lightbox heading
     desc     lightbox body, optional: falls back to `alt`. [words](address)
              makes a link, here and in `credit`
     credit   whose work this was made from, on a small line under `desc`
     card     opt this shot into the homepage card rotation
     cardPos  background-position for that rotation: top | center | bottom
     featured raise this piece into the sheet's top tier
     label    a short tag set on the piece in the grid, e.g. "New addition"
     fullVid  with fullPoster: a longer cut for the viewer, when opening the
              piece should show more than its cell in the grid does
     whole    show all of it in the grid, never cropped. The value is the
              colour behind it: use the picture's own background

   ── On widths, and why there is no longer a `span` ──
   Each item used to carry a column width, and the grid packed those with
   `grid-auto-flow: dense`. Dense can only drop a later piece into a hole it
   actually fits in, and with plates of two different ratios above a stream of
   squares and 3:4 frames there was never a piece the right shape for the hole,
   so the sheet ran with a void in the middle of it.

   Widths are a property of the layout now, not of the work. exploration.html
   groups the pieces into bands whose widths sum to the full column count
   exactly and places every cell on explicit lines, so there is nothing left for
   a width here to get wrong. See "Laying out the sheet" there.

   `ratio` survives that, but its job changed. Every picture in the grid runs
   `object-fit: cover`, so the ratio was never the crop — it is the shape of the
   box. It now sets a featured plate's height, and contributes to the height of
   an ordinary row as the mean of its members'. A row of squares comes out
   shorter than a row of 3:4 frames, which is where the vertical rhythm in the
   sheet comes from.

   ── On `featured` ──
   A featured piece takes half the sheet and stands two mates tall, with four of
   them stacked beside it. Keep this to two or three.

   Nothing in the grid carries its title: these were composed, and a caption
   laid over a photograph covers the photograph. `label` is the one exception
   and it only means something while it is rare, so move it to the newest piece
   rather than adding another.

   `card` is a curation gate, not a default: only flag shots that still read
   as a wide, dimmed backdrop with type sitting over them. cardPos is always
   explicit so the crop is a decision per image rather than a guess.

   Order is the order on the page. It is deliberately interleaved — a photo,
   a collage, a build — so that the unfiltered grid reads as a contact sheet
   rather than three stacked chapters. Filtering by a tag pulls one thread
   back out of it.
═══════════════════════════════════════════════════════════════════════ */
window.EXPLORATION = {
  title: "DESIGN ARCHIVE",

  /* The standfirst is three fields rather than one string because a link
     follows it, and a link is a node. Built as nodes in exploration.html
     rather than dropped in as innerHTML, so nothing in this file can end up
     being parsed as markup. */
  standfirst: "Worth showing, even without a case study.",
  standfirstLink: "",
  standfirstLinkHref: "/#works",
  standfirstTail: "",

  /* The filter bar, in order. "All" is added by the page, not listed here.

     The filters are additive: pressing two tags shows the union of both, so
     these do not have to carve the archive into non-overlapping boxes. That
     is what lets "Design" and "Illustration" both exist without a border
     dispute — Design is the graphic and typographic work, Illustration is
     the drawn and hand-made image, and anything that is honestly both just
     carries both ids.

     "Modeling" rather than "3D", because the thread here is work that ends
     up with a form you can turn around: a kit built, armour fabricated, a
     solid modelled. "3D" names a file format. This names the craft, and it
     holds the physical builds and any CAD that follows in one place. */
  tags: [
    { id: "photos",       name: "Photos" },
    { id: "design",       name: "Design" },
    { id: "illustration", name: "Illustration" },
    { id: "modeling",     name: "Modeling" },
    { id: "technical",    name: "Technical" },
    { id: "hobbies",      name: "Hobbies" }
  ],

  items: [
    /* The opener. Half the sheet wide and two mates tall is already four times
       the area of anything beside it, which is all the word "featured" has to
       buy — a plate any wider would open the archive as one photograph with a
       grid underneath it. */
    { vid: "videos/spider-mask.mp4", poster: "videos/spider-mask-poster.jpg",
      fullVid: "videos/spider-mask-mechanism.mp4", fullPoster: "videos/spider-mask-mechanism-poster.jpg",
      tags: ["modeling", "technical", "hobbies"], ratio: "3 / 4",
      featured: true, label: "New addition",
      title: "Spider-Man Mask",
      desc: "A wearable mask with animated lenses, adapted from an [existing design](https://www.etsy.com/listing/1877528437) and redesigned to work at 93% scale. I reworked the servo mechanism, built a custom ESP32 wiring setup, and fabricated a custom mask.",
      credit: "Original mask design: [CoolhelmetStudio](https://www.etsy.com/shop/CoolhelmetStudio)",
      alt: "A person in a Spider-Man mask filming in a mirror, the white eyes widening and narrowing" },

    { src: "images/photo_snowy.jpg", tags: ["photos"], ratio: "3 / 4",
      card: true, cardPos: "center",
      title: "Winter Pines",
      desc: "A snowy forest in Lake Tahoe, photographed in 2023 and edited in Lightroom.",
      alt: "Tall pines on a snow-covered slope, shot into a deep blue winter sky" },

    { src: "images/gw-hicollage.jpg", tags: ["illustration", "design"], ratio: "1 / 1",
      card: true, cardPos: "top",
      title: "Photoshop Lessons",
      desc: "A mixed-media collage combining magazine cutouts with Photoshop dialog boxes, blending traditional collage techniques with digital imagery.",
      alt: "A cut-paper collage: two figures with Photoshop dialog boxes torn in place of their heads, over magazine type" },

    { src: "images/sq-mando.jpg", tags: ["modeling", "hobbies", "design"], ratio: "4 / 5",
      card: true, cardPos: "top", featured: true,
      title: "Mandalorian Armour",
      desc: "A 3D-printed Mandalorian armour build using [existing models](https://www.etsy.com/listing/769198455), with a personalized color scheme and hand-sanded, painted, and finished surfaces. Made for Halloween 2025.",
      credit: "Helmet model: [AlterEgoArmory](https://www.etsy.com/shop/AlterEgoArmory)",
      alt: "A finished Mandalorian armour build in black and yellow, worn and photographed outdoors against brick" },

    { src: "images/photo_lake.jpg", tags: ["photos"], ratio: "3 / 4",
      card: true, cardPos: "center",
      title: "Tahoe Shores",
      desc: "A photograph of Lake Tahoe, taken in 2023 and edited in Lightroom.",
      alt: "An alpine lake at low angle, submerged boulders visible through clear water, mountains on the far shore" },

    { vid: "videos/sq-crape.mp4", poster: "videos/sq-crape-poster.jpg",
      tags: ["technical", "hobbies"], ratio: "16 / 9",
      title: "Crapp-E",
      desc: "My first-ever Arduino project, exploring physical computing through an ultrasonic sensor that responds to nearby movement.",
      alt: "An Arduino wired on a breadboard with an ultrasonic sensor, responding as a hand moves past it" },

    { src: "images/gw-siega.jpg", tags: ["design"], ratio: "1 / 1",
      card: true, cardPos: "center",
      title: "SiEGA",
      desc: "A logo designed for AeroAI in 2021, featuring a geometric symbol inspired by a drone propeller. Created in Illustrator.",
      alt: "The SiEGA logo: a gold geometric rosette above a gradient wordmark on navy" },

    { src: "images/photo_triangle.jpg", tags: ["photos", "technical"], ratio: "3 / 4",
      card: true, cardPos: "center",
      title: "Lattice",
      desc: "An experimental photograph exploring symmetry, reflections, and geometry through mirrors and different viewing angles.",
      alt: "A dense lattice of copper struts photographed close, triangles repeating to the frame edge" },

    { src: "images/gw-hicollage2.jpg", tags: ["illustration", "design"], ratio: "1 / 1",
      card: true, cardPos: "bottom",
      title: "Guillermo",
      desc: "A character created through collage, inspired by the visual aesthetics of pop album covers.",
      alt: "A cut-paper collage of a figure in heels under a purple shape with drawn eyes, set against inverted landscape scraps" },

    { src: "images/photo_street.jpg", tags: ["photos"], ratio: "3 / 4",
      card: true, cardPos: "center",
      title: "After Hours",
      desc: "A photograph of an empty city intersection at dusk, edited in Photoshop.",
      alt: "An empty city intersection at blue hour, bare trees and a lit streetlamp above the crosswalk" },

    { src: "images/sq-prime.jpg", tags: ["modeling", "hobbies"], ratio: "3 / 4",
      card: true, cardPos: "center",
      title: "Cybertronian",
      desc: "A custom-painted collectible figure focused on surface detailing, weathering, and material finishes.",
      alt: "An Optimus Prime figure posed with sword and shield" },

    { src: "images/gw-digicollage.jpg", tags: ["design", "technical"], ratio: "1 / 1",
      title: "Design Is My Passion",
      desc: "An experimental digital collage intentionally breaking every design rule to create a chaotic, nonsensical composition.",
      alt: "A digital collage of a blue robot figure over a magenta thermal background, layered with old layer-style labels" },

    { src: "images/photo_shop.jpg", tags: ["photos"], ratio: "3 / 4",
      card: true, cardPos: "center",
      title: "Aisle Three",
      desc: "A photograph exploring the colors and artificial lighting of a convenience store. Edited in Lightroom.",
      alt: "A narrow convenience store aisle under fluorescent light, snack racks facing a drinks cooler" },

    { src: "images/gw-cartoon.jpg", tags: ["illustration", "hobbies"], ratio: "1 / 1",
      card: true, cardPos: "top",
      title: "Girl in a Cardigan",
      desc: "A digital caricature exploring stylized proportions and character design, illustrated in Procreate.",
      alt: "A full-body character illustration of a girl in a cropped cardigan and light jeans, drawn on cream" },

    { src: "images/photo_forest.jpg", tags: ["photos"], ratio: "3 / 4",
      card: true, cardPos: "center",
      title: "Golden Hour",
      desc: "A photograph of a lakeside park capturing the warm tones of sunset, edited in Lightroom.",
      alt: "A lakeside park at golden hour, a shelter and wild grasses in the foreground" },

    { src: "images/gw-snapads.webp", tags: ["design"], ratio: "1509 / 1166", whole: "#fff",
      title: "Snap Academies Ads",
      desc: "Mockup ads made at Snap, inviting applications to its Engineering, Design, and Storytelling academies. Created using Photoshop, Illustrator, and Figma.",
      alt: "Three phones showing yellow and black Snapchat ads lettered Console.log Hello World, Design Is My Passion and Cool Story Bro" },

    { src: "images/gw-gemini.jpg", tags: ["illustration", "design"], ratio: "1 / 1",
      title: "Gemini Sisters",
      desc: "An abstract composition of geometric figures inspired by paper cutouts, created in Illustrator.",
      alt: "An abstract figure of white geometric shapes on a deep red ground" }
  ]
};
