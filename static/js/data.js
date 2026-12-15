/* Tables I–V, VII, IX and Fig. 6 of the paper. Mask values use the original utility
   export. Replay utilities in traces.js use a centered seven-window mean. */
window.UVIP_DATA = {
  // Real wrist views from Fig. 1. These are distinct from the simulated replay.
  phases: [
    { id: "approach", name: "Approach", text: "The wrist camera shows where to position the open fingers." },
    { id: "contact", name: "Contact", text: "The fingers close. A smooth or dimpled imprint distinguishes the two balls." },
    { id: "place", name: "Release", text: "The fingers open and the camera shows which cup received the ball." }
  ],

  // static/videos/<id>.mp4 and static/posters/<id>.jpg. Rates are out of 20 trials.
  robots: [
    { name: "AgileX PiPER", what: "Dual arms · Diffusion Policy with GelSight Mini fingertips", lead: "We compare UViP with Diffusion Policy (DP) and Reactive Diffusion Policy (RDP). The largest gains over DP come from two different contact demands. The gripper must protect a fragile chip (+40 pp) and maintain contact through a wiping stroke (+25 pp).", mean: "DP 43.75% &nbsp;·&nbsp; RDP 43.75% &nbsp;·&nbsp; <b>UViP 66.25%</b>", tasks: [
      { id: "ball-sorting", name: "Ball sorting", goal: "Sort the balls so that each lands in its assigned cup.", sets: [{ DP: 55, RDP: 50, UViP: 65 }] },
      { id: "potato-chip", name: "Potato-chip transfer", goal: "Transfer the chip to the plate and release it in one piece.", sets: [{ DP: 35, RDP: 50, UViP: 75 }] },
      { id: "lego-assembly", name: "LEGO assembly", goal: "Align the bricks and press until the studs engage.", sets: [{ DP: 15, RDP: 25, UViP: 30 }] },
      { id: "bimanual-wiping", name: "Bimanual wiping", goal: "Hold the plate steady with one arm and wipe off all visible marks with the other.", sets: [{ DP: 70, RDP: 50, UViP: 95 }] }
    ],
      // One recording per policy, aligned at the moment the sponge reaches the marks.
      compare: { title: "Bimanual wiping, side by side", text: "Watch the marks on the plate as each sponge completes its pass.",
        note: "One example per policy, aligned at sponge contact and played at 2× speed.", clips: [
        { id: "wiping-dp", name: "DP", text: "Most of the lines remain." },
        { id: "wiping-rdp", name: "RDP", text: "A few strokes remain." },
        { id: "wiping-uvip", name: "UViP", text: "A second pass clears the remaining marks." }
      ] } },
    { name: "Unitree G1", what: "Humanoid · Isaac-GR00T", lead: "For each sensor configuration, we compare against Isaac-GR00T fine-tuned with the action loss alone. With touch enabled, mean success rises by 15 pp. In basket loading, where the load changes as objects are added, successes rise from 12 to 16 out of 20.", mean: "Without touch 37.5% → <b>65%</b> &nbsp;·&nbsp; With touch 57.5% → <b>72.5%</b>", tasks: [
      { id: "desk-sweeping", name: "Desk sweeping", goal: "Sweep all objects past the tape and keep them on the tabletop.", sets: [{ title: "Without touch", Original: 40, UViP: 70 }, { title: "With touch", Original: 55, UViP: 65 }] },
      { id: "basket-loading", name: "Basket loading", goal: "Support the basket as a person adds objects, then let them take it back.", sets: [{ title: "Without touch", Original: 35, UViP: 60 }, { title: "With touch", Original: 60, UViP: 80 }] }
    ] }
  ],

  // Replay order, opening frame, reading note and key-frame labels.
  replay: [
    { id: "ball_sorting", start: 30, note: "",
      tour: [
        { k: 30, from: 22, to: 38, name: "First grasp", text: "Touch rises as the imprint forms." },
        { k: 45, from: 39, to: 62, name: "Between grasps", text: "Touch falls nearly to zero as vision peaks." },
        { k: 74, from: 63, to: 85, name: "Second grasp", text: "Touch rises again, with a smaller peak." }
      ],
      keys: { 15: "Approach", 24: "First contact", 30: "First grasp", 36: "Fading imprint", 45: "Between grasps", 69: "Next contact", 74: "Second grasp" } },
    { id: "peg_insertion", start: 65, note: "Vision matters most at the outset, then falls as touch rises. Through much of the insertion, masking touch costs the teacher more.",
      keys: { 1: "Mark at left", 65: "Narrow jaw gap", 106: "Mark over jaws" } },
    { id: "nut_bolt_assembly", start: 238, note: "The gripper adjusts the nut against the bolt again and again, and the more useful sensor changes with it.",
      keys: { 207: "Thin line", 209: "Narrow patch", 238: "Wider patch" } },
    { id: "power_plug_insertion", start: 42, note: "Masking vision has the larger effect throughout the motion, even as touch becomes more useful near the end.",
      keys: { 1: "Offset red face", 42: "Red face above", 90: "Red edge visible" } },
    { id: "bulb_installation", start: 90, note: "Vision leads for about nine tenths of this demonstration. Touch peaks around 40% of the way in.",
      keys: { 1: "Gray disk at right", 90: "White coils", 384: "Coils between jaws" } },
    { id: "gear_assembly", start: 82, note: "Vision stays ahead of touch for the whole demonstration. Touch helps most early on.",
      keys: { 1: "Plate at right", 82: "Plate centered" } },
    { id: "object_search", start: 79, note: "Vision helps most at the start. Touch peaks about 72% of the way in. The wrist-view student is used for offline analysis.",
      keys: { 4: "Separate jaws", 79: "Block near jaws", 94: "Jaws at block", 98: "Block in gap", 102: "Block in jaws" } },
    { id: "peg_reorientation", start: 3, note: "Vision peaks early and touch about two thirds of the way in. The wrist-view student is used for offline analysis.",
      keys: { 3: "Diagonal edge", 82: "Steeper edge", 130: "Near vertical" } },
    { id: "usb_insertion", start: 94, note: "The tactile images barely change here, so touch utility stays close to zero even with the plug in the gripper.",
      keys: { 2: "Red target above", 94: "Red arc visible" } }
  ],

  // Ball sorting, unsmoothed teacher targets ×10⁻³ (utility-raw).
  maskNotes: {
    t30: "Even with vision available, masking touch increases the error as the fingers close.",
    v30: "Masking vision has the larger effect here. Both sensor groups help predict the grasp.",
    t45: "The gripper is empty and on its way to the next ball. Hiding touch changes almost nothing.",
    v45: "Masking vision raises the error more between grasps than during either grasp.",
    t74: "The fingers hold the second ball. Touch helps again, though less than at the first grasp.",
    v74: "Vision still contributes more than touch, but less than it did between grasps."
  },
  mask: { 30: { v: 29.8, t: 15.2 }, 45: { v: 69.2, t: 0.3 }, 74: { v: 23.1, t: 5.1 } },

  manifeel: {
    methods: ["Tactile-WAM", "π0.5", "MS-BOT", "DP", "UViP"],
    mean: [32.67, 36.67, 50.00, 56.44, 67.89],
    meanGain: "+11.4", // as reported; the rounded means would give 11.45
    rows: [
      ["Peg insertion", 16, 10, 20, 21, 27],
      ["USB insertion", 2, 10, 36, 49, 73],
      ["Power plug insertion", 18, 28, 26, 51, 61],
      ["Gear assembly", 38, 22, 56, 57, 63],
      ["Nut–bolt assembly", 40, 30, 46, 78, 91],
      ["Bulb installation", 68, 36, 58, 72, 74],
      ["Peg reorientation", 34, 42, 40, 39, 45],
      ["Object search", 4, 56, 84, 69, 83],
      ["Ball sorting", 74, 96, 84, 72, 94]
    ]
  },

  // task, DP, DP+UViP, SimpleTouch, SimpleTouch+UViP
  univtac: [
    ["Mean", 39.0, 47.6, 75.6, 79.0],
    ["Hole insertion", 8, 16, 79, 84],
    ["Tube insertion", 57, 94, 97, 100],
    ["Bottle lift", 42, 41, 100, 100],
    ["Key extraction", 69, 71, 59, 63],
    ["Bottle placement", 19, 16, 43, 48]
  ],

  tabero: [
    ["MS-BOT", "39%", "2.19 N", "18%", "5.76 N"],
    ["Field+FS", "35.8%", "4.49 N", "91.1%", "20.76 N"],
    ["Field+FS + UViP", "75.1%", "8.29 N", "92.4%", "23.73 N"]
  ],

  // Table IX: mean grip force by third of the episode, in newtons.
  force: [
    { name: "Gentle", base: [0.45, 1.65, 4.09], uvip: [0.40, 9.14, 13.90], mean: "2.06 to 7.78 N", delta: "+5.73 N", ci: "95% interval, 4.52 to 6.95" },
    { name: "Firm", base: [0.05, 29.96, 36.54], uvip: [0.60, 30.85, 36.83], mean: "22.12 to 22.67 N", delta: "+0.55 N", ci: "95% interval, −1.08 to 2.18" }
  ],

  // Table VII: task, shuffled, aligned
  align: [
    ["Mean", 39.78, 46.67], ["Bulb installation", 38, 55], ["Nut–bolt assembly", 33, 46], ["Peg reorientation", 46, 56], ["Ball sorting", 87, 94],
    ["Peg insertion", 14, 19], ["USB insertion", 8, 12], ["Gear assembly", 16, 20], ["Object search", 95, 98], ["Power plug insertion", 21, 20]
  ],

  // Table IV
  ablation: [
    ["Peg insertion", 20, 19, 24, 27], ["USB insertion", 60, 64, 68, 73], ["Power plug insertion", 53, 56, 57, 61], ["Gear assembly", 55, 50, 59, 63],
    ["Nut–bolt assembly", 84, 87, 86, 91], ["Bulb installation", 70, 74, 67, 74], ["Peg reorientation", 39, 37, 42, 45], ["Object search", 78, 81, 77, 83],
    ["Ball sorting", 80, 80, 84, 94], ["Mean", "59.89", "60.89", "62.67", "67.89"]
  ]
};
