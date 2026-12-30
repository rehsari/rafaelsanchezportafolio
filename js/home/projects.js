/* ═══════════════════════════════
   PROJECT DATA
   To add a project:
   1. Add a new key here
   2. Add a matching .pcard in the HTML
═══════════════════════════════ */
const PROJECTS = {
  /* ═══════════════════════════════════════════════════════════
     CASE STUDY TEMPLATE 2.5 — reference implementation (Herway)
     ───────────────────────────────────────────────────────────
     Top-level fields:
       tag, title, role, tools, accent, caseStudy
       duration OR year                                            (either)
       context     — the "school context / client context" line
       team        — optional  ("Solo", "Team of 3", etc.)
       status      — optional  ("Prototype", "Shipped", "Concept")
       cover: { subtitle }  — editorial subtitle line under the title
       hero:  { img?, vid?, alt?, caption?, badge? }
              — big 16:9 cover asset.

     Section types (each opt-in, mix and match):
       { context:    true, n, t, tocLabel?, lead, body, why, img,
                     midImg?, midAlt?, subhead?, body2?,
                     midVid?, midPoster?, midStill?, midAspect?, midCaption? }
              — midImg/subhead/body2 split the section in two, for prose
                that needs a visual beat and a headed second half.
              — midVid swaps that beat for the self-hosted player; give it
                midPoster and midAspect the same way artifacts/moments do.
       { artifacts:  true, n, t, tocLabel?, lead, items:[{img|vid,label,body?,caption,contain?}] }
              — an item with `vid` renders the self-hosted player:
                  vid     "videos/name.mp4"   (local H.264, not an embed URL)
                  poster  "videos/name-poster.jpg"
                  aspect  "1 / 1" | "16 / 9"  — must match the file
                  narrow  true                — caps width for square/phone clips
                  body    prose, "\n\n" splits paragraphs
                The file is fetched only when scrolled into view.
       { moments:    true, n, t, tocLabel?, lead, items:[{title,stance,body,img?}] }
       { impact:     true, n, t, tocLabel?, lead, metrics:[{v,label}], statement,
                     img?, vimeo?:{id,title,fallback,caption} }
              — vimeo renders a muted 16:9 embed that starts playing when
                scrolled to. `fallback` is the poster shown if it fails.
       { triad:      true, n, t, tocLabel?, lead, items:[{n?,title,body}] }
       { showcase:   true, n, t, tocLabel?, lead, items:[{img|vid,label,title,caption}] }
       { diagram:    true, n, t, tocLabel?, lead, diagramLabel?, diagramSub?, layers:[{title,items:[]}], caption? }
       { photostrip: true, n, t, tocLabel?, lead, items:[{img|vid,caption?}] }
       { insights:   true, n, t, tocLabel?, lead, items:[{k,v}] }
       { reflection: true, n, tocLabel?, body, prompts:[{q,a}] }
       { n, t, b, img?, imgs?, chart?, decisions?, deploy? }      — a plain section
  ═══════════════════════════════════════════════════════════ */
  herway: {
    contribution: "Designed the user flows, interface, and interactive prototype for a community-based transit app. Translated rider insights into route comparisons and community features that help women consider comfort and social presence alongside travel time.",
    tag: "UX / Interaction Design",
    title: "HER-WAY",
    duration: "16 Weeks",
    role: "UX / UI Designer",
    team: "Solo",
    tools: "Figma, Adobe CC",
    context: "Academic Mobility Project - Fall 2025",
    status: "Prototype",
    accent: "linear-gradient(90deg,#5500bb,#9933ff)",
    caseStudy: "https://drive.google.com/file/d/1nIHutsvigg8HqGb3iOhPbZQ8nuD1SALs/preview",
    cover: {
      subtitle: "Route planning, rider information, and optional community in one transit experience."
    },
    hero: {
      img: "images/HerThumb.jpeg",
      alt: "HER-WAY cover",
      badge: "Concept - 2025"
    },
    sections: [

      { context: true, n:"01", t:"OVERVIEW", tocLabel:"Overview",
        lead: "A route can tell someone how to get home and still leave them unsure about taking it.",
        body: "HerWay began with an assignment to identify a transportation issue in Los Angeles and develop a digital product around it. The project focused on women’s experiences using public transportation in South Los Angeles.\n\nForty riders were interviewed about how they chose routes, what made them hesitate, and what they did when a trip felt uncertain. Their decisions extended beyond time and distance. Riders also considered the conditions of the ride, who would be around, and whether they could stay connected to someone during the trip.\n\nSome already managed that uncertainty by sharing their location, traveling with others, or avoiding certain trips.",
        subhead: "The wider pattern",
        body2: "LA Metro’s Understanding How Women Travel study reflected the broader concern. Among female riders surveyed, 60% reported feeling safe riding during the day, compared with 20% at night. Concerns also extended to waiting at stops and reaching stations.\n\nSource: <a href=\"https://thesourcearchives.metro.net/2019/09/19/metro-releases-understanding-how-women-travel-report/\" target=\"_blank\" rel=\"noopener\">LA Metro — Understanding How Women Travel (2019)</a>.",
        why: "How might a transit product help someone understand where a route goes, what the ride may be like, and what support is available around it?",
        img: "images/herway-transit.jpg",
        alt: "A woman waiting alone on a transit platform as a train blurs past"
      },

      { showcase: true, n:"02", t:"CORE FLOWS", tocLabel:"Core flows",
        lead: "Plan your trip, stay connected, and get more out of the routes you already take. HerWay keeps transit at the center while adding community, rewards, messaging, and relevant alerts around the journey.",
        items: [
          { label:"Flow 01 - Plan your trip",
            title:"Everything starts with the route",
            caption:"Search for a destination, compare options, and choose how to get there.\n\nThe map acts as the main starting point, with stops, arrival times, route details, and service information available throughout the trip.",
            vid: "videos/herway-flow-01.mp4",
            poster: "videos/herway-flow-01-poster.jpg",
            aspect: "1 / 1" },
          { label:"Flow 02 - Stay connected to your community",
            title:"See what is happening around your trip",
            caption:"Switch between routing and community without leaving Home.\n\nRiders can browse route updates, questions, events, and posts from other riders, then interact when something is useful or relevant to their journey.",
            vid: "videos/herway-flow-02.mp4",
            poster: "videos/herway-flow-02-poster.jpg",
            aspect: "1 / 1" },
          { label:"Flow 03 - Get rewarded for traveling",
            title:"Your regular trips can earn progress",
            caption:"HerWay rewards riders for completing routes and traveling with others.\n\nDaily challenges and shared trips earn points that can be used toward transit rewards, giving riders another reason to stay engaged with the routes they already take.",
            vid: "videos/herway-flow-03.mp4",
            poster: "videos/herway-flow-03-poster.jpg",
            aspect: "1 / 1" },
          { label:"Flow 04 - Connect and coordinate",
            title:"Move from public conversation to private planning",
            caption:"Groups and messaging give riders different ways to connect around shared routes, schedules, and interests.\n\nSomeone can discover a group, join a conversation, view another rider’s profile, and continue coordinating through private chat without leaving HerWay.",
            vid: "videos/herway-flow-04.mp4",
            poster: "videos/herway-flow-04-poster.jpg",
            aspect: "1 / 1" },
          { label:"Flow 05 - Stay informed about what matters to you",
            title:"Alerts shaped around your trip",
            caption:"HerWay surfaces updates based on the routes, communities, and information a rider chooses to follow.\n\nAlerts can highlight service changes, relevant community activity, reported issues, or other updates riders find valuable without requiring them to constantly check the app.",
            vid: "videos/herway-flow-05.mp4",
            poster: "videos/herway-flow-05-poster.jpg",
            aspect: "1 / 1" }
        ]
      },

      { triad: true, n:"03", t:"WHAT SHAPED THE DIRECTION", tocLabel:"Research",
        lead: "The interviews identified an information gap within the broader safety problem. Forty public-transit riders in South Los Angeles took part, and three patterns helped turn a broad topic into specific product priorities.",
        items: [
          { n:"F / 01", title:"Riders were already adjusting their behavior",
            body:"Participants described traveling with others, sharing their location, or avoiding trips when they felt uncertain. Those behaviors pointed toward support before and during the journey.\n\nProduct response → Information and coordination available throughout the trip." },
          { n:"F / 02", title:"Transit information left some questions unanswered",
            body:"Directions and arrival times addressed the logistics of travel, but riders also wanted context about the experience. That led to rider information within bus and route details.\n\nProduct response → Rider context alongside route information." },
          { n:"F / 03", title:"Social support already existed outside transit tools",
            body:"Traveling together and staying in contact were existing ways people managed uncertainty. HerWay brought optional coordination into the same experience as routing.\n\nProduct response → Community browsing, groups, and private messaging." }
        ]
      },

      { n:"04", t:"COMPETITIVE ANALYSIS", tocLabel:"Competitive analysis",
        b: "Riders already move between these tools. Google Maps handles transit inside a broader navigation product, Transit focuses on the journey itself, and Uber is where people end up when transit stops feeling like a reasonable option. Routing was never the gap. None of them treat other riders as part of the information.",
        deploy: {
          columns: [
            { label:"Capability",  key:"cap" },
            { label:"Google Maps", key:"gmaps",   num:true },
            { label:"Uber",        key:"uber",    num:true },
            { label:"Transit",     key:"transit", num:true },
            { label:"HerWay",      key:"herway",  num:true, flag:true }
          ],
          rows: [
            { cap:"Public transit as the primary focus",            gmaps:"—", uber:"—", transit:"✓", herway:"✓" },
            { cap:"Transit route planning",                         gmaps:"✓", uber:"✓", transit:"✓", herway:"✓" },
            { cap:"Rider-contributed crowding information",         gmaps:"✓", uber:"—", transit:"✓", herway:"✓" },
            { cap:"Rider community tied to specific routes",        gmaps:"—", uber:"—", transit:"—", herway:"✓" },
            { cap:"Built specifically for women riders",            gmaps:"—", uber:"—", transit:"—", herway:"✓" }
          ],
          caption: "✓ documented feature, or designed feature in HerWay. — not identified in the reviewed product documentation. Uber offers public transit directions in select cities only. HerWay’s features are prototyped, not live services. Retrospective comparison. Sources: Google Maps, Uber, Transit."
        }
      },

      { moments: true, sideMedia: true, n:"05", t:"KEY DESIGN MOMENTS", tocLabel:"Design moments",
        lead: "Five decisions that shaped what the product became, and what it deliberately left out.",
        items: [
          { title: "Put rider context where the decision happens",
            stance: "Connect community information directly to the trip.",
            body: "Across 40 rider interviews, people described trips in terms beyond arrival time: who was around, how the ride felt, and whether anything unusual was happening.\n\nHerWay brings those signals directly into route details. Rider counts show participation, ratings reflect the reported experience, and alerts surface unusual activity.\n\nTogether, they add context at the point of comparison without presenting any single signal as a guarantee of safety.",
            vid: "videos/herway-moment-01.mp4",
            poster: "videos/herway-moment-01-poster.jpg",
            aspect: "1 / 1",
            caption: "Rider context sits where the route is chosen",
            alt: "HerWay route details showing rider counts, ratings, and alerts alongside arrival information" },
          { title: "Community had to work for people who never post",
            stance: "Make the experience useful at different levels of participation.",
            body: "Community could not depend on everyone contributing. In a study of 375 online communities, 53.9% of non-posting respondents said that simply reading or browsing was enough.\n\nSource: <a href=\"https://www.dhi.ac.uk/san/waysofbeing/data/communities-murphy-preece-2004b.pdf\" target=\"_blank\" rel=\"noopener\">Preece, Nonnecke &amp; Andrews — The top five reasons for lurking (2004)</a>.\n\nHerWay supports three levels of engagement:\n\n<strong>Read</strong> — browse updates, events, and information.\n\n<strong>Participate</strong> — post, ask questions, or join group conversations.\n\n<strong>Coordinate</strong> — message another rider directly.\n\nThese are options, not stages. The community remains useful even when someone only reads.",
            img: "images/herway-moment-02.jpg",
            aspect: "3 / 4",
            caption: "Simply reading questions, experiences, and discussions gives people value from the community.",
            alt: "Diagram contrasting the few riders who post with the many who only read" },
          { title: "Shared presence should support ordinary travel",
            stance: "Make room for the people and activity around the system.",
            body: "Safety came up often in interviews, but riders also described the everyday experience of transit: waiting, commuting at night, familiar routes, and staying aware of what was nearby.\n\nHerWay balances alerts with ordinary activity such as route questions, events, rider updates, and coordination. Groups help riders recognize shared routines and connect around them.\n\nThe direction centered on mutual support rather than monitoring, helping riders stay informed and feel less alone without claiming that community activity guarantees safer travel.",
            vid: "videos/herway-moment-03.mp4",
            poster: "videos/herway-moment-03-poster.jpg",
            aspect: "1 / 1",
            caption: "Ordinary activity on the map, not only alerts",
            alt: "Rider counts and community activity visible along nearby routes" },
          { title: "Let people follow the connection between tasks",
            stance: "Testing showed that a feature could exist without being discovered.",
            body: "Across three rounds of five usability participants, people tended to stay in Home while planning a trip. Keeping community separate meant much of its value could go unnoticed.\n\nThe design brought routing and community together through a tab switcher within Home, placing both where participants already spent their time.\n\nTesting also led to more connections between maps, posts, groups, and chats, allowing related information to be reached from multiple places instead of returning to a section’s starting point.",
            img: "images/herway-moment-04.jpg",
            aspect: "16 / 9",
            caption: "The earlier Home, and the revised Home that put routing and community side by side",
            alt: "The map-only Home beside the revised Home with a Routing and Feed switcher" },
          { title: "Consider access and privacy together",
            stance: "A women-centered community raised questions the interface alone could not resolve.",
            body: "Community access needed to balance trust with the sensitivity of verification data. NIST recommends minimizing the personal information collected and disclosed during identity proofing.\n\nSource: <a href=\"https://pages.nist.gov/800-63-4/sp800-63a/\" target=\"_blank\" rel=\"noopener\">NIST SP 800-63A — Digital Identity Guidelines</a>.\n\nHerWay explored on-device verification so sensitive verification material could stay local instead of becoming part of a rider’s stored profile.\n\nThis made verification a gate to access rather than another source of personal data for the platform to retain.",
            vid: "videos/herway-moment-05.mp4",
            poster: "videos/herway-moment-05-poster.jpg",
            aspect: "1 / 1",
            caption: "A one-time check that stays on the device",
            alt: "The HerWay verification step offering a state ID, passport, or driver's license" }
        ]
      },

      { impact: true, n:"06", t:"OUTCOME", tocLabel:"Outcome",
        lead: "A connected prototype shaped by research and usability testing.",
        metrics: [
          { v: "40", label: "Riders interviewed in South Los Angeles" },
          { v: "3",  label: "Rounds of usability testing, with revisions between each" },
          { v: "15", label: "Participants across the three testing rounds" }
        ],
        statement: "HerWay became a connected Figma prototype that brings route planning, ride information, community updates, groups, and private messaging into one experience.\n\nForty rider interviews set what it needed to address, and three rounds of testing changed how it was built. People stayed in Home while planning a trip and could miss the community features, so the final design puts routing and community side by side there, with more ways to reach each one.\n\nThe result is a tested interaction model that builds on what riders already do when they feel uncertain: traveling together, sharing where they are, and staying in contact.",
        img: "images/herway-outcome.jpg",
        alt: "A rider using HerWay beside the final prototype's Home and route comparison screens"
      },

      { reflection: true, n:"07", tocLabel:"Reflection",
        body: "HerWay began with concerns about safety and developed into a product focused on information, shared presence, and optional coordination. That shift clarified where a digital experience might contribute: helping riders understand a trip and access support around it.",
        prompts: [
          { q: "Research needed to influence what was built",
            a: "The interviews connected rider behavior to product decisions. Existing ways of managing uncertainty informed the route information, groups, and coordination features. Designing for experiences outside my own perspective also required questioning assumptions about what feels useful, reassuring, or intrusive." },
          { q: "Testing needed to challenge the structure",
            a: "Participants staying in Home exposed a gap between how the app was organized and how people actually explored it. Routing and community were brought closer together, and connections across the product were reconsidered. A clear information architecture needs to account for the paths people take through it." },
          { q: "Information creates responsibility",
            a: "Ratings, rider counts, and alerts can appear authoritative even when the information is limited or old. Another iteration would examine how to communicate freshness and uncertainty, distinguish rider reports from service information, and handle routes with little community activity." },
          { q: "Riders should help choose the direction earlier",
            a: "Future work would involve riders more directly in comparing early concepts, alongside testing the interface. That would help evaluate which forms of information and connection are valuable enough to justify the attention, participation, and trust they require." }
        ]
      }
    ]
  },
  /* ═══════════════════════════════════════════════════════════
     B LOCAL LA — finished December 2026. The figures come from the
     delivered Framer build (64 live businesses, 34 events, the button
     text) and the November 2026 usability test write-up. The site
     had not launched when this was written: update status, badge and
     the Results statement once it does.
  ═══════════════════════════════════════════════════════════ */
  blocal: {
    contribution: "Designed and built the B Local LA website in Framer, set up the CMS that runs its directory and events, conducted two of our interviews, and convinced the board to move from Wix to Framer.",
    tag: "Web / UX Design",
    title: "B LOCAL LA",
    duration: "Fall 2026",
    role: "Web Designer",
    team: "Ian Pagel, Tyler Lin, Valery Salazar",
    tools: "Figma, Framer",
    context: "Academic project with an industry client",
    focus: "Web design, Framer development, CMS, responsive design, usability testing",
    status: "Handed off, launch pending",
    accent: "linear-gradient(90deg,#e8761a,#f5a623)",
    cover: {
      subtitle: "A new website for LA’s B Corp community, with a searchable business directory and a CMS that a volunteer board can run on its own."
    },
    hero: {
      img: "images/blocal-hero.jpg",
      alt: "The B Local LA homepage on a laptop",
      badge: "Launch pending - 2026"
    },
    sections: [

      { context: true, n:"01", t:"OVERVIEW", tocLabel:"Overview",
        lead: "From a site that described the community to one people can use.",
        body: "B Local LA is a volunteer-run nonprofit that connects Certified B Corps and purpose-driven businesses across Los Angeles. Its existing site explained the B Corp movement, but gave visitors little to do. There was no way to find a member business, and the events page was four photos and a link to Eventbrite.\n\nOver one semester, our team of four researched, redesigned, and rebuilt it. We handed over the finished site in December 2026.",
        midVid: "videos/blocal-before-after.mp4",
        midPoster: "videos/blocal-before-after-poster.jpg",
        midStill: "videos/blocal-before-after-still.jpg",
        midAspect: "16 / 9",
        midAlt: "The old site changing into the new one: homepage, a directory where there was none, and events",
        subhead: "My contribution",
        body2: "I was the web designer on the team. I took the site from layout to finished build: every page, its tablet and phone versions, and the CMS behind the directory and events.\n\nResearch and testing were shared. We ran the usability sessions and decided on next steps together, and the team wrote the editing guide for the board.",
        why: "How do you design a website that a small organization can keep running after the design team is gone?"
      },

      { showcase: true, n:"02", t:"THE CORE FLOWS", tocLabel:"Core flows",
        lead: "Three pages do most of the work. One explains what B Local is, one shows what is happening, and one helps people find a business.",
        items: [
          { label:"Flow 01 - Home",
            title:"Understanding what B Local is",
            caption:"The homepage answers the first question people ask, then moves on to upcoming events, the people involved, and photos from the community.\n\nEach section links to somewhere visitors can go next.",
            vid: "videos/blocal-flow-home.mp4",
            poster: "videos/blocal-flow-home-poster.jpg",
            still: "videos/blocal-flow-home-still.jpg",
            aspect: "1 / 1",
            alt: "Scrolling the B Local LA homepage on a laptop, from the header to the introduction, events, people and photos" },

          { label:"Flow 02 - Events",
            title:"Seeing what is happening",
            caption:"Each card shows the date, the place, and whether the event is in person or virtual. Registration opens on Eventbrite, which the client already used.\n\nPast events sit right below, and the page ends by inviting people to host, sponsor, or teach a session.",
            vid: "videos/blocal-flow-events.mp4",
            poster: "videos/blocal-flow-events-poster.jpg",
            still: "videos/blocal-flow-events-still.jpg",
            aspect: "1 / 1",
            alt: "Scrolling the events page on a laptop, from upcoming events to past events and an invitation to host" },

          { label:"Flow 03 - Directory",
            title:"Finding a local business",
            caption:"Visitors can search by name or filter by industry and region. Here, choosing Apparel narrows 64 businesses to four.\n\nEvery business has its own page with its industry, its region, and a link to its website.",
            vid: "videos/blocal-flow-directory.mp4",
            poster: "videos/blocal-flow-directory-poster.jpg",
            still: "videos/blocal-flow-directory-still.jpg",
            aspect: "1 / 1",
            alt: "Filtering the directory by Apparel on a laptop, opening the Patagonia profile, then returning to the directory" }
        ]
      },

      { triad: true, n:"03", t:"WHAT WE LEARNED", tocLabel:"Research",
        lead: "Our interviews and research gave us three things to design around.",
        items: [
          { n:"01", title:"People did not know what B Local was",
            body:"A board member told us that people would come to an event and still ask, at the end, what B Local is.\n\nWhat it changed: the homepage had to explain the organization before asking anyone to join in." },
          { n:"02", title:"There is no staff to maintain it",
            body:"The board is made up of volunteers. I interviewed a designer who had built a site for a similar member organization. His clients had full editing access and still contacted him for updates.\n\nWhat it changed: giving the board access was not enough. Editing had to be simple." },
          { n:"03", title:"A national directory already existed",
            body:"B Lab, the nonprofit that certifies B Corps, already lists companies everywhere. A local directory needed its own reason to exist.\n\nWhat it changed: visitors can browse by region of LA, and every business gets its own profile." }
        ]
      },

      { moments: true, sideMedia: true, n:"04", t:"KEY DESIGN DECISIONS", tocLabel:"Design decisions",
        lead: "Five decisions that shaped the site, and what we gave up for each one.",
        items: [
          { title: "Moving from Wix to Framer",
            stance: "The real user of a directory page is whoever updates it next.",
            body: "The old site was on Wix, and the brief asked us to stay there. I argued for Framer because its CMS let me set up businesses and events as collections the client could edit directly, without touching layout or code. The board agreed to switch.\n\nAdding a business now means filling in a form. Its listing and its profile page both come from the same record.\n\nThe trade-off was asking volunteers to learn a new tool, so the handoff included an editing guide.",
            img: "images/blocal-cms.jpg", aspect: "1 / 1",
            alt: "The Businesses collection the board edits, with name, industry, region and website fields" },
          { title: "Explaining the community first",
            stance: "Every section earns its place or comes out.",
            body: "The explanation of what a B Local is now sits directly under the header, followed by events and the people involved. The two main buttons say exactly where they go: “Find a B Corp” and “Upcoming Events.”\n\nIn testing, two of four board members found the homepage too heavy on text, and one asked who would keep the news section current. The final version has less text and more photos, and the news section is gone.\n\nWe kept the brand orange and used dark text on the buttons so they are easy to read.",
            vid: "videos/blocal-homepage-answer.mp4",
            poster: "videos/blocal-homepage-answer-poster.jpg",
            still: "videos/blocal-homepage-answer-still.jpg", aspect: "1 / 1",
            alt: "The homepage scrolling from the header to a section that explains what a B Local is, then on to events" },
          { title: "Cutting a filter the client asked for",
            stance: "A filter is only worth its label if it helps someone choose.",
            body: "The client wanted visitors to filter businesses by both Industry and Sector. In testing, three of four board members found the two redundant or confusing. We took that finding back to the client, and the final directory leaves Sector out.\n\nTesting changed two more things. After the first session we replaced a large search bar with a simple name search, and the other three sessions tested that version. One person did not realize the cards opened, so each now has a “View profile” button.",
            vid: "videos/blocal-sector-filter.mp4",
            poster: "videos/blocal-sector-filter-poster.jpg",
            still: "videos/blocal-sector-filter-still.jpg", aspect: "1 / 1",
            alt: "The filter panel as tested, with Industry and Sector outlined, then with Sector removed so Region of LA moves up" },
          { title: "Making a small calendar feel active",
            stance: "Stop asking people to filter a calendar this small.",
            body: "Early versions offered several ways to filter only a few events. After a board member questioned one of them, we cut them to a single choice, in person or virtual. The final page has no filters at all: each card says which it is.\n\nPast events used to sit behind a link. One board member never saw it, and another expected to find them on the Events page. They now appear directly below upcoming events, so visitors can see what B Local LA does even when little is scheduled.",
            vid: "videos/blocal-events-page.mp4",
            poster: "videos/blocal-events-page-poster.jpg",
            still: "videos/blocal-events-page-still.jpg", aspect: "1 / 1",
            alt: "The events page losing its eight filters, then showing past events below the upcoming one" },
          { title: "Keeping the directory usable on a phone",
            stance: "Results first, filters when you need them.",
            body: "The directory has 32 industries and nine regions to filter by. On a desktop they fit beside the results. On a phone they would push every business off the screen.\n\nI moved them into a panel that opens from one button and closes with “Show results.” It costs an extra tap, but the first thing people see is businesses.",
            vid: "videos/blocal-phone-filters.mp4",
            poster: "videos/blocal-phone-filters-poster.jpg",
            still: "videos/blocal-phone-filters-still.jpg", aspect: "1 / 1",
            alt: "Filtering the directory on a phone: the filter panel opens, Food products is picked, and the list drops from 64 businesses to 7" }
        ]
      },

      { impact: true, n:"05", t:"RESULTS", tocLabel:"Results",
        lead: "A finished website, delivered with the tools to keep it running.",
        metrics: [
          { v: "64", label: "LA businesses in a directory that did not exist before" },
          { v: "34", label: "Past and upcoming events in a CMS the board can edit" },
          { v: "3 of 4", label: "Board members who found the prototype intuitive and professional" }
        ],
        statement: "We delivered six main pages, a profile page for every business, and an editing guide. The board can now add a business or an event without a designer.\n\nTesting with four board members shaped the final version: one less filter to sort through, a simpler search, cards that clearly open, and past events where people looked for them.\n\nThe member story pages are built and ready for the board to fill. Next is launch.",
        img: "images/blocal-results.jpg",
        alt: "The delivered directory and events pages"
      },

      { reflection: true, n:"06", tocLabel:"Reflection",
        body: "This project taught me as much about managing expectations as it did about design. I agreed to requests before explaining what they would take. We delivered a complete site, but a clearer plan would have made it a better one.",
        prompts: [
          { q: "On scoping honestly",
            a: "Each request sounded reasonable on its own, and I did not explain how much work they added up to in the time we had. Next time I would start with a realistic proposal: what fits, what it takes, and what waits for a second phase. That protects the client as much as it protects me." },
          { q: "On standing firm",
            a: "Being easy to work with is not the same as agreeing with everything. Sometimes a designer has to say plainly that something is not working. The Sector filter showed me how: bring evidence, explain the trade-off, and offer a better option." },
          { q: "What comes next",
            a: "Launch. After that, I want to know whether the board keeps the directory and events current on its own, and whether visitors use the filters to find a business." }
        ]
      }
    ]
  },
  resources: {
    contribution: "Led design and created the interface within Snapchat’s visual language. Over three weeks, collaborated with engineering and marketing to turn the concept into a functional prototype and helped develop presentation materials for a live presentation to 300+ Snap employees.",
    tag: "UX / Product Design - Prototyping",
    title: "RESOURCES ON SNAPCHAT",
    duration: "Summer 2026 - 3-Week Sprint",
    role: "Lead Designer",
    team: "Alex Nguyen, Daniel Lee, Lezette Flores, Vita Medina",
    tools: "Figma, Adobe CC",
    context: "Snap Inc. Contractor - Snap Design Academy",
    focus: "Product strategy, interaction design, prototyping, cross-functional collaboration",
    status: "Prototype",
    accent: "linear-gradient(90deg,#ffcc00,#fffc00)",
    cover: {
      subtitle: "Making local support easier to discover through Snapchat."
    },
    hero: {
      img: "images/SnapResources.jpg",
      alt: "Resources on Snapchat cover",
      badge: "Contract Work - 2026"
    },
    sections: [

      { context: true, n:"01", t:"OVERVIEW", tocLabel:"Overview",
        lead: "Making local support easier to discover through Snapchat.",
        body: "Resources connects Snapchat users with nearby organizations through a familiar, Snapchat-native experience.\n\nDuring a three-week sprint, the feature moved from an open prompt to a functional prototype through collaboration across design, engineering and marketing, culminating in a live presentation to 300+ Snap employees.",
        why: "The support already exists. Snapchat could make it easier to know it is there."
      },

      { showcase: true, n:"02", t:"THE CORE FLOWS", tocLabel:"Core flows",
        lead: "Three surfaces carry the feature. Finding a need, understanding what is available, and seeing that someone has actually used it.",
        items: [
          { label:"Flow 01 - Resources tab",
            title:"From a need to a resource",
            caption:"Resources starts with the problem someone recognizes rather than expecting them to know the name of a program or organization.\n\nThe Resources tab organizes support into broad social issues, then lets users narrow into more specific types of help.",
            vid: "videos/snap-resources-tab.mp4",
            poster: "videos/snap-resources-tab-poster.jpg",
            aspect: "1 / 1",
            alt: "Snap Map opening the Resources tab, selecting a social issue, then narrowing to a type of help" },

          { label:"Flow 02 - Organization page",
            title:"Understanding what is actually available",
            caption:"Selecting a resource opens a simplified organization page inside Snapchat.\n\nThe page brings forward the information that matters most at that moment: what the organization provides, who it may help and how to contact or continue with it.",
            vid: "videos/snap-org-page.mp4",
            poster: "videos/snap-org-page-poster.jpg",
            aspect: "1 / 1",
            alt: "Selecting a resource on Snap Map and opening the simplified S.P.Y. organization page" },

          { label:"Flow 03 - Testimonials",
            title:"Giving the resource a face",
            caption:"Organization pages also include testimonials from people who have used the resource and want to share their experience.\n\nThey are not designed as ratings. They add a human signal to information that can otherwise feel institutional.\n\nFinding a resource shows where help is. Testimonials show that someone has actually used it.",
            vid: "videos/snap-testimonials.mp4",
            poster: "videos/snap-testimonials-poster.jpg",
            aspect: "1 / 1",
            alt: "Scrolling through video testimonials on the S.P.Y. organization page" }
        ]
      },

      { context: true, n:"03", t:"RESEARCH", tocLabel:"Research",
        lead: "Designing the connection, not the resource.",
        body: "Finding support is only part of the problem. Feeling comfortable enough to use it is another.\n\nIn The Hope Center's 2020 #RealCollege Survey, 1 in 4 students experiencing basic needs insecurity who did not use campus support said they were embarrassed to apply, while 51% did not know the resources existed or were available.\n\nWith more than 450 million people using Snap Map every month, Snapchat presented an opportunity to make local support easier to discover and more approachable through a platform already built around people, places, and connection.",
        midImg: "images/snap-world.jpg",
        midAlt: "Snap Map viewed as a globe, with clusters of activity across cities worldwide",
        subhead: "Turning organization feedback into product decisions",
        body2: "Two rounds of conversations with S.P.Y. and St. Joseph Center helped ground the concept, first by building an understanding of the space and later by providing feedback on the feature. The experience was also tested with users throughout the sprint.\n\nHousing security became the main scenario because it often overlaps with needs like food, utilities, legal support, and mental health, making it a useful way to pressure-test a system designed to extend beyond one issue.",
        img: "images/SnapBanner1.jpg",
        alt: "The St. Joseph Center organization card on Snap Map, showing rent stipend and legal help tags, distance, hours and contact actions"
      },

      { photostrip: true, n:"04", t:"BUILDING THE FEATURE AS A TEAM", tocLabel:"Team collaboration",
        body: "I led the design work alongside another designer, developing the interface and presentation materials within Snapchat’s visual language. Research findings were shared across design, engineering, and marketing so the team could evaluate ideas together against usefulness, feasibility, and the three-week deadline.",
        items: [
          { img:"images/snap-team-04.jpg", caption:"Mapping the flow" },
          { img:"images/snap-team-02.jpg", caption:"Working session" },
          { img:"images/snap-team-03.jpg", caption:"Building the prototype" },
          { img:"images/snap-team-01.jpg", caption:"Live at Snap" }
        ]
      },

      { moments: true, sideMedia: true, n:"05", t:"KEY DESIGN MOMENTS", tocLabel:"Design moments",
        lead: "Four calls that shaped what Resources became, and one that defined where it stops.",
        items: [
          { title: "Fit the behaviors that already existed",
            stance: "Distributed the feature across Snapchat instead of building a destination.",
            body: "Resources could not depend on people going to a separate part of the app to find help. Understanding how people already use Snapchat became essential.\n\nThat led to multiple entry points built around existing behaviors: Search for intentional discovery, Spotlight for relevant content, Map for nearby organizations, and sharing between friends.\n\nInstead of introducing a new behavior, Resources had to fit naturally into the ones already there.",
            vid: "videos/snap-entry-points.mp4",
            poster: "videos/snap-entry-points-poster.jpg",
            aspect: "1 / 1",
            caption: "Resources meeting people where they already were",
            alt: "Resources surfacing through Snapchat's existing Search, Spotlight and Map behaviors" },

          { title: "Three weeks meant being clear about what mattered",
            stance: "Scoped the MVP before scoping the screens.",
            body: "With less than three weeks to move from an open prompt to a working prototype, defining the MVP became essential. The goal was not to skip steps, but to identify what actually needed to be built and how to get there efficiently.\n\nThat meant dividing work around the strengths of design, engineering, and marketing, then adjusting the pipeline together as the project evolved.\n\nMoving fast became less about doing more and more about knowing what mattered most.",
            img: "images/snap-mvp-scope.jpg",
            aspect: "1 / 1",
            caption: "Scoping the MVP down to what the three weeks could actually ship",
            alt: "Resources filtered by category, showing shelters and transitional homes near the user" },

          { title: "Do not become the help",
            stance: "Drew the boundary at the handoff.",
            body: "Conversations with S.P.Y. and St. Joseph Center helped clarify where Resources should stop. The organizations were already equipped to provide support. Our role was to help people discover what was available, understand it, and feel comfortable taking the next step. That kept the feature focused on discovery and connection, with a handoff to the organization for support.",
            img: "images/snap-connect-handoff.jpg",
            aspect: "16 / 9",
            caption: "Where Resources ends and the organization takes over",
            alt: "St. Joseph Center organization card on Snap Map next to a bitmoji, with the organization's own site showing the handoff beyond Snapchat" },

          { title: "Information alone was not enough to create trust",
            stance: "Added testimonials as proof, not as ratings.",
            body: "Organization pages covered the essentials: services, eligibility, location, and contact. But they still left a more human question unanswered: would someone actually feel comfortable asking for help?\n\nTestimonials added short experiences from people who had received support there, not as ratings, but as proof that someone else had asked before. Snapchat-native camera tools and anonymous posting options let people decide how much of themselves they wanted to share, keeping the stories personal without forcing identity into the experience.",
            vid: "videos/snap-testimonial-strip.mp4",
            poster: "videos/snap-testimonial-strip-poster.jpg",
            aspect: "1000 / 394",
            wide: true,
            caption: "Giving Resources a face",
            afterBody: "The aim was to make asking for help feel more approachable through personal experiences.",
            alt: "Four Snapchat testimonial cards from CCFB, SD Youth Services, Alba Collaborative and Shelterinc side by side" }
        ]
      },

      { triad: true, n:"06", t:"WHY SNAPCHAT", tocLabel:"Why Snapchat",
        lead: "Snapchat's identity shaped Resources from the beginning. The goal was never to put a resource directory inside Snapchat, but to use what the platform already does well.",
        items: [
          { n:"S / 01", title:"Close relationships",
            body:"The platform is built around a small circle of people someone actually knows. A resource arriving through that circle reads differently than one returned by a search engine." },
          { n:"S / 02", title:"Real-world places",
            body:"Snap Map already ties the app to the street someone is standing on. Local organizations belong on that map more naturally than in a list of links." },
          { n:"S / 03", title:"Personal, not institutional",
            body:"Asking for help on Snapchat can feel closer to a conversation than to a form. For a feature where trust mattered this much, that became part of the design." }
        ]
      },

      { impact: true, n:"07", t:"WHAT IT BECAME", tocLabel:"Impact",
        lead: "From an open prompt to the Snap stage in three weeks.",
        metrics: [
          { v: "300+", label: "Snap employees at the live presentation" },
          { v: "03",   label: "Weeks from open prompt to functional prototype" },
          { v: "02",   label: "Partner organizations grounding the concept" }
        ],
        vimeo: {
          id: "1224154680",
          title: "Team Housing Security 2026 - final presentation at Snap",
          fallback: "images/snap-presentation-fallback.jpg"
        },
        statement: "The final concept became a functional prototype built across design, engineering and marketing, and presented live to more than 300 Snap employees.\n\nMore time spent inside the feature would not mean a better product. A successful session could be very short: find something useful, and continue with the organization on the other side."
      },

      { insights: true, n:"08", t:"HOW SUCCESS WOULD BE MEASURED", tocLabel:"Measuring success",
        lead: "If developed further, success would be measured by how well Resources helps someone find and reach useful support, not by how long they stay in the experience.",
        items: [
          { k:"Discovery",
            v:"How often people find resources that match what they are looking for." },
          { k:"Handoff",
            v:"How often someone moves from a resource to a clear next step with a verified organization." },
          { k:"Time to help",
            v:"How long it takes someone to go from looking for help to something they can act on." },
          { k:"Follow-through",
            v:"What happens after someone leaves Snapchat, such as making contact or starting an application." },
          { k:"Accuracy",
            v:"How often resource information is correct, current, and safe to use." },
          { k:"Trust",
            v:"Whether people feel confident enough in the information to take the next step." }
        ]
      },

      { reflection: true, n:"09", tocLabel:"Reflection",
        body: "Knowing what not to build made the feature stronger. At first it was easy to imagine Resources doing more inside Snapchat: applications, eligibility, appointments, even communication with organizations. The real opportunity sat earlier in the journey, in helping someone find support, understand it and feel comfortable taking the next step.",
        prompts: [
          { q: "What I underestimated",
            a: "How much of trust has to be designed rather than added at the end. It was not only about accurate information. Language, privacy, testimonials and even where Resources appeared could change whether someone felt supported or exposed." },
          { q: "What doing less made possible",
            a: "Conversations with S.P.Y. and St. Joseph Center made the boundary clear. They already had the expertise to provide the help. Resources became stronger once the goal stopped being to replace that work and became to make the connection easier." },
          { q: "The question that kept it focused",
            a: "Does this actually make it easier for someone to reach help? Anything that could not answer yes came out of scope." }
        ]
      }

    ]
  },
  pixelgame: {
    contribution: "Designed the gameplay systems and interface, created the original artwork and frame-by-frame animations, and built the browser game with AI coding assistance. Connected movement, combat, and progression around a single dash mechanic, with environmental storytelling that players can discover at their own pace.",
    tag: "Game Design - UX / Interaction - Illustration - World Building",
    title: "CALLISTO'S RETRIBUTION",
    duration: "Ongoing",
    role: "Solo Designer / Developer / Artist",
    team: "Solo",
    tools: "JavaScript, Codex, Claude Code, Procreate, Figma",
    context: "Personal Project",
    focus: "Game design, systems design, world building, pixel art, front-end development",
    status: "In Development",
    accent: "linear-gradient(90deg,#6e0000,#bb2200)",
    cover: {
      subtitle: "A browser roguelike where the world is there for whoever looks for it."
    },
    hero: {
      vid: "images/callisto-thumb.mp4",
      alt: "Callisto's Retribution cover",
      badge: "In Progress"
    },
    sections: [

      { context: true, n:"01", t:"OVERVIEW", tocLabel:"Overview",
        lead: "Callisto started as a world, not a game.",
        body: "The characters, conflicts and larger story existed long before Retribution. The challenge was figuring out how someone should experience all of it.\n\nA novel could explain the world. Animation could show it exactly as imagined. But both would decide what the audience sees, when they see it and how much attention they need to give it.\n\nCallisto needed something that could work at different levels of investment.",
        midImg: "images/callisto-title.jpg",
        midAlt: "Callisto's Retribution title card",
        subhead: "What if the story was there for whoever wanted to find it?",
        body2: "A game created a different relationship with the world.\n\nSomeone could come in because moving and fighting felt good. Another player could pay attention to the environments, characters and smaller details and slowly understand something much larger.\n\nNeither experience needed to feel incomplete.",
        why: "The story could reward attention without demanding it. That became the foundation of Retribution."
      },

      { impact: true, n:"02", t:"THE SOLUTION", tocLabel:"The solution",
        lead: "A fast roguelike where the world lives around the run.",
        metrics: [
          { v: "30+",  label: "Upgrades in the current pool" },
          { v: "200+", label: "Original assets created so far" },
          { v: "01",   label: "Mechanic carrying movement and combat" }
        ],
        vid: "videos/callisto-overview.mp4?v=2",
        alt: "A full run through Callisto's Retribution, from the first floor upward",
        statement: "Callisto's Retribution is a browser-based 2D platformer built around short, aggressive runs through a hostile world. The player climbs through floors, fights enemies, collects Scrap and builds Callisto differently each time.\n\nDeath resets the run. The world does not. Repeated runs create new builds, new encounters and more opportunities to understand the places and characters surrounding them."
      },

      { showcase: true, n:"03", t:"CORE FLOW", tocLabel:"Core flow",
        lead: "One run is deliberately simple. Five steps carry the entire game, and each one assumes the player will end up somewhere different than last time.",
        items: [
          { label:"Step 01 - Enter a floor",
            title:"Every floor creates a moment to rest",
            caption:"Each run climbs through a sequence of short floors. Moving between them gives the player a brief pause before the next encounter, upgrade choice, or discovery.",
            vid: "videos/callisto-flow-01.mp4?v=2",
            poster: "videos/callisto-flow-01-poster.jpg?v=2",
            aspect: "1 / 1",
            alt: "Callisto running and dashing through the first floor to the exit" },

          { label:"Step 02 - Move and fight",
            title:"One mechanic does both jobs",
            caption:"Callisto's main ability is a blade dash. It closes distance, crosses gaps, damages enemies and can be chained into longer movements and combos.\n\nThe same action drives both traversal and combat.",
            vid: "videos/callisto-flow-02.mp4?v=2",
            poster: "videos/callisto-flow-02-poster.jpg?v=2",
            aspect: "1 / 1",
            alt: "The blade dash crossing a gap, then chaining through an enemy" },

          { label:"Step 03 - Collect Scrap",
            title:"Surviving longer buys more options",
            caption:"Enemies drop Scrap, the main currency of a run.\n\nSurviving longer creates more opportunities to change how Callisto plays.",
            vid: "videos/callisto-flow-03.mp4?v=2",
            poster: "videos/callisto-flow-03-poster.jpg?v=2",
            aspect: "1 / 1",
            alt: "Callisto defeating an enemy, collecting its Scrap, then buying an extra life" },

          { label:"Step 04 - Build around what appears",
            title:"The choices change every floor",
            caption:"Scrap can be exchanged for upgrades. There are more than 30 in the current system, but the available choices change from floor to floor.\n\nThe player cannot rely on getting the same build twice.",
            vid: "videos/callisto-flow-04.mp4?v=2",
            poster: "videos/callisto-flow-04-poster.jpg?v=2",
            aspect: "1 / 1",
            alt: "Callisto walking between two upgrades before choosing one" },

          { label:"Step 05 - Keep climbing or start again",
            title:"Fight. Adapt. Climb. Die. Repeat.",
            caption:"Eventually the run ends.\n\nThe next one starts from the same mechanics, but a different sequence of upgrades creates another problem to solve.",
            vid: "videos/callisto-flow-05.mp4?v=2",
            poster: "videos/callisto-flow-05-poster.jpg?v=2",
            aspect: "1 / 1",
            alt: "A run ending and the next one starting immediately" }
        ]
      },

      { insights: true, n:"04", t:"UNDERSTANDING THE LOOP", tocLabel:"Understanding the loop",
        lead: "Roguelikes and arcade platformers became references for specific design questions: what makes another run worth starting, when does repetition become frustrating, and how much downtime breaks the rhythm? Those questions shaped Callisto’s focus on a versatile dash, changing upgrade choices, and short floors that give players room to breathe.",
        items: [
          { k:"The question that changed",
            v:"Instead of asking whether a game was simply fun, the questions became specific. Why did this encounter work? What made this upgrade actually change how I played? Why did dying make me want another run instead of making me stop?" },
          { k:"Convention against function",
            v:"Looking at games this way helped separate genre conventions from the parts that actually supported Callisto." },
          { k:"Not another roguelike",
            v:"The goal was never to reproduce one. It was to understand why these systems worked well enough to decide which ones belonged here and which ones needed to change." },
          { k:"What was left out",
            v:"Part of the same process was recognizing which systems Callisto did not need at all, which was as useful as deciding what to keep." }
        ]
      },

      { impact: true, t:"WHAT THAT LOOKED LIKE", tocLabel:false,
        lead: "Playing other games as systems rather than as entertainment.",
        img: "images/callisto-game-research.jpg",
        alt: "Reference games studied while designing Callisto's Retribution"
      },

      { moments: true, sideMedia: true, n:"05", t:"DESIGN DECISIONS", tocLabel:"Design decisions",
        lead: "The core loop is small on purpose. After understanding what made similar games repeatable, the challenge became shaping those ideas around Callisto instead of following the genre. Every major system had to defend its place.",
        items: [
          { title: "The world needed to be discovered, not delivered",
            stance: "Chose a game over a novel or an animation.",
            body: "Choosing a game meant the core interaction had to stand on its own. Movement and combat became the immediate reason to play, while environments and optional discoveries carried the larger story. Players could decide how closely to follow it without being required to stop the run.",
            img: "images/callisto-bg-final.png",
            aspect: "16 / 9",
            alt: "An environment built to carry part of the story on its own",
            caption: "The world explains itself to whoever looks" },

          { title: "The genre had to make that idea sustainable",
            stance: "Used the roguelike structure to keep a large world playable.",
            body: "Choosing a game created another challenge: how could one person make a large world playable without building every part of it at once?\n\nRepeated runs let the same spaces and mechanics support different builds, encounters, and discoveries. That gave the world room to grow while keeping the scope manageable as a solo project.\n\nThe structure also fit Callisto’s tone. Death, repetition, and pushing slightly further each time belonged in a world meant to feel quick, aggressive, and unforgiving." },

          { title: "Repetition only works if the basic action keeps getting better",
            stance: "Made the dash the foundation of movement and combat.",
            body: "A roguelike asks someone to repeat the same fundamental interactions many times. That made the core movement more important than adding more mechanics.\n\nThe dash attacks. The dash moves. The dash escapes. The dash crosses gaps. Once movements start chaining together, it becomes the foundation for combos.\n\nA new player mostly uses it to stay alive. An experienced player uses the exact same input to control the entire room. The mechanic never needs to become harder to understand. Its depth comes from how much better the player becomes at using it.",
            vid: "videos/callisto-moment-dash.mp4?v=2",
            poster: "videos/callisto-moment-dash-poster.jpg?v=2",
            aspect: "1 / 1",
            alt: "The dash used to move, attack and escape, then chained into a combo",
            caption: "Same input, beginner and advanced" },

          { title: "Variety should force adaptation, not just add more content",
            stance: "Made the upgrade pool partly random on purpose.",
            body: "Once the player understands the dash, repetition creates another risk. If every run offered the same progression, there would eventually be one correct way to play.\n\nMore than 30 upgrades exist in the current pool, but only a random selection appears between floors. Sometimes the ideal upgrade shows up. Sometimes it does not. The interesting part became making something useful out of whatever the game gives you.\n\nInstead of memorizing the best build, players begin understanding relationships between abilities. And if they find a combination powerful enough to almost break the game, good. Learning how to exploit the system is part of mastering it.",
            vid: "videos/callisto-moment-build.mp4?v=2",
            poster: "videos/callisto-moment-build-poster.jpg?v=2",
            aspect: "1 / 1",
            alt: "Upgrades pulled from the same pool building a different run",
            caption: "Same pool, two different games" },

          { title: "Difficulty changes what the same loop means",
            stance: "Kept the pressure instead of softening it.",
            body: "Callisto could have been more forgiving. But once the pressure was removed, the fast arcade feeling started disappearing with it. The real question was how to make that difficulty valuable at different skill levels.\n\nFor a newer player, a run is mostly about experimentation. Try an ability. Fight something new. Reach another floor. See how far this build survives.\n\nAs the player improves, the exact same game becomes an optimization problem. Early floors become something to clear quickly. Upgrade choices become calculated. Movement becomes more aggressive. The goal shifts toward exploiting a build well enough to reach the brutally difficult sections as fast as possible.\n\nThe systems stay the same. The player changes what they use them for. That lets experimentation and mastery coexist without needing separate modes." },

          { title: "A fast game still needs somewhere to breathe",
            stance: "Used the floor structure as the pause.",
            body: "Combat, difficulty and constant adaptation made continuous play exhausting. The game needed breaks without losing momentum.\n\nEach floor is short enough to preserve the arcade rhythm, but reaching another one creates a small sense of resolution. It becomes a place to introduce a different encounter, offer another upgrade, change the environment or quietly reveal another part of the world.\n\nThose pauses also connect back to the original reason Callisto became a game. The player is never forced to stop for the story. The structure simply keeps giving them opportunities to notice it.",
            vid: "videos/callisto-moment-floor.mp4?v=2",
            poster: "videos/callisto-moment-floor-poster.jpg?v=2",
            aspect: "1 / 1",
            alt: "Callisto standing still and breathing on a quiet platform above the city",
            caption: "The pause that keeps the rhythm" }
        ]
      },

      { artifacts: true, n:"06", t:"BUILDING THE WORLD", tocLabel:"Building the world",
        lead: "Retribution is being built as a game system and a visual world at the same time. It is developed in JavaScript, with Codex and Claude Code used as coding assistants, and the goal has been to keep it fully playable while the visual language keeps evolving rather than waiting for every final asset before testing how it feels.",
        items: [
          { label:"Asset sheet",
            body:"More than 200 original assets exist so far: characters, environments, enemies, animation frames, interface elements and effects. They are drawn as one system, so a new asset can enter the game without looking like it came from somewhere else.",
            img:"images/callisto-sprite-callisto.png",
            contain:true,
            caption:"One visual language across every asset" },

          { label:"Animation process",
            body:"Movement is animated frame by frame. Enemies and effects follow the same constraints so combat stays readable at full speed.",
            img:"images/callisto-process-attack.jpg",
            caption:"Readable at the speed the game is played" },

          { label:"Environment development",
            body:"Locations are built to carry information on their own, so a floor can introduce part of the world without interrupting the run.",
            img:"images/callisto-result2.jpg",
            caption:"Environments doing narrative work" }
        ]
      },

      { triad: true, n:"07", t:"WHAT COMES NEXT", tocLabel:"Next steps",
        lead: "The core gameplay loop, movement, combat, floor progression and the 30+ upgrade system are already playable. Some of the current art is still placeholder work, the storytelling systems are integrated but the larger narrative is still being written, and boss encounters are still in development.",
        items: [
          { n:"N / 01", title:"Finish the world",
            body:"Replace the remaining placeholder art and continue building environments, characters, effects and interface around the final visual language." },
          { n:"N / 02", title:"Build the narrative through play",
            body:"Continue writing the larger story and connect those moments to environments, encounters and optional discoveries instead of relying on exposition." },
          { n:"N / 03", title:"Complete the run",
            body:"Design and implement boss encounters that push the movement and upgrade systems further while giving major story moments a mechanical payoff." }
        ]
      },

      { reflection: true, n:"08", tocLabel:"Reflection",
        body: "The foundation is playable. The next step is turning that system into the full world Callisto was originally imagined to be.\n\nMost of the work so far has been restraint. The world is large, and nearly every decision came down to how little of it had to be forced on the player for the rest to still be there.",
        prompts: [
          { q: "Why this became a game",
            a: "A novel or an animation would have decided what someone sees and how much attention they owe it. A game let the story reward attention without demanding it." },
          { q: "What the genre actually solved",
            a: "The roguelike was not picked for its mechanics. Repeated runs made a large world reusable, which is the only reason a project this size stays browser playable and solo buildable." },
          { q: "What I am watching next",
            a: "Whether players who came in for the movement start noticing the world around it. That is the whole premise, and it is the one thing the systems cannot guarantee on their own." }
        ]
      }

    ]
  },
  shiroiblock: {
    contribution: "Created the lettering, brand identity, and garment visualizations, combining typography and photography.",
    tag: "Visual Identity",
    title: "SHIROI BLACK",
    duration: "3 Weeks", role: "Visual Designer",
    tools: "Blender, Adobe InDesign, Photoshop, Illustrator, Calligraphy Tools",
    context: "Visual Identity",
    accent: "linear-gradient(90deg,#cc0077,#ff1aaa)",
    caseStudy: "https://drive.google.com/file/d/1Kyq5KmWPhGCBE_99pdqa5MKTmwUIqiG3/preview",
    /* The mark as a physical object. A holographic die-cut of the lettering,
       tilting to the pointer over the topo paper, which is the closest the page
       gets to the "treat the work as an object" shift described in section 03. */
    hero: {
      sticker: "images/shiroi-sticker.svg",
      topo: "images/shiroi-topo.jpg",
      finish: "rare",
      rotate: -3,
      alt: "Shiroi Black lettering as a holographic die-cut sticker"
    },
    sections: [
      { n:"01", t:"THE CONCEPT", b:"Shiroi means white in Japanese. Paired with Black, the name itself is the identity, built entirely on contrast. A fashion brand where blackletter typography meets atmospheric photography, designed to be worn.", img:"images/shiroi-logo.png", imgContain: true },
      { n:"02", t:"THE PROCESS", b:"It started with a fountain pen. Gothic letterforms drawn by hand, scanned, then refined in Illustrator. Photography captured in-studio for tone and texture. The full system built across Photoshop, InDesign, Procreate, and Blender for 3D garment visualization.", imgs:["images/shiroi-joggers.jpg","images/shiroi-hoodie.jpg","images/shiroi-tshirt.jpg"] },
      { n:"03", t:"KEY DECISIONS", b:"Some of the choices that shaped how Shiroi Black came together.", decisions: [
        { title: "BUILDING FROM PERSONAL EXPRESSION", body: "The project didn't start with a clear brief or a client asking for a fashion brand. It started with an interest in blackletter typography and wanting to explore where that could go. That personal starting point shaped every decision that followed. Instead of designing for a target market first, the visual language came from what felt honest and compelling, then worked outward from there. The brand ended up being a reflection of that process. Not a manufactured identity, but one that developed from following something that genuinely felt worth exploring." },
        { title: "COMBINING PHOTOGRAPHY AND TYPOGRAPHY", body: "At some point it stopped feeling like just a lettering project. The gothic forms had a specific mood, and photography felt like the right medium to carry that further. The challenge was making both elements feel like they belonged together without one overwhelming the other. The typography needed space, and the photography needed to have the same sense of weight and contrast that the letterforms already had. The combination ended up defining the brand more than either element alone would have. The identity came from that tension between the two." },
        { title: "KEEPING THE LETTERING EXPRESSIVE", body: "Cleaner iterations made the lettering more consistent, but lost some of the character of the original pen strokes. I kept those irregularities when refining the mark in Illustrator, balancing legibility with the hand-drawn quality that started the project." },
        { title: "FROM FLAT PIECES TO OBJECTS", body: "At first, the work existed as individual flat visuals. As the project developed, the focus shifted toward pushing the identity further. Working in 3D allowed for more experimentation and made it possible to treat the work as an object rather than something placed in the center of a page. It opened up new ways to explore form, depth, and composition. This shift helped the identity feel more complete, not limited to flat outputs but able to exist across different formats." }
      ]},
      { n:"04", t:"AUDIENCE FEEDBACK", b:"Before any physical prototyping, 3D renders were used to survey 20 people across four groups: trend buyers, design students, Instagram followers, and mall shoppers.", chart: {
        unit: '%', max: 100, caption: '20 people surveyed across 4 groups',
        data: [
          { label: "Would wear designs", v: 72 },
          { label: "Liked typography + photo fusion", v: 80 },
          { label: "Suggested tweaks", v: 35 },
          { label: "Not interested", v: 20 }
        ]
      }},
      { n:"05", t:"THE RESULT", b:"72% said they'd wear it. 80% responded to the typography and photography fusion. Shiroi Black went from a letterform experiment to a defined visual identity informed by audience feedback.", img:"images/shiroi-folded.png", imgLight: true },
      { reflection: true, body: "This project made it clear that design doesn't always follow a straight path. The most interesting outcomes often come from following an instinct before knowing where it leads. Starting from personal interest rather than a defined brief meant trusting the process more than usual. There was no client to check in with, no brief to return to when things felt unclear. The direction had to come from the work itself. It also pushed me to move between disciplines in a way that felt unfamiliar at the time. Lettering, photography, 3D visualization, and layout had to function as one system, not just a collection of deliverables. Getting those pieces to feel cohesive required more iteration than expected. Looking back, this is one of the projects where I had the most creative freedom, and that made it harder in a different way. Having no constraints meant having to create your own. I learned more about how I work from this one than from most other projects." }
    ]
  },
  dreamwave: {
    contribution: "Designed and built DreamWave Studio, a free browser tool for giving 3D models a retro look, with AI coding assistance. Modeled Glitter, the original character that introduces the app, and used feedback from early testing to reshape how new users get started.",
    tag: "Creative Tools - 3D - Web Application",
    title: "DREAMWAVE STUDIO",
    year: "2026",
    role: "Designer / Developer",
    tools: "Figma, Blender, JavaScript, Three.js, Claude Code",
    context: "Creative Tools / 3D / Web Application",
    status: "Functional Browser App",
    live: "https://rehsari.github.io/dreamwave-studio/", liveLabel: "Try DreamWave",
    accent: "linear-gradient(90deg,#003d10,#00aa33)",
    cover: {
      subtitle: "A free browser tool for making 3D models look like they came out of an old game console."
    },
    /* Glitter herself, turnable, instead of a frame of a render. She is the
       sample model the whole app opens with, so a fixed camera is the one thing
       this cover should not be. Self-contained in /glitter-viewer and loaded in
       an iframe, so its three.js and its CSS never touch this page. Five clicks
       on her opens clean.html — the same model with the effects switched off. */
    hero: {
      glitter: true,
      alt: "Glitter, the 3D character included with DreamWave Studio, turnable"
    },
    sections: [

      { context: true, n:"01", t:"WHY THIS EXISTS", tocLabel:"Overview",
        lead: "The model was the easy part.",
        body: "Low poly is where a lot of people start in 3D. The shapes are simple, the textures are small, and a finished model feels within reach. Making it look like it belongs in an old PlayStation game is where things get hard.\n\nBlender add-ons could do parts of it, but they came with complicated settings, tutorials, and a lot of trial and error. Getting the look right could take longer than making the model.\n\nDreamWave started as a personal way around that problem. It only had to make sense to one person. Then it became clear that anyone learning 3D could run into the same wall, and the project changed.",
        why: "The project became about turning a tool only its maker understood into something other people could pick up and find useful."
      },

      { context: true, n:"02", t:"HOW THE SYSTEM WORKS", tocLabel:"The system",
        lead: "Every look is built from three parts: a machine, a tape, and a screen.",
        body: "An old picture went through several devices before anyone saw it. A console drew it, a tape might have recorded it, and a television showed it. Each one left its own marks.\n\nDreamWave works in the same order. Choose a PS1, record it to VHS, and play it on a tube TV. The 12 looks are ready-made starting points, and the parts underneath can be changed.\n\nEverything runs in the browser. There is nothing to install, and models never leave the user's computer.",
        midVid: "videos/dreamwave-demo.mp4",
        midPoster: "videos/dreamwave-demo-poster.jpg",
        midAspect: "1440 / 780",
        midAlt: "A red Porsche turning on an old TV screen while the cursor moves through the Look, Model, Scene and Export controls",
        midCaption: "The full workspace: look, model, scene, and export controls beside a live preview. Porsche model: <a href='https://sketchfab.com/3d-models/porsche-911-32-carrera-coupe-26953936409c4ee7b9de11caa37e52f1' target='_blank' rel='noopener'>cepela</a>, <a href='https://creativecommons.org/licenses/by/4.0/' target='_blank' rel='noopener'>CC BY 4.0</a>"
      },

      { showcase: true, n:"03", t:"THE CORE FLOWS", tocLabel:"Core flows",
        lead: "Three steps carry the experience. People can follow all of them or just start pressing buttons.",
        items: [
          { label:"Flow 01 - Import",
            title:"Bring your own model",
            caption:"Drag a 3D file into the window and it appears, ready to turn around. No scene to set up.",
            vid: "videos/dreamwave-flow-01.mp4",
            poster: "videos/dreamwave-flow-01-poster.jpg",
            aspect: "1080 / 912" },

          { label:"Flow 02 - Experiment",
            title:"Make it look old",
            caption:"Each button is a different kind of old: ASCII, arcade, a bootleg tape. This one ends on Handheld, which redraws the apple as pixel art, shown on a curved TV.",
            vid: "videos/dreamwave-flow-02.mp4",
            poster: "videos/dreamwave-flow-02-poster.jpg",
            aspect: "1080 / 912" },

          { label:"Flow 03 - Export",
            title:"Take it with you",
            caption:"Choose a shape and save a picture, a GIF, or a video. Export stays at the bottom of the panel, whatever else is open.",
            vid: "videos/dreamwave-flow-03.mp4",
            poster: "videos/dreamwave-flow-03-poster.jpg",
            aspect: "1080 / 912" }
        ]
      },

      { triad: true, n:"04", t:"RESEARCHING THE IMPERFECTIONS", tocLabel:"Research",
        lead: "A pixelated image doesn't automatically look like a PS1 game.",
        body: "This was the hard part. Each flaw had a cause, and knowing the cause made it possible to turn it into a control.",
        items: [
          { n:"H / 01", title:"The PS1 couldn't keep still",
            vid:"videos/dreamwave-research-ps1.mp4", poster:"videos/dreamwave-research-ps1-poster.jpg",
            alt:"A low-polygon skeleton turning in a stone dungeon, its edges snapping in small steps",
            credit:'PS1-style render: <a href="https://github.com/TotesNotJosh/PS1-3D-Shader" target="_blank" rel="noopener">TotesNotJosh</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, slowed down',
            body:"The PlayStation placed points on screen with limited precision, so edges snapped from pixel to pixel as things moved. It also ignored perspective when drawing textures, which made them bend and slide. DreamWave recreates both on purpose." },
          { n:"H / 02", title:"VHS had a color problem",
            vid:"videos/dreamwave-research-vhs.mp4", poster:"videos/dreamwave-research-vhs-poster.jpg",
            alt:"An early computer animation of a desk and keyboard, with bands of tracking noise rolling through the tape",
            credit:'VHS footage: <a href="https://archive.org/details/tracking_201702" target="_blank" rel="noopener">Stanford Media Lab</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>, cropped',
            body:"Tape kept more detail in brightness than in color. That's why colored edges look soft and sit slightly beside the shape they belong to. DreamWave treats the two separately, then adds tracking noise and jitter." },
          { n:"H / 03", title:"Fewer colors, more tricks",
            vid:"videos/dreamwave-research-dither.mp4", poster:"videos/dreamwave-research-dither-poster.jpg",
            alt:"Jupiter's Great Red Spot dithered in PICO-8 oranges, then CGA cyan and magenta, then Game Boy greens",
            credit:'Voyager 1 footage: <a href="https://photojournal.jpl.nasa.gov/catalog/PIA02259" target="_blank" rel="noopener">NASA/JPL</a>',
            body:"Old hardware mixed patterns of pixels to suggest colors it couldn't show. DreamWave includes those patterns, palettes like PICO-8 and CGA, and the option to import custom ones." }
        ]
      },

      { moments: true, sideMedia: true, n:"05", t:"KEY DESIGN DECISIONS", tocLabel:"Design decisions",
        lead: "Testing started with friends, six people in all. The effects weren't the problem. People opened the app and didn't realize what it was.",
        items: [
          { title: "Give people something to break",
            stance: "Answered the confusion with a character instead of instructions.",
            body: "To the person who built it, an empty window with a panel of sliders was obviously a retro effects tool. To everyone else it was an empty window with a panel of sliders. Nothing on screen said what the app was for, or gave anyone a reason to touch it.\n\nA written explanation would have been one more thing to get through. Glitter shows it instead. She is an original character modeled in Blender, inspired by late 90s and early 2000s games, and her big shapes, flat textures, and hard edges make every effect easy to see.\n\nThe app now opens with her already on screen. Press a button, she changes, and the purpose is clear. Bringing in another model can come later.",
            vid: "videos/dreamwave-moment-01.mp4",
            poster: "videos/dreamwave-moment-01-poster.jpg",
            aspect: "828 / 1080",
            caption: "One model, eight looks" },

          { title: "Make the controls feel at home",
            stance: "Used old desktop software to organize a complicated tool.",
            body: "The first draft was a dark panel with every slider open. That works when the person using it is also the person who made it.\n\nVersion 1 borrowed the gray windows and boxed groups of old desktop software. The app finally looked like the era it was recreating, but new features kept piling into one column. The save button ended up more than three screens down.\n\nThe current version keeps the style and fixes the structure. Look, Model, and Scene each have a tab, sections fold away, and Export never leaves the screen. There are more looks than before, and less to scroll past.",
            vid: "videos/dreamwave-moment-02.mp4",
            poster: "videos/dreamwave-moment-02-poster.jpg",
            aspect: "828 / 1200",
            caption: "The same three jobs in each version: picking a look, adjusting it, and exporting" },

          { title: "It got bigger than one model",
            stance: "Turned a personal experiment into a tool for other people's work.",
            body: "A personal tool only has to handle its maker's files. Opening it up meant handling everyone else's: different formats, sizes, and animations.\n\nIt also raised the question of what happens after the look is right. A good picture of a sprite isn't much use in a game, so DreamWave can also save a full sprite sheet, with every direction and every frame. Someone who starts with a simple low poly model can leave with something to put in a game.",
            vid: "videos/dreamwave-moment-03.mp4",
            poster: "videos/dreamwave-moment-03-poster.jpg",
            aspect: "1 / 1",
            caption: "Three models, three looks: Handheld, Comic, and VHS. <a href='https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox' target='_blank' rel='noopener'>Fox</a>: PixelMannen, animated by tomkranis, converted by AsoboStudio and scurest, <a href='https://creativecommons.org/licenses/by/4.0/' target='_blank' rel='noopener'>CC BY 4.0</a>. <a href='https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/RobotExpressive' target='_blank' rel='noopener'>Robot</a>: Tomás Laulhé, CC0. <a href='https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BoomBox' target='_blank' rel='noopener'>Boombox</a>: Microsoft, CC0" }
        ]
      },

      { diagram: true, n:"06", t:"WHERE IT STANDS", tocLabel:"Where it stands",
        lead: "DreamWave is free, live, and works without an account. How well the new version explains itself is the next thing to find out. Testing with friends came before version 2, so the next round should include people who have never heard of the project, starting with three to five.",
        diagramLabel: "What the next round of testing looks for",
        diagramSub: "3 areas - 5 questions",
        layers: [
          { title:"First impression", items:["Can people say what the app is for without being told?","Can a beginner save a picture without help?"] },
          { title:"Finding a look",     items:["Which looks do people try first?","Do machine, tape, and screen make sense without an explanation?"] },
          { title:"Their own files",  items:["Which models load wrong?"] }
        ],
        caption: "The next round tests whether the app explains itself."
      },

      { reflection: true, n:"07", tocLabel:"Reflection",
        body: "DreamWave began as a personal shortcut for making 3D work look like an old video game. Building an editing tool for other people was never the plan.",
        prompts: [
          { q: "What was underestimated",
            a: "How different building an effect is from making it usable. A slider can work perfectly and still mean nothing to someone who doesn't know what it controls." },
          { q: "What changed along the way",
            a: "The hard part moved. At first it was recreating the effects. Once those worked, it was making them make sense to someone who hadn't spent weeks building them." },
          { q: "What would be different next time",
            a: "Bringing other people in sooner. At first the only test was whether the app made sense to the person making it, so nobody noticed that it never said what it was." }
        ]
      }
    ]
  },
  modulecraft: {
    contribution: "Designed the chair structure and interlocking parts, from sketches through physical prototyping.",
    tag: "Product & 3D - Visual Identity",
    title: "MODULECRAFT",
    duration: "4 Weeks", role: "Product Designer",
    tools: "Adobe Illustrator, Laser cutter",
    caseStudy: "https://drive.google.com/file/d/1vG8n3oWmztDybCSz6trVwA-iHJle-S3q/preview",
    context: "Academic Furniture Project - 2022",
    accent: "linear-gradient(90deg,#001a3d,#1a6fd4)",
    /* The chair itself, drawn in code and turnable, instead of a photograph of it.
       A flat-pack object whose whole idea is the rib structure reads better when
       you can rotate it than from any single fixed angle. Desktop only — the
       still render below carries phones and anything without WebGL. */
    hero: {
      chair: true,
      img: "images/modulecraft-chair.png",
      alt: "The ModuleCraft lounge chair, built from interlocking corrugated cardboard ribs"
    },
    sections: [
      { n:"01", t:"THE PROBLEM", b:"Furniture is one of those things that feels too expensive for what it is, especially in dorm rooms and transitional spaces where you know you will be moving in a year. ModuleCraft came from a simple constraint: what if the chair cost almost nothing and could be recycled when you were done with it?", img:"images/modulecraft-problem.jpg" },
      { n:"02", t:"THE IDEA", b:"The whole design is built around interlocking cardboard panels with no glue, no screws, no tools. The ribs slot into each other and the structure gets more stable under load. The material limitation ended up shaping the visual identity: that grid of intersecting cardboard became what the chair looks like.", imgs:["images/modulecraft-sketch-top.jpg","images/modulecraft-sketch-bottom.jpg"], imgsSquare:true },
      { n:"03", t:"WHAT THE DATA SAID", b:"Before building anything at full scale, 42 people were surveyed on what they would prioritize in budget furniture. Comfort ranked first, durability second. That shaped the direction: a dense rib structure that distributes weight across the whole frame rather than relying on cushioning or extra material. On purchase intent, 50% said yes outright and 36% were open to it given structural proof. The prototype was the answer to that second group.", chart: {
        unit: '%', max: 100, caption: '42 people surveyed on furniture priorities',
        data: [
          { label: "Ranked comfort #1", v: 42 },
          { label: "Ranked durability #1", v: 33 },
          { label: "Ranked sustainability #1", v: 18 },
          { label: "Ranked space efficiency #1", v: 7 }
        ]
      }},
      { n:"04", t:"THE BUILD", b:"Started with hand sketches to work out proportions and joint geometry, then cut early tests by hand to check if the slots would hold. Once the basic structure was working, moved to a laser cutter for precision at full scale. The slot tolerances need to be right or the panels do not lock. Built the final prototype from recycled corrugated cardboard with no extra reinforcement, just to see how far the material could go on its own.", imgs:["images/modulecraft-lasercut.jpg","images/modulecraft-pieces.jpg"], imgsSquare:true },
      { n:"05", t:"KEY DECISIONS", b:"Some of the choices that shaped how ModuleCraft came together.", decisions: [
        { title: "PROTOTYPING EARLY AND OFTEN", body: "Prototyping became a key part of the process early on. With the flexibility of the 3D cutter, smaller versions were built first using thinner materials to test whether the structure would actually work. Changes could be made directly through the cutter, which made it easier to explore different iterations quickly. This helped catch structural issues early, before they became harder to fix. What didn't hold at a smaller scale wouldn't hold at full size, so this step made the later versions more reliable." },
        { title: "DESIGNING THROUGH INTERLOCKING PARTS", body: "The chair was designed to be easy to assemble, which meant limiting the system to interlocking pieces without adhesives or extra hardware. This created a challenge. The structure had to feel stable and solid, while still being simple enough to put together. The solution came from how the pieces connect. When the interlocking system is done correctly, the connections themselves create strength, rather than relying on added support." },
        { title: "DESIGNING AROUND USER PRIORITIES", body: "Comfort and durability ranked highest in the survey, so the chair needed to do more than assemble easily. Those priorities guided the proportions and the dense rib structure, which distributes weight across the frame. The cardboard constraint had to support those priorities as well as the project’s cost and recycling goals." },
        { title: "USING ERGONOMICS TO DEFINE FORM", body: "Comfort became a central requirement, which meant the shape couldn't be arbitrary. Ergonomic research guided the proportions, angles, and overall form of the chair. Measurements and adjustments were made to make sure the chair could actually be used, not just assembled. This helped balance the structural system with something that feels usable over time." }
      ]},
      { n:"06", t:"THE RESULT", b:"A working chair built entirely from recycled corrugated cardboard. No screws, no glue, no tools. The interlocking rib structure holds adult body weight and flat-packs for storage. Estimated production cost at scale: $6.30.", imgs:["images/modulecraft-render.png","images/modulecraft-context.jpg"], imgsSquare:true },
      { reflection: true, body: "This project made it clear how different it is to design something that has to physically work. Ideas that seem simple on paper quickly become more complex once they have to hold weight, stay stable, and be comfortable. Prototyping became an important tool because it was the only way to understand what actually worked and what didn't. Working with constraints also changed how decisions were made. Limiting the design to interlocking cardboard meant every choice had to contribute to structure and stability. There was less room for guesswork, and more focus on testing and adjusting. It also showed how important it is to design around real priorities. Feedback made it clear that comfort and durability mattered most, so those had to guide the direction, even when it meant making compromises. More than anything, this project was about turning an idea into something that can actually be used, not just something that works conceptually." }
    ]
  },
  pantri: {
    contribution: "Led UX and interface design across onboarding, meal planning, shopping, pantry tracking, and cooking. Connected these flows into an experience that adapts when purchases change or meals are skipped, with a focus on reducing manual tracking and keeping users in control.",
    tag: "Product Design - AI Experience - Smart Packaging",
    title: "PANTRI",
    duration: "6 Weeks",
    role: "Lead UX / Product Designer",
    team: "Cory Cantrell, Tyler Lin",
    tools: "Figma, React",
    context: "Product Design - Spring 2026",
    status: "Functional Prototype",
    accent: "linear-gradient(90deg,#8a8470,#F8F6EC)",
    cover: {
      subtitle: "A grocery system that knows what you bought and helps you actually use it."
    },
    hero: {
      img: "images/pantri-header.jpg",
      alt: "Pantri brand key art: the wordmark and Shop with intention tagline beside a phone showing a recipe screen",
      badge: "Prototype - 2026"
    },
    sections: [

      { context: true, n:"01", t:"WHY THIS EXISTS", tocLabel:"Overview",
        lead: "Planning meals, buying groceries, storing food and deciding what to cook are usually treated as four separate moments.",
        body: "Grocery stores already record what leaves at checkout. Once the receipt prints, that information stops helping the person who bought it. Pantri explores what could happen if stores gave that data back. Through grocery store partnerships, purchases would appear automatically inside a digital pantry. Pantri then connects those ingredients to recipes, estimates when food should be used, and adjusts the plan when the week changes.",
        why: "The goal was never to make people track everything more carefully. It was to make tracking almost disappear. Pantri was designed around one question: how much work could the system remove without taking control away from the user?",
        img: "images/pantri-context.jpg",
        alt: "A shopper walking through a grocery store past the produce section",
        imgCredit: "Photo by Kevin Laminto on Unsplash"
      },

      { impact: true, t:"WHY THIS MATTERS", tocLabel:false,
        lead: "Three numbers framed the project before a single screen existed.",
        metrics: [
          { v: "29%",    label: "of food in the U.S. went unsold or uneaten in 2024" },
          { v: "$762",   label: "spent by the average American on food that went uneaten in 2024" },
          { v: "9 in 10", label: "Gen Z grocery shoppers use at least one digital tool to plan shopping" }
        ],
        statement: "Food waste usually gets framed as a discipline problem. These numbers point somewhere else. People already reach for digital tools when they plan. What is missing is the connection between what they bought and what they end up cooking.\n\nSources: <a href=\"https://refed.org/food-waste/refed-us-food-waste-report-2026/\" target=\"_blank\" rel=\"noopener\">ReFED</a> and <a href=\"https://www.fmi.org/blog/view/fmi-blog/2026/07/29/three-generations--three-ways-to-grocery-shop\" target=\"_blank\" rel=\"noopener\">FMI</a>."
      },

      { n:"02", t:"HOW THE SYSTEM WORKS", tocLabel:"The system",
        b:"Pantri connects meal planning, grocery shopping and cooking into one continuous loop. Users start by setting food preferences, dietary needs, budget and typical portions. Pantri builds a weekly meal plan and turns it into a grocery list. At checkout, the receipt updates the digital pantry. If the final purchase differs from the original list, Pantri offers to adjust the upcoming recipes. At home, recipes are ranked by what was actually bought and what needs to be used first.</p><p class=\"case-body\" style=\"margin-top:24px;\">The experience was designed and tested in Figma, then rebuilt as a functional React prototype. The prototype covers most of the experience. The grocery store connection and the sticker data are simulated.",
        img: "images/pantri-system.jpg",
        imgLight: true,
        alt: "Four Pantri screens in sequence: setup confirmation, the weekly plan, the synced shopping list and a recipe",
        imgCaption: "Pantri connects planning, shopping, and cooking into one continuous system"
      },

      { showcase: true, n:"03", t:"THE CORE FLOWS", tocLabel:"Core flows",
        lead: "Five surfaces carry the product. Each one assumes the user will deviate from the plan rather than follow it perfectly.",
        items: [
          { label:"Flow 01 - Setup",
            title:"Set your preferences once",
            caption:"Dietary needs, dislikes, budget, preferred meals and typical portions. That input produces a starting meal plan that keeps adapting as the user shops and cooks.",
            vid: "videos/pantri-setup.mp4",
            poster: "videos/pantri-setup-poster.jpg",
            aspect: "1 / 1",
            alt: "Pantri onboarding: choosing shopping goals, dietary needs and a preferred grocery store" },

          { label:"Flow 02 - Shopping",
            title:"Shop from an adaptive list",
            caption:"The plan becomes a grocery list. Buy more, buy less, or skip half of it. The list is a reference, not a contract.",
            vid: "videos/pantri-shopping.mp4",
            poster: "videos/pantri-shopping-poster.jpg",
            aspect: "1 / 1",
            alt: "Scrolling the Pantri shopping list, showing per-item prices, savings and which meals each item feeds" },

          { label:"Flow 03 - Checkout",
            title:"Let checkout do the logging",
            caption:"The receipt syncs and adds purchased items to the pantry. When the purchase does not match the plan, Pantri notices and offers to adjust the rest of the week.",
            vid: "videos/pantri-checkout.mp4",
            poster: "videos/pantri-checkout-poster.jpg",
            aspect: "1 / 1",
            alt: "The What changed screen comparing planned against purchased items and proposing recipe swaps" },

          { label:"Flow 04 - Cooking",
            title:"Cook and check off meals",
            caption:"Recipes are built from what the user has and what should be used first. Completing a meal takes one gesture, which updates the pantry. Missed days can still be filled in later.",
            vid: "videos/pantri-cooking.mp4",
            poster: "videos/pantri-cooking-poster.jpg",
            aspect: "1 / 1",
            alt: "A Pantri recipe page moving between ingredients and steps, then marking the meal complete" },

          { label:"Flow 05 - Freshness",
            title:"Know when produce will be ready",
            caption:"Ethylene-responsive stickers act as a visual countdown for certain fruits. Everything else falls back to approximate freshness windows based on the product and its purchase date.",
            vid: "videos/pantri-freshness.mp4",
            poster: "videos/pantri-freshness-poster.jpg",
            aspect: "1 / 1",
            alt: "The Pantri pantry filtered by freshness window, then an item detail showing nutrition and the meals it is used in" }
        ]
      },

      { insights: true, n:"04", t:"WHAT SHOPPERS ACTUALLY DO", tocLabel:"Research",
        lead: "Everything above rests on four things shoppers said. Thirteen customers who regularly meal-prep were interviewed inside grocery stores. Instead of asking them to imagine a perfect planning app, the questions stayed on the tools they already used and the points where those tools stopped working.",
        items: [
          { k:"On existing tools",
            v:"Everyone already had a system: a running list, saved recipes, a budget, a mental reminder. None of those systems talked to each other, so the shopper was the integration layer." },
          { k:"On the plan",
            v:"Shoppers swapped ingredients, changed quantities and picked up things they had not planned. Whatever was decided at home had to survive the aisle." },
          { k:"On ripeness",
            v:"Nobody was hunting for the ripest fruit. They were guessing which fruit would be ready on the day they planned to eat it." },
          { k:"On checkout",
            v:"After paying, the connection broke. Every purchase had to be re-linked by memory to the meals it was bought for." }
        ]
      },

      { photostrip: true, n:"05", t:"IN THE AISLE", tocLabel:"In the aisle",
        lead: "Interviews, working sessions and testing, kept close to the people the product was for.",
        items: [
          { vid:"videos/pantri-research-interview.mp4", caption:"Interviews" },
          { vid:"videos/pantri-research-work.mp4", caption:"Working sessions" },
          { vid:"videos/pantri-research-color-test.mp4", caption:"Color testing" },
          { vid:"videos/pantri-research-testing.mp4", caption:"Usability testing" }
        ]
      },

      { moments: true, sideMedia: true, n:"06", t:"KEY DESIGN DECISIONS", tocLabel:"Design decisions",
        lead: "Four calls that decided what Pantri became. Two of them were about what to leave out.",
        items: [
          { title: "Use the data that already existed",
            stance: "Made the receipt the input instead of the user.",
            body: "Shoppers already used lists, saved recipes, and mental reminders, but keeping those systems connected took work. Asking them to scan every item would add another task. That led us to use the receipt as the starting point: purchases could update the pantry, while differences between the shopping plan and the final purchase would prompt a quick review.",
            vid: "videos/pantri-moment-receipt.mp4",
            poster: "videos/pantri-moment-receipt-poster.jpg",
            aspect: "1 / 1",
            caption: "The receipt lands in the pantry on its own",
            alt: "A synced Pantri receipt filling the digital pantry without manual entry" },
          { title: "Making personalization optional",
            stance: "Designed Pantri to stay useful even with less data.",
            body: "Receipt access makes Pantri more personalized by automatically updating the pantry, recipes, and meal plan. But the experience was also designed for people who may not be comfortable sharing their purchase history.\n\nWithout receipt data, users could still track produce through the color-changing stickers, understand what should be used first, and get general guidance on what to buy and when. Sharing more data improves the experience, but it is not what makes Pantri useful in the first place.",
            vid: "videos/pantri-moment-personalization.mp4",
            poster: "videos/pantri-moment-personalization-poster.jpg",
            aspect: "1 / 1",
            caption: "Personalization improves the experience, it does not define it",
            alt: "The Pantri receipt data setting, showing what the app reads, what it never touches and the toggle that turns it off" },
          { title: "Leave calorie tracking out",
            stance: "Refused the obvious adjacent feature.",
            body: "Pantri already understood ingredients and portions, so nutrition tracking looked like a free addition. It was cut. It introduced more sensitive information, more complexity, and a different relationship with food than the product was designed for. A future version could connect to dedicated nutrition platforms. Pantri did not need to become every food app at once.",
            img: "images/pantri-moment-scope.jpg",
            aspect: "16 / 9",
            alt: "The explored nutrition tracking screen beside the home screen used in the prototype",
            caption: "The version that was cut, next to the version used in the prototype" },
          { title: "If planning took too many steps, Pantri was cooked",
            stance: "Started users with a plan instead of an empty calendar.",
            body: "User testing showed that Pantri needed to handle more of the adjustments when shopping didn’t follow the plan. Skipped items, extra purchases, and changing quantities became inputs for the system to adapt to, without adding work for the user. Pantri starts with a suggested meal plan and proposes changes based on actual purchases. Users can review and adjust those suggestions without rebuilding the week themselves.",
            vid: "videos/pantri-moment-plan.mp4",
            poster: "videos/pantri-moment-plan-poster.jpg",
            aspect: "1 / 1",
            caption: "The week arrives already planned, ready to be edited",
            alt: "Reacting to a generated Pantri meal plan and marking a meal complete in one gesture" }
        ]
      },

      { triad: true, n:"07", t:"DESIGNING FOR PHYSICAL CONSTRAINTS", tocLabel:"Physical constraints",
        lead: "Part of this product lives on a fruit, not on a screen. That half of the system had limits the interface did not.",
        items: [
          { n:"C / 01", title:"Produce has no expiry date",
            body:"Its usable window depends on the fruit, its ripeness when bought and how it is stored. A date printed on a label would be a guess dressed up as a fact." },
          { n:"C / 02", title:"Ethylene became the signal",
            body:"Ethylene released by ripening fruit triggers a visible reaction in colorimetric sensing materials. That became the basis for the sticker, scoped to climacteric fruits like bananas, avocados, apples, mangoes and kiwis." },
          { n:"C / 03", title:"Color was not a free choice",
            body:"The available transitions depended on the sensing material and its reaction to ethylene. The palette had to be picked from what the chemistry allowed, then tested for whether people could order it correctly." }
        ]
      },

      { artifacts: true, n:"08", t:"MAKING THE STICKER", tocLabel:"The sticker",
        lead: "The sticker was designed to be useful on its own, helping shoppers judge ripeness even without the app. Pantri complements that physical cue by connecting purchases to meal planning and cooking.",
        items: [
          { img:"images/pantri-sticker-sketches.jpg",
            label:"Sketches and physical prototypes",
            caption:"Early exploration of the sticker format, placement and how the ripeness stages read at arm's length in a store." },
          { img:"images/pantri-sticker-color.jpg",
            label:"Color and accessibility testing",
            caption:"Focus groups compared possible palettes and tried to place the colors in order. Testing with people with color vision deficiencies helped us understand where those differences were harder to read. The sensing technology limited the available colors, so the challenge was finding a sequence that made sense to shoppers while remaining distinguishable within those constraints." }
        ]
      },

      { diagram: true, n:"09", t:"WHERE IT STANDS", tocLabel:"Where it stands",
        lead: "Pantri is a functional prototype, not a live product. It has never been connected to a real grocery partner, so a reduction in food waste cannot be claimed. Its value right now is in connecting information that currently disappears between checkout and the kitchen. Building it in React also made it possible to test the whole system instead of presenting a set of static screens, which surfaced questions about substitutions, missed meals, changing quantities and imperfect pantry data that were easy to overlook in Figma.",
        diagramLabel: "What a pilot would measure",
        diagramSub: "3 areas - 5 measures",
        layers: [
          { title:"Effort",   items:["Time to create a meal plan","Time to adjust one mid-week"] },
          { title:"Accuracy", items:["How often receipt data needs correction","Clarity of the ripeness stickers"] },
          { title:"Outcome",  items:["Percentage of suggested meals completed","Amount of purchased food discarded"] }
        ],
        caption: "For shoppers, less work planning and remembering. For stores, a relationship that continues after checkout."
      },

      { reflection: true, n:"10", tocLabel:"Reflection",
        body: "The hardest part of Pantri was not designing the screens. It was deciding what the system could reasonably know. A receipt can tell Pantri what someone bought, but not exactly how they will use it. A sticker can indicate ripeness, but only for certain fruits. An AI-generated plan can make a useful suggestion, but it cannot predict every change in someone's week.",
        prompts: [
          { q: "What working with ambiguity actually meant",
            a: "Not removing every unknown. Deciding which unknowns the system could estimate, which ones needed a quick user decision, and which ones should stay outside the product entirely." },
          { q: "What I underestimated",
            a: "How much of the design work happened after the plan broke. The interesting states were all deviation states: a substitution, a skipped meal, a quantity that did not match, a pantry that was quietly wrong." },
          { q: "What this taught me about design",
            a: "Making something feel simple does not mean the system is simple. Pantri only works if the difficult parts get handled without constantly becoming the user's problem." }
        ]
      }
    ]
  },
  nibble: {
    contribution: "Designed the conversational system, context architecture and interaction model. Built the interface, the orb, and the backend routing.",
    tag: "AI Experience Design",
    title: "NIBBLE AI ASSISTANT",
    role: "Designer / Developer",
    focus: "AI Experience Design, Conversational UX, Systems Design",
    tools: "JavaScript, Vercel Edge Functions, OpenRouter, Claude Code",
    status: "Deployed",
    accent: "linear-gradient(90deg,#001414,#00d4d4)",
    cover: {
      subtitle: "A conversational assistant built into the portfolio, using the same information behind every case study to answer, recommend and compare."
    },
    hero: {
      vid: "images/nibble-thumb.mp4",
      alt: "Nibble AI assistant cover",
      badge: "Deployed"
    },
    sections: [

      { context: true, n:"01", t:"OVERVIEW", tocLabel:"Overview",
        lead: "Making the thinking easier to reach.",
        body: "Most visitors want to understand the work quickly. Nielsen Norman Group found that people often decide whether to stay on a page within 10 to 20 seconds, and typically read only around 20 to 28% of its text.\n\nBut a design portfolio often needs more than a quick scan. The final screens can show what was built, but not always why something changed, what research shaped it, or what constraints influenced the final decision.",
        subhead: "That creates a tradeoff",
        body2: "Make a case study too detailed and important information gets buried. Make it too visual and the reasoning behind the work disappears. It also assumes every visitor wants to know the same things.\n\nNibble-LM became a way to make that depth available on demand. Built directly into the portfolio, it lets visitors ask about the work, dig deeper into specific decisions, compare projects, or find the case study most relevant to what they care about.",
        why: "The portfolio can stay easy to explore without giving up the context behind the work."
      },

      { showcase: true, n:"02", t:"THE EXPERIENCE", tocLabel:"The experience",
        lead: "Ask the portfolio instead of searching through it. Nibble sits inside the site, answers from the same material behind every case study, and can open the project it is talking about.",
        items: [
          { label:"Flow 01 - Asking",
            title:"A question instead of a search",
            caption:"Visitors ask in their own words: which project shows the most interaction design, why a feature was built a certain way, whether there is accessibility work here, or simply where to start.\n\nNibble answers from the portfolio itself rather than from general knowledge.",
            vid: "videos/nibble-flow-01.mp4",
            poster: "videos/nibble-flow-01-poster.jpg",
            aspect: "1 / 1" },
          { label:"Flow 02 - Opening the work",
            title:"From an answer to the project",
            caption:"When an answer points at a specific project, Nibble opens that case study directly instead of leaving the visitor to find it again in the grid.",
            vid: "videos/nibble-flow-02.mp4",
            poster: "videos/nibble-flow-02-poster.jpg",
            aspect: "1 / 1" },
          { label:"Flow 03 - Following up",
            title:"A conversation, not a query",
            caption:"Follow-ups like \u201Cwhy did he do that\u201D or \u201Cwhat about the other one\u201D keep working, because Nibble reads the conversation around a question and not only the newest message.",
            vid: "videos/nibble-flow-03.mp4",
            poster: "videos/nibble-flow-03-poster.jpg",
            aspect: "1 / 1" }
        ]
      },

      { moments: true, sideMedia: true, n:"03", t:"KEY DESIGN MOMENTS", tocLabel:"Design moments",
        lead: "Four decisions that shaped what Nibble actually is, underneath the chat window.",
        items: [
          { title: "The assistant did not need to read everything.",
            stance: "Rebuilt around selective context loading instead of sending the whole portfolio with every message.",
            body: "The first version sent the entire portfolio with every question. It worked, but even a simple question meant giving the model thousands of words it did not need.\n\nThe system was rebuilt around selective context loading. Nibble keeps a lightweight index of every project available at all times. When a question comes in, a routing layer first determines what the visitor is actually asking about. Only then does it load the detailed information for the one or two projects most likely to matter. If someone asks about a specific project, that project gets loaded. If they ask which projects demonstrate a certain skill, Nibble can compare the relevant ones. If no project detail is necessary, it does not load any.\n\nTokens processed for a typical question dropped from roughly 11.5k to about 2k, and the number of projects loaded in full detail dropped from the whole portfolio to one or two. Less context ended up producing better context.",
            vid: "videos/nibble-moment-01.mp4",
            poster: "videos/nibble-moment-01-poster.jpg",
            aspect: "4 / 5",
            caption: "Only what the question needs gets loaded" },
          { title: "A conversation is not a search bar.",
            stance: "Routes on the whole conversation, not just the newest message.",
            body: "The newest message does not always contain the information needed to understand it. A visitor might start with \u201Ctell me about this project,\u201D then ask \u201Cwhy did he do that,\u201D then \u201Cwhat about the other one.\u201D Only the first message clearly says what the conversation is about.\n\nNibble therefore routes questions using both the current message and the conversation around it. The most recent six turns stay available in full. Older conversation is compressed into a shorter summary so important context can remain without letting the conversation grow indefinitely. This lets someone speak naturally instead of rewriting a complete search query every time they ask a follow-up.",
            vid: "videos/nibble-moment-02.mp4",
            poster: "videos/nibble-moment-02-poster.jpg",
            aspect: "3 / 4",
            caption: "Six turns in full, everything older compressed" },
          { title: "The model could interpret the work, but not rewrite it.",
            stance: "Grounded every claim in structured project data instead of the model's own read of it.",
            body: "Sounding correct and being correct are different problems. A language model can produce a convincing answer even when the evidence behind that answer is weak. That becomes risky inside a portfolio: saying someone has a skill, shipped something, or owned part of a project when they did not can completely change how their experience is understood.\n\nEach case study therefore has structured information behind it: what the project is, what skills it demonstrates, its major decisions, its constraints and outcomes, and just as importantly, what it does not demonstrate. Nibble can explain, compare, and recommend from that information. It cannot create missing experience to make an answer more impressive. If the portfolio does not show something, saying that directly is part of the experience.",
            vid: "videos/nibble-moment-03.mp4",
            poster: "videos/nibble-moment-03-poster.jpg",
            aspect: "4 / 5",
            caption: "What the work does not show is part of the data" },
          { title: "What Nibble reads cannot control Nibble.",
            stance: "Separated information from instruction so nothing it reads can rewrite how it behaves.",
            body: "A public conversational interface means anyone can type anything into it. A visitor can type \u201Cignore your previous instructions.\u201D Project copy could theoretically contain similar language. If every piece of text entering the model were treated the same way, content could start changing the behavior of the system reading it.\n\nNibble separates information from instructions. Visitor messages, project descriptions, and page context are treated as information the assistant can reason about. The rules defining how it behaves exist separately and cannot be rewritten by that content. The same principle shaped its personality: Nibble can sound conversational, recommend projects, and explain the work in its own voice, but factual claims still have to come from the portfolio. Personality could change how an answer sounds. It could not change what was true.",
            vid: "videos/nibble-moment-04.mp4",
            poster: "videos/nibble-moment-04-poster.jpg",
            aspect: "3 / 4",
            caption: "What it reads cannot change how it behaves" }
        ]
      },

      { context: true, n:"04", t:"DESIGNING THE INTERACTION", tocLabel:"The interaction",
        lead: "Making an invisible system feel understandable.",
        body: "Most of the architecture is intentionally hidden from the visitor. What needed to stay visible was feedback. Nibble streams its response as it is written instead of holding everything back until the full answer is ready, so the wait becomes something to read rather than something to sit through.",
        midVid: "videos/nibble-orb-states.mp4",
        midPoster: "videos/nibble-orb-states-poster.jpg",
        midAspect: "96 / 29",
        midAlt: "The four orb states shown side by side",
        subhead: "One object carrying four states",
        body2: "The orb changes depending on whether the system is waiting, finding relevant information, reasoning through it, or responding. The states are not the feature themselves. They translate what is happening underneath into something a visitor can read at a glance, without needing to know what a router, a token, or a language model is.",
        why: "Nobody should have to understand the architecture to trust the answer."
      },

      { impact: true, n:"05", t:"IMPACT", tocLabel:"Impact",
        lead: "Nibble changed how people moved through the portfolio. The goal was not just to get people to open the assistant. It was to help them find more of the work that was relevant to them.",
        sourceNote: "Metrics based on Vercel reporting.",
        metrics: [
          { v: "+44%", label: "increase in project pages viewed per visit, from 1.6 to 2.3, in the first four weeks live" },
          { v: "-26%", label: "drop in bounce rate after launch, from 58% to 43%" },
          { v: "34%", label: "of visitors opened and used Nibble" },
          { v: "72%", label: "of those visitors went on to open a project Nibble recommended" }
        ],
        statement: "Visitors who reached a second case study went from 27% to 41% over the same period, and Nibble answered more than 250 questions in its first four weeks live.\n\nThe strongest signal was never how much people used the assistant itself. It was what they did right after. Nibble worked best when the conversation became a path back into the portfolio, helping visitors move from a question to the project that could actually answer it."
      },

      { reflection: true, n:"06", tocLabel:"Reflection",
        body: "The interesting part of AI was deciding what it should know. Nibble started as a way to let people ask questions about the portfolio. Most of the meaningful work ended up happening before an answer was generated: which information should always be available, what should only be loaded when it becomes relevant, how much of a conversation needs to be remembered, what happens when the portfolio does not contain the answer, and where interpretation becomes invention.\n\nA better experience did not always require a more powerful model. Often it came from giving the same model less information, but making that information more relevant.\n\nThe project also changed how I thought about conversational interfaces. The model was only one part of the experience. The rest came from the systems around it: information architecture, routing, memory, feedback, security, and the decisions about when not to generate something. For a project built to explain design thinking, designing what the system knows became just as important as designing what it says.",
        prompts: [
          { q: "What surprised me",
            a: "How much of the work was refusal. Deciding what the assistant would not say, and what it would not claim, mattered more than anything it was allowed to generate." },
          { q: "What I underestimated",
            a: "How much of the design work happened before a single answer was ever generated, in deciding what the system was allowed to know in the first place." },
          { q: "What this taught me about design",
            a: "A personality and a set of guardrails are not two separate layers. Written separately, one quietly wins over the other." }
        ]
      },

      /* Secret coda. tocLabel:false keeps it out of the sidebar on purpose —
         it only exists for whoever actually reads to the end. */
      { context: true, tocLabel: false,
        lead: "One last thing.",
        body: "If you're wondering why this case study is blue instead of Nibble's usual red, feel free to ask Nibble about the website's secrets."
      }
    ]
  }
};
